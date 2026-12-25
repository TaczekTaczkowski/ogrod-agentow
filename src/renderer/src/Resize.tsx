import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import type { AppState } from '../../shared/types'
import { grid } from './world/pixel'
import { t } from '../../shared/i18n'

export interface Size {
  w: number
  h: number
}

/** Śledzi mysz aż do puszczenia przycisku. Zmiana rozmiaru okna potrafi przysłać pojedynczy ruch bez przycisku, więc kończymy dopiero po trzech takich z rzędu. */
export function track(move: (event: globalThis.PointerEvent) => void, end: () => void): void {
  let loose = 0
  const stop = () => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', stop)
    end()
  }
  const onMove = (event: globalThis.PointerEvent) => {
    if (event.buttons) {
      loose = 0
      move(event)
    } else if (++loose >= 3) stop()
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', stop)
}

/** Uchwyty do zmiany rozmiaru: bok, góra albo dół i róg. Strzałki działają na uchwycie w rogu. */
export function Grips({ x, y, measure, onSize, onStart, onEnd }: {
  x: 'left' | 'right'
  y?: 'top' | 'bottom'
  measure: () => Size
  /** Zwraca rozmiar po ograniczeniu do miejsca na ekranie. */
  onSize: (size: Size) => void
  onStart?: () => void
  onEnd: () => void
}) {
  // Rozmiar zmienia się w trakcie, więc zawsze wołamy najnowsze funkcje.
  const latest = useRef({ onSize, onEnd })
  useEffect(() => void (latest.current = { onSize, onEnd }))
  const grip = (kind: 'x' | 'y' | 'xy') => ({
    className: `grip grip-${kind}`,
    'data-solid': true,
    'data-x': x,
    'data-y': y,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button) return
      event.currentTarget.setPointerCapture(event.pointerId)
      const [{ w, h }, sx, sy] = [measure(), event.screenX, event.screenY]
      onStart?.()
      // Liczymy po ekranie, bo okno bożka w trakcie zmienia rozmiar.
      track(
        (now) => {
          const [dx, dy] = [now.screenX - sx, now.screenY - sy]
          latest.current.onSize({ w: grid(w + (kind === 'y' ? 0 : x === 'left' ? -dx : dx)), h: grid(h + (kind === 'x' ? 0 : y === 'top' ? -dy : dy)) })
        },
        () => latest.current.onEnd()
      )
    }
  })
  const main = y ? 'xy' : 'x'
  return (
    <>
      {y && <div {...grip('x')} aria-hidden="true" />}
      {y && <div {...grip('y')} aria-hidden="true" />}
      <button
        {...grip(main)}
        type="button"
        aria-label={t`Zmień rozmiar rozmowy. Użyj strzałek`}
        title={t`Pociągnij, żeby zmienić rozmiar`}
        onKeyDown={(event) => {
          const { w, h } = measure()
          const across = { ArrowLeft: x === 'left' ? 16 : -16, ArrowRight: x === 'left' ? -16 : 16 }[event.key]
          const along = y && { ArrowUp: y === 'top' ? 16 : -16, ArrowDown: y === 'top' ? -16 : 16 }[event.key]
          if (!across && !along) return
          event.preventDefault()
          onSize({ w: grid(w + (across ?? 0)), h: grid(h + (along || 0)) })
          onEnd()
        }}
      />
    </>
  )
}

/** Szerokość panelu, dopóki użytkownik jej nie zmieni. */
export const SIDE = 360

/** Panel rozmowy z boku okna. Lewą krawędź można pociągnąć, a szerokość zostaje zapamiętana. */
export function SidePanel({ state, className = '', label, open, children }: { state: AppState; className?: string; label: string; /** Podane: panel wysuwa się nad ogrodem. Bez tego stoi obok na stałe. */ open?: boolean; children: ReactNode }) {
  const panel = useRef<HTMLElement>(null)
  const [side, setSide] = useState(state.layout.side)
  const latest = useRef(side)
  return (
    <aside ref={panel} className={`chat ${className} ${open === undefined ? '' : 'drawer'}`} data-open={open} inert={open === false} aria-label={label} style={side ? { ['--side' as string]: `${side}px` } : undefined}>
      <Grips
        x="left"
        measure={() => ({ w: panel.current!.offsetWidth, h: 0 })}
        onSize={({ w }) => setSide((latest.current = Math.min(Math.max(304, w), Math.max(304, innerWidth - 620))))}
        onEnd={() => latest.current && void window.garden.setSizes({ side: latest.current })}
      />
      {children}
    </aside>
  )
}
