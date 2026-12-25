import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react'
import type { Area } from '../../shared/types'
import { Icon } from './Icon'
import { BODY, Idol, IDOL } from './world/idol'
import { GAZE, Gaze } from './world/gaze'
import { GRID } from './world/pixel'
import { t } from '../../shared/i18n'

const WISHES = [t`Co tu widać?`, t`Wyjaśnij ten błąd`, t`Streść to`, t`Przetłumacz na polski`, t`Co mam dalej zrobić?`]
/** Mniejszy ruch to kliknięcie, a nie zaznaczanie. */
const LEAST = 12
const clamp = (value: number) => Math.max(0, Math.min(1, value))

/** Zamrożony ekran, na którym użytkownik zaznacza fragment i mówi bożkowi, co zrobić. */
export function LookWindow() {
  const [area, setArea] = useState<Area | null>(null)
  const [awake, setAwake] = useState(false)
  const [wish, setWish] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const body = useRef<HTMLCanvasElement>(null)
  const screen = useRef<HTMLCanvasElement>(null)
  const photo = useRef<HTMLCanvasElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const idol = useRef<Idol | null>(null)
  const from = useRef<{ x: number; y: number } | null>(null)
  const shown = useRef<Area | null>(null)
  shown.current = area

  useEffect(() => {
    let left = false
    const load = async () => {
      const bytes = await window.garden.lookImage()
      const image = await createImageBitmap(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'image/png' }))
      if (left) return
      const board = screen.current!
      Object.assign(board, { width: image.width, height: image.height })
      board.getContext('2d')!.drawImage(image, 0, 0)
      image.close()
      await start()
    }
    load().catch(() => window.garden.lookClose())
    const keys = (event: KeyboardEvent) => event.key === 'Escape' && void window.garden.lookClose()
    window.addEventListener('keydown', keys)
    return () => {
      left = true
      window.removeEventListener('keydown', keys)
    }
  }, [])

  const start = async () => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const board = canvas.current!
    const fit = () => Object.assign(board, { width: Math.ceil(innerWidth / GRID), height: Math.ceil(innerHeight / GRID) })
    fit()
    window.addEventListener('resize', fit)
    const gaze = new Gaze(board)
    const made = new Idol(body.current!, () => undefined)
    idol.current = made
    made.settle(0)
    made.leave()
    await window.garden.lookReady()
    input.current?.focus()
    const began = performance.now()
    let last = -1
    const paint = (now: number) => {
      if (!canvas.current) return
      requestAnimationFrame(paint)
      const t = still ? GAZE.end : (now - began) / 1000
      // Po animacji wystarczy 10 klatek na sekundę dla kresek na ramce
      const tick = t < GAZE.end ? t : Math.floor(t * 10) + (shown.current ? shown.current.x + shown.current.y * 3 + shown.current.w * 7 + shown.current.h * 13 : 0)
      if (tick === last) return
      last = tick
      gaze.draw(Math.max(0, t), shown.current)
    }
    requestAnimationFrame(paint)
    setTimeout(() => {
      made.appear()
      made.lens = true
      made.mood = { ...made.mood, stay: true }
      setAwake(true)
    }, still ? 0 : GAZE.open * 1000)
  }

  const point = (event: PointerEvent) => ({ x: clamp(event.clientX / innerWidth), y: clamp(event.clientY / innerHeight) })
  const press = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button || sending || !awake) return
    event.currentTarget.setPointerCapture(event.pointerId)
    from.current = point(event)
    setDragging(true)
  }
  const pull = (event: PointerEvent) => {
    const a = from.current
    if (!a) return
    const b = point(event)
    const next = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) }
    setArea(next.w * innerWidth < LEAST || next.h * innerHeight < LEAST ? null : next)
  }
  const drop = () => {
    from.current = null
    setDragging(false)
  }
  // Podczas zaznaczania panel znika, więc potem oddajemy mu klawiaturę
  useEffect(() => {
    if (!dragging && awake) input.current?.focus()
  }, [dragging, awake])

  const send = async (text: string) => {
    if (sending) return
    setSending(true)
    setError('')
    const card = photo.current!
    const [from, part] = [screen.current!, area ?? { x: 0, y: 0, w: 1, h: 1 }]
    Object.assign(card, { width: Math.max(1, Math.round(part.w * from.width)), height: Math.max(1, Math.round(part.h * from.height)) })
    card.getContext('2d')!.drawImage(from, -Math.round(part.x * from.width), -Math.round(part.y * from.height))
    if (idol.current && !idol.current.still) {
      // Zdjęcie zwija się i wpada bożkowi pod lupę
      const [now, goal] = [card.getBoundingClientRect(), body.current!.getBoundingClientRect()]
      const [dx, dy] = [goal.left + goal.width / 2 - now.left - now.width / 2, goal.top + goal.height * 0.8 - now.top - now.height / 2]
      const frames = Array.from({ length: 13 }, (_, i) => {
        const p = i / 12
        return { transform: `translate(${dx * p * p}px, ${dy * p * p}px) scale(${1 - p * 0.97})` }
      })
      card.classList.add('flying')
      await card.animate(frames, { duration: 480, easing: 'linear', fill: 'forwards' }).finished.catch(() => undefined)
      idol.current.jump()
      idol.current.puff()
      await new Promise((resolve) => setTimeout(resolve, 260))
    }
    try {
      await window.garden.lookSend(area, text)
    } catch {
      card.classList.remove('flying')
      for (const animation of card.getAnimations()) animation.cancel()
      setSending(false)
      setError(t`Nie udało się wysłać zdjęcia. Spróbuj jeszcze raz.`)
    }
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    void send(wish)
  }

  // Panel ucieka na górę, gdy zasłaniałby zaznaczony fragment
  const high = !!area && area.y + area.h > 0.62 && area.y > 0.3
  const crop = area ?? { x: 0, y: 0, w: 1, h: 1 }
  return (
    <div className="look" data-awake={awake || undefined} data-dragging={dragging || undefined} onPointerDown={press} onPointerMove={pull} onPointerUp={drop} onPointerCancel={drop}>
      <canvas ref={screen} className="look-screen" aria-hidden="true" />
      <canvas ref={canvas} className="look-eye" aria-hidden="true" />
      <canvas ref={photo} className="look-photo" style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }} aria-hidden="true" />
      <form className="look-desk" data-high={high || undefined} onSubmit={submit}>
        <div className="look-idol" style={{ width: BODY.w * IDOL.zoom, height: BODY.h * IDOL.zoom }}>
          <canvas ref={body} style={{ width: IDOL.w * IDOL.zoom, height: IDOL.h * IDOL.zoom }} aria-hidden="true" />
        </div>
        <section className="pb look-panel" aria-label={t`Polecenie dla bożka`} onPointerDown={(event) => event.stopPropagation()}>
          <h2>{t`Co mam z tym zrobić?`}</h2>
          <div className="look-wishes">
            {WISHES.map((text) => (
              <button key={text} type="button" className="pb light" disabled={sending} onClick={() => void send(text)}>
                {text}
              </button>
            ))}
          </div>
          <div className="composer">
            <div className="composer-row">
              <input ref={input} className="pb" value={wish} maxLength={4000} autoComplete="off" aria-label={t`Polecenie`} placeholder={t`Albo napisz własne polecenie`} onChange={(event) => setWish(event.target.value)} />
              <button className="pb dark" type="submit" aria-label={t`Wyślij`} title={t`Wyślij`} disabled={sending}>
                <Icon name="send" />
              </button>
            </div>
          </div>
          <p className="look-hint" role={error ? 'alert' : undefined}>
            {error || (area ? t`Wyślę tylko zaznaczony fragment.` : t`Wyślę cały ekran. Przeciągnij myszą, żeby wybrać fragment.`)}
            {area && !error && (
              <button type="button" className="look-link" onClick={() => setArea(null)}>
                {t`Cały ekran`}
              </button>
            )}
            <span>{t`Esc: zamknij`}</span>
          </p>
        </section>
      </form>
    </div>
  )
}
