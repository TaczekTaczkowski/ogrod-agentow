import { useCallback, useEffect, useRef, useState } from 'react'
import type { GardenInfo } from '../../shared/types'
import { Icon } from './Icon'
import { TITLES, type Screen } from './Nav'
import { t } from '../../shared/i18n'

/** Odwiedzone miejsce. Każdy ogród to osobna strona, tak jak w przeglądarce. */
interface Place {
  screen: Screen
  garden: string | null
}

const same = (a: Place | undefined, b: Place) => a?.screen === b.screen && a.garden === b.garden
/** Ekran i ogród zmieniają się jedno po drugim, więc zapisujemy dopiero to, na czym się skończyło. */
const SETTLE = 400
const LONGEST = 50

interface Props {
  here: Screen
  active: string | null
  gardens: GardenInfo[]
  travel: (to: Screen, change?: () => void) => void
}

/** Strzałki „Wstecz” i „Dalej”. Działają też Alt+strzałki i boczne przyciski myszy. */
export function Trail({ here, active, gardens, travel }: Props) {
  const garden = here === 'garden' ? active : null
  const [trail, setTrail] = useState<{ places: Place[]; at: number }>(() => ({ places: [{ screen: here, garden }], at: 0 }))
  const now = useRef(trail)
  const save = useCallback((next: typeof trail) => {
    now.current = next
    setTrail(next)
  }, [])

  const settle = useRef<(() => void) | null>(null)
  useEffect(() => {
    const record = () => {
      settle.current = null
      const { places, at } = now.current
      const place = { screen: here, garden }
      if (same(places[at], place)) return
      const kept = [...places.slice(0, at + 1), place].slice(-LONGEST)
      save({ places: kept, at: kept.length - 1 })
    }
    settle.current = record
    const timer = setTimeout(record, SETTLE)
    return () => clearTimeout(timer)
  }, [here, garden, save])

  // Ogrodu usuniętego z listy nie da się już otworzyć, więc go omijamy.
  const next = ({ places, at }: typeof trail, by: 1 | -1) => {
    let to = at + by
    while (places[to] && (same(places[at], places[to]!) || (places[to]!.garden && !gardens.some((other) => other.path === places[to]!.garden)))) to += by
    return places[to] ? to : -1
  }
  const step = (by: 1 | -1) => {
    settle.current?.()
    const to = next(now.current, by)
    if (to < 0) return
    const place = now.current.places[to]!
    save({ ...now.current, at: to })
    travel(place.screen, place.garden ? () => void window.garden.selectGarden(place.garden!) : undefined)
  }

  const go = useRef(step)
  go.current = step
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!event.altKey || event.ctrlKey || event.shiftKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return
      event.preventDefault()
      if (!event.repeat) go.current(event.key === 'ArrowLeft' ? -1 : 1)
    }
    const onMouse = (event: MouseEvent) => {
      if (event.button !== 3 && event.button !== 4) return
      event.preventDefault()
      go.current(event.button === 3 ? -1 : 1)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mouseup', onMouse)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mouseup', onMouse)
    }
  }, [])

  const button = (by: 1 | -1) => {
    const place = trail.places[next(trail, by)]
    const label = by < 0 ? t`Wstecz` : t`Dalej`
    const title = place && t`${label}: ${gardens.find((other) => other.path === place.garden)?.name ?? TITLES[place.screen]} (Alt+${by < 0 ? '←' : '→'})`
    return (
      <button className="pb light icon-button" data-forward={by > 0 || undefined} aria-label={label} title={title ?? label} disabled={!place} onClick={() => step(by)}>
        <Icon name="arrow" />
      </button>
    )
  }
  return (
    <nav className="trail" aria-label={t`Historia ekranów`}>
      {button(-1)}
      {button(1)}
    </nav>
  )
}
