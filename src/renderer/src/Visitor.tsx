import { useEffect, useRef, useState } from 'react'
import type { AppState } from '../../shared/types'
import type { Screen } from './Nav'
import { BODY, Idol, IDOL } from './world/idol'
import { smoothly } from './world/pixel'
import { MIN_HEIGHT } from './world/world'
import { t } from '../../shared/i18n'

interface Spot {
  /** Miejsce stóp, w pikselach ekranu. */
  x: number
  y: number
  turn?: number
}

/** Na ziemi i na ramieniu ma stałe miejsce, a w kosmosie dryfuje i powoli się obraca. */
function spotOf(screen: Screen, width: number, height: number, t: number, crowded: boolean, feast: boolean): Spot {
  // W Wigilię stoi obok stołu, a nie przed nim.
  if (screen === 'garden' && feast) return { x: Math.min(width / 2 + 330, width - 60), y: Math.max(height, MIN_HEIGHT) - 84 }
  if (screen === 'garden') return { x: width * (crowded ? 0.335 : 0.53), y: Math.max(height, MIN_HEIGHT) - 104 }
  const [ax, ay] = screen === 'galaxy' ? [0.36, 0.26] : [0.4, 0.3]
  return { x: width * (0.5 + ax * Math.sin(t * 0.1 + 2.2)), y: height * (0.56 + ay * Math.sin(t * 0.17 + 0.6)), turn: t * 9 + Math.sin(t * 0.5) * 14 }
}

/** Bożek na ekranie aplikacji: dołącza do gruszek, lata w kosmosie albo siada Gruszko BOGU na ramieniu. */
export function Visitor({ state, screen, feast, follow, open, onClick }: { state: AppState; screen: Screen; feast: boolean; follow?: () => Spot | null; open: boolean; onClick: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const body = useRef<HTMLButtonElement>(null)
  const idol = useRef<Idol | null>(null)
  const [here, setHere] = useState(false)
  const [hover, setHover] = useState(false)
  const { zoom } = IDOL
  const { visiting, planted, god, bozek, gardens } = state
  const crowded = useRef(planted)
  crowded.current = planted
  const party = useRef(feast)
  party.current = feast
  const latest = useRef(follow)
  latest.current = follow

  useEffect(() => {
    let walked = 0
    const made = new Idol(canvas.current!, (offset) => (walked = offset))
    made.place = screen === 'garden' ? 'ground' : screen === 'heaven' ? 'sit' : 'float'
    made.leave()
    idol.current = made
    let frame = 0
    const move = () => {
      frame = requestAnimationFrame(move)
      const button = body.current
      if (!button?.parentElement) return // ekran właśnie się zmienia
      const { clientWidth, clientHeight } = button.parentElement
      made.range = party.current ? 10 : crowded.current ? 24 : 110
      const t = made.still ? 20 : performance.now() / 1000
      const spot = latest.current?.() ?? spotOf(screen, clientWidth, clientHeight, t, crowded.current, party.current)
      // Obraca się rysunek w środku, a płótno przesuwa się co piksel ekranu
      made.drift = ((spot.turn ?? 0) * Math.PI) / 180
      button.style.transform = `translate(${smoothly(spot.x - walked - (BODY.w * zoom) / 2)}px, ${smoothly(spot.y - BODY.h * zoom + (made.place === 'sit' ? 11.2 : 0))}px)`
    }
    move()
    return () => {
      cancelAnimationFrame(frame)
      made.destroy()
    }
  }, [screen])

  // Najpierw znika z pulpitu, a chmury przejścia muszą się rozwiać.
  useEffect(() => {
    const made = idol.current!
    if (!visiting) return made.vanish(() => setHere(false))
    const timer = setTimeout(() => {
      setHere(true)
      made.appear()
    }, 900)
    return () => clearTimeout(timer)
  }, [visiting, screen])

  useEffect(() => {
    if (!idol.current) return
    idol.current.mood = {
      working: god.status === 'working' || bozek.status === 'working',
      asking: god.asks.length > 0 || bozek.asks.length > 0,
      talking: bozek.status === 'working' && bozek.messages.at(-1)?.from === 'agent',
      stay: open,
      hover,
      music: state.music
    }
  }, [god, bozek, gardens, state.music, open, hover, screen])

  return (
    <button
      ref={body}
      className="pal-body visitor"
      data-screen={screen}
      hidden={!here}
      aria-label={open ? t`Zamknij rozmowę z bożkiem` : t`Porozmawiaj z bożkiem`}
      aria-expanded={open}
      title={t`Kliknij, żeby porozmawiać. Prawy przycisk: menu`}
      style={{ width: BODY.w * zoom, height: BODY.h * zoom }}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onClick={onClick}
      onContextMenu={() => void window.garden.palMenu()}
    >
      <canvas ref={canvas} style={{ width: IDOL.w * zoom, height: IDOL.h * zoom }} aria-hidden="true" />
    </button>
  )
}
