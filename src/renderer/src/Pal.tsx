import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { flushSync } from 'react-dom'
import { GOD_ID, isRead, LOOK, OFFICE_ID, type AppState, type Leap, type Notice, type Perch } from '../../shared/types'
import { Toasts } from './Notices'
import { PalChat, type Talk } from './PalChat'
import { track } from './Resize'
import { BODY, drawPerch, Idol, IDOL } from './world/idol'
import { grid } from './world/pixel'
import { useSkin } from './world/skin'

/** Środek bożka stojącego w samym rogu, licząc od boku ekranu. */
const HOME = 121.6
/** Od tylu pikseli ruchu to już przeciąganie, a nie kliknięcie. */
const SLOP = 6
const CORNER: Perch = { side: 'right', cloud: false, offset: 0 }
const SIDES = ['left', 'right'] as const

/** Chmurka, nad którą jest bożek, albo null. */
function cloudUnder(body: HTMLElement): Perch['side'] | null {
  const box = body.getBoundingClientRect()
  const x = box.left + box.width / 2
  if (box.top > 200) return null
  return x < 260 ? 'left' : x > innerWidth - 260 ? 'right' : null
}

/** Bożek na pulpicie: prowadzi biuro i łączy z Gruszko BOGIEM bez otwierania aplikacji. */
export function Pal() {
  const [state, setState] = useState<AppState | null>(null)
  useEffect(() => {
    document.documentElement.classList.add('pal')
    const off = window.garden.onState(setState)
    void window.garden.getState().then(setState)
    return off
  }, [])
  return state && <Desk state={state} />
}

function Desk({ state }: { state: AppState }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const walker = useRef<HTMLDivElement>(null)
  const idol = useRef<Idol | null>(null)
  const [open, setOpen] = useState(false)
  const body = useRef<HTMLButtonElement>(null)
  const [talk, setTalk] = useState<Talk>(OFFICE_ID)
  const [drafts, setDrafts] = useState({ [OFFICE_ID]: '', [GOD_ID]: '' })
  /** Bożek jest teraz w biurze albo na ekranie aplikacji. */
  const [away, setAway] = useState(state.office.open || state.visiting)
  const [hover, setHover] = useState(false)
  const [bubbles, setBubbles] = useState(0)
  const [seen, setSeen] = useState(state.notices.at(-1)?.id ?? 0)
  const { god, bozek } = state
  /** Gdzie stoi. Podczas przeciągania ekran wie to wcześniej niż plik ustawień. */
  const [perch, setPerch] = useState(state.layout.perch)
  const [held, setHeld] = useState(false)
  const [near, setNear] = useState<Perch['side'] | null>(null)
  const drag = useRef<{ x: number; y: number; dx: number; dy: number; walked: number; on: boolean; reopen: boolean; wide: Promise<void> | null } | null>(null)
  const dragged = useRef(false)
  const walked = useRef(0)
  const spot = perch ?? CORNER
  const mirror = useRef(1)
  mirror.current = spot.side === 'left' ? 1 : -1
  const saved = JSON.stringify(state.layout.perch)
  useEffect(() => {
    if (!drag.current) setPerch(JSON.parse(saved) as Perch | null)
  }, [saved])
  useEffect(() => {
    const made = idol.current
    if (!made || held) return
    made.place = spot.cloud ? 'sit' : 'ground'
    made.mirror = spot.side === 'left'
    // Postawiony ręcznie zostaje w miejscu, żeby znowu czegoś nie zasłonił.
    made.settle(perch ? 0 : null)
  }, [perch, held])
  const agent = talk === GOD_ID ? god : bozek
  const waiting = state.gardens.filter((garden) => garden.asks > 0)
  const latest = state.notices.at(-1)?.id ?? 0

  useEffect(() => {
    const made = new Idol(canvas.current!, (offset) => {
      walked.current = offset
      if (walker.current && !drag.current?.on) walker.current.style.transform = `translateX(${mirror.current * Math.round(offset)}px)`
    })
    idol.current = made
    if (state.visiting || state.office.open) made.leave()
    else made.appear()
    const offShow = window.garden.onShow((on) => {
      setOpen(false)
      if (on) made.appear()
      else made.vanish(() => void window.garden.palGone())
    })
    const offTalk = window.garden.onTalk(() => {
      setTalk(OFFICE_ID)
      setOpen(true)
    })
    const offLeap = window.garden.onLeap((leap) => {
      setOpen(false)
      setAway(false)
      made.home()
      made.flying = true
      void fly(body.current!, leap, made.still).then(() => {
        made.flying = false
        if (leap.back) made.puff()
        else setAway(true)
        void window.garden.palLanded()
      })
    })
    return () => {
      offShow()
      offTalk()
      offLeap()
      made.destroy()
    }
  }, [])
  // Przechodzi na ekran aplikacji, gdy użytkownik jej używa, i wraca, gdy z niej wychodzi.
  const inside = useRef(state.visiting)
  const { visiting, helper } = state
  const inOffice = useRef(state.office.open)
  inOffice.current = state.office.open
  useEffect(() => {
    if (visiting === inside.current) return
    inside.current = visiting
    if (visiting) {
      setOpen(false)
      idol.current?.vanish(() => setAway(true))
      return
    }
    if (!helper) return
    const timer = setTimeout(() => {
      if (inOffice.current) return
      idol.current?.home()
      idol.current?.appear()
      setAway(false)
    }, 700)
    return () => clearTimeout(timer)
  }, [visiting, helper])
  useEffect(() => {
    if (!idol.current) return
    // Dopóki ogląda zdjęcie ekranu, trzyma lupę
    idol.current.lens = bozek.status === 'working' && !!bozek.messages.findLast((message) => message.from === 'me')?.text.startsWith(LOOK)
    idol.current.mood = {
      working: god.status === 'working' || bozek.status === 'working' || state.gardens.some((garden) => garden.working > 0),
      asking: god.asks.length > 0 || bozek.asks.length > 0 || waiting.length > 0,
      talking: agent.status === 'working' && agent.messages.at(-1)?.from === 'agent',
      stay: open || bubbles > 0,
      hover,
      music: state.music
    }
  }, [god, bozek, agent, state.gardens, state.music, waiting.length, open, bubbles, hover])
  useEffect(() => {
    if (latest > seen) idol.current?.jump()
  }, [latest, seen])

  // Puste miejsca okna przepuszczają kliknięcia do programów pod spodem.
  useEffect(() => {
    let solid = false
    const set = (next: boolean) => {
      if (next !== solid) void window.garden.palSolid((solid = next))
    }
    const move = (event: MouseEvent) => set(event.buttons > 0 || (event.target instanceof Element && !!event.target.closest('[data-solid]')))
    const leave = (event: MouseEvent) => !event.buttons && !drag.current && set(false)
    window.addEventListener('mousemove', move)
    document.documentElement.addEventListener('mouseleave', leave)
    return () => {
      window.removeEventListener('mousemove', move)
      document.documentElement.removeEventListener('mouseleave', leave)
    }
  }, [])

  const toggle = (next: boolean) => {
    setOpen(next)
    setSeen(latest)
  }
  const hide = useCallback((notice: Notice) => visiting || (open && notice.who === talk) || isRead(notice, state.talk, state.active), [visiting, open, talk, state.talk, state.active])
  const click = () => {
    if (dragged.current) return
    if (state.talk) void window.garden.openTalk(OFFICE_ID)
    else toggle(!open)
  }

  const grab = (event: PointerEvent<HTMLElement>) => {
    dragged.current = false
    if (event.button || idol.current?.flying || drag.current) return
    track(pull, () => void drop())
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.screenX, y: event.screenY, dx: 0, dy: 0, walked: mirror.current * Math.round(walked.current), on: false, reopen: open, wide: null }
  }
  // Liczymy po ekranie, bo okno w trakcie rozciąga się na cały pulpit.
  const pull = (event: globalThis.PointerEvent) => {
    const now = drag.current
    if (!now || (now.on && !now.wide)) return
    now.dx = event.screenX - now.x
    now.dy = event.screenY - now.y
    if (!now.on) {
      if (Math.hypot(now.dx, now.dy) < SLOP) return
      now.on = dragged.current = true
      now.wide = window.garden.palWide(true)
      idol.current!.home()
      idol.current!.place = 'held'
      setOpen(false)
      setHeld(true)
    }
    walker.current!.style.transform = `translate(${grid(now.walked + now.dx)}px, ${grid(now.dy)}px)`
    setNear(cloudUnder(body.current!))
  }
  const drop = async () => {
    const now = drag.current
    if (!now) return
    if (!now.on) {
      drag.current = null
      return
    }
    if (!now.wide) return // już opada
    const wide = now.wide
    now.wide = null
    await wide
    await new Promise((resolve) => setTimeout(resolve, 60)) // układ po rozciągnięciu okna
    const [box, me] = [body.current!.getBoundingClientRect(), idol.current!]
    const cloud = cloudUnder(body.current!)
    const x = box.left + box.width / 2
    const side = cloud ?? (x < innerWidth / 2 ? 'left' : 'right')
    const next: Perch = { side, cloud: !!cloud, offset: cloud ? 0 : grid(Math.max(0, (side === 'left' ? x : innerWidth - x) - HOME)) }
    const place = walker.current!
    place.style.transform = ''
    flushSync(() => {
      setPerch(next)
      setNear(null)
      setHeld(false)
    })
    if (!me.still) {
      const goal = body.current!.getBoundingClientRect()
      const [dx, dy] = [box.left - goal.left, box.top - goal.top]
      // Spada coraz szybciej, zawsze o pełne piksele gry
      const frames = Array.from({ length: 17 }, (_, i) => ({ easing: 'steps(1)', transform: `translate(${grid(dx * (1 - i / 16))}px, ${grid(dy * (1 - (i / 16) ** 2))}px)` }))
      await place.animate(frames, { duration: 160 + Math.min(420, Math.hypot(dx, dy)), easing: 'linear' }).finished.catch(() => undefined)
    }
    me.puff()
    drag.current = null
    await window.garden.palPerch(next)
    if (now.reopen) setOpen(true)
  }
  const onBubble = (notice: Notice) => {
    if (notice.who === OFFICE_ID && away) void window.garden.openOffice()
    else if (notice.who === GOD_ID || notice.who === OFFICE_ID) {
      setTalk(notice.who)
      toggle(true)
    } else void window.garden.openApp(notice)
  }

  return (
    <div
      className="desk"
      data-side={spot.side}
      data-cloud={spot.cloud || undefined}
      data-held={held || undefined}
      style={{ ['--off' as string]: `${Math.min(spot.offset, window.screen.availWidth / 2)}px` }}
      onContextMenu={() => void window.garden.palMenu()}
    >
      {open && <PalChat state={state} talk={talk} setTalk={setTalk} drafts={drafts} setDrafts={setDrafts} onClose={() => toggle(false)} desktop={spot} />}
      {SIDES.map((side) => (held || (spot.cloud && spot.side === side && !away)) && <Cloud key={side} side={side} hot={near === side} />)}
      <div className="pal-walker" ref={walker}>
        <Toasts notices={state.notices} seen={seen} hide={hide} onOpen={onBubble} onCount={setBubbles} />
        <button
          className="pal-body"
          ref={body}
          hidden={away}
          data-solid
          aria-label={open ? 'Zamknij rozmowę z bożkiem' : 'Porozmawiaj z bożkiem'}
          aria-expanded={open}
          title="Kliknij, żeby porozmawiać. Przeciągnij, żeby przenieść. Prawy przycisk: menu"
          onPointerEnter={() => setHover(true)}
          onPointerLeave={() => setHover(false)}
          style={{ width: BODY.w * IDOL.zoom, height: BODY.h * IDOL.zoom }}
          onPointerDown={grab}
          onClick={click}
        >
          <canvas ref={canvas} style={{ width: IDOL.w * IDOL.zoom, height: IDOL.h * IDOL.zoom }} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

function Cloud({ side, hot }: { side: Perch['side']; hot: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const skin = useSkin()
  useEffect(() => drawPerch(canvas.current!, hot), [hot, skin])
  return <canvas ref={canvas} className="perch" data-side={side} aria-hidden="true" />
}

/** Skok z saltem: z rogu pulpitu do biura albo z powrotem. */
async function fly(body: HTMLElement, leap: Leap, still: boolean): Promise<void> {
  if (still) return
  // Okno właśnie się rozciąga na cały ekran, więc czekamy na nowy układ.
  body.hidden = false
  await new Promise((resolve) => setTimeout(resolve, 120))
  const box = body.getBoundingClientRect()
  const foot = [box.left + box.width / 2, box.bottom - IDOL.foot * IDOL.zoom]
  const [dx, dy] = [innerWidth - leap.right - foot[0], innerHeight - leap.bottom - foot[1]]
  const high = Math.min(300, Math.max(60, foot[1] + Math.min(0, dy) - 160))
  const frames = Array.from({ length: 25 }, (_, i) => {
    const at = leap.back ? 1 - i / 24 : i / 24
    const y = dy * at - Math.sin(at * Math.PI) * high
    // Salto po ćwierć obrotu: piksele zostają kwadratowe i równe
    return { easing: 'steps(1)', transform: `translate(${grid(dx * at)}px, ${grid(y)}px) rotate(${Math.round(at * 4) * (dx < 0 ? -90 : 90)}deg)` }
  })
  await body.animate(frames, { duration: 1050, easing: 'linear' }).finished.catch(() => undefined)
}
