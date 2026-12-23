import { useEffect, useRef, useState, type ReactNode } from 'react'
import { GOD_ID, GOD_NAME, OFFICE_ID, TREE_ID, type AppState } from '../../shared/types'
import { AccountsList } from './Accounts'
import { Icon, Portrait } from './Icon'
import { PacksPanel } from './Packs'

export type Screen = 'garden' | 'planet' | 'galaxy' | 'heaven'

const TITLES: Record<Screen, string> = { garden: 'Ogród', planet: 'Wybierz ogród', galaxy: 'Galaktyka skilli', heaven: GOD_NAME }

/** Jedno rozwijane menu zamiast rzędu przycisków: wszystkie miejsca w aplikacji i konta. */
export function Nav({ state, here, go }: { state: AppState; here: Screen; go: (to: Screen) => void }) {
  const [open, setOpen] = useState<'no' | 'places' | 'accounts' | 'packs'>('no')
  const box = useRef<HTMLDivElement>(null)
  const garden = state.gardens.find((other) => other.path === state.active)
  const elsewhere = state.gardens.some((other) => other.asks > 0 && (other !== garden || here !== 'garden'))
  const asks = { garden: here !== 'garden' && (garden?.asks ?? 0) > 0, planet: state.gardens.some((other) => other !== garden && other.asks > 0), galaxy: false, heaven: state.god.asks.length > 0 }

  useEffect(() => {
    if (open === 'no') return
    const outside = (event: PointerEvent) => !box.current?.contains(event.target as Node) && setOpen('no')
    window.addEventListener('pointerdown', outside)
    return () => window.removeEventListener('pointerdown', outside)
  }, [open])

  const icons: Record<Screen, ReactNode> = {
    garden: <Portrait id={TREE_ID} theme={garden?.theme ?? 0} size="small" />,
    planet: <Icon name="planet" />,
    galaxy: <Icon name="galaxy" />,
    heaven: <Portrait id={GOD_ID} theme={0} size="small" />
  }
  const item = (key: string, icon: ReactNode, label: string, act: () => void, ask = false, extra: { note?: string; current?: boolean; disabled?: boolean } = {}) => (
    <button
      key={key}
      className="nav-item"
      aria-current={extra.current ? 'page' : undefined}
      disabled={extra.disabled}
      onClick={() => {
        setOpen('no')
        act()
      }}
    >
      <span className="nav-icon">{icon}</span>
      <span className="nav-label">
        {label}
        {extra.note && <small>{extra.note}</small>}
      </span>
      {ask && <span className="nav-ask" title="Ktoś czeka na zgodę">!</span>}
    </button>
  )

  return (
    <div
      className="accounts"
      ref={box}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || open === 'no') return
        event.stopPropagation()
        setOpen('no')
      }}
    >
      <button className="pb light nav-button" aria-label="Menu" title="Dokąd idziemy?" aria-expanded={open !== 'no'} onClick={() => setOpen(open === 'no' ? 'places' : 'no')}>
        {icons[here]}
        <span className="nav-caret" aria-hidden="true" />
        {(elsewhere || (here !== 'heaven' && asks.heaven) || state.bozek.asks.length > 0) && <span className="badge">!</span>}
      </button>
      {open === 'places' && (
        <nav className="pb accounts-panel nav-panel" aria-label="Miejsca">
          {(['garden', 'planet', 'galaxy', 'heaven'] as const).map((place) =>
            item(place, icons[place], TITLES[place], () => go(place), asks[place], { current: place === here, disabled: place === 'garden' && !state.active, note: place === 'garden' ? garden?.name : undefined })
          )}
          {item('office', <Portrait id={OFFICE_ID} theme={0} size="small" />, 'Biuro Bożka', () => void window.garden.openOffice(), state.bozek.asks.length > 0, { note: 'Poczta, pliki i kalendarz' })}
          <hr />
          <button className="nav-item" role="switch" aria-checked={state.helper} onClick={() => void window.garden.setHelper(!state.helper)}>
            <span className="nav-icon">
              <i className="switch" aria-hidden="true" />
            </span>
            <span className="nav-label">Bożek na pulpicie</span>
          </button>
          <button className="nav-item" onClick={() => setOpen('packs')}>
            <span className="nav-icon">
              <Icon name="brush" />
            </span>
            <span className="nav-label">Paczki grafik</span>
          </button>
          <button className="nav-item" onClick={() => setOpen('accounts')}>
            <span className="nav-icon">
              <Icon name="person" />
            </span>
            <span className="nav-label">Konta</span>
          </button>
        </nav>
      )}
      {open === 'packs' && (
        <section className="pb accounts-panel packs" aria-label="Paczki grafik">
          <PacksPanel />
        </section>
      )}
      {open === 'accounts' && (
        <section className="pb accounts-panel" aria-label="Konta">
          <AccountsList office={state.office} />
        </section>
      )}
    </div>
  )
}
