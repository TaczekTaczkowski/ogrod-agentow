import { useEffect, useRef, useState, type ReactNode } from 'react'
import { GOD_ID, GOD_NAME, OFFICE_ID, TREE_ID, type AppState, type Notice } from '../../shared/types'
import { AccountsList } from './Accounts'
import { AutoAllowAsk } from './AutoAllow'
import { Icon, Portrait } from './Icon'
import { NoticeList } from './Notices'
import { PacksPanel } from './Packs'
import { UsagePanel } from './Usage'
import { currentLanguage, LANGUAGE_NAMES, LANGUAGES, t } from '../../shared/i18n'


export type Screen = 'garden' | 'planet' | 'galaxy' | 'heaven'

export const TITLES: Record<Screen, string> = { garden: t`Ogród`, planet: t`Układ projektów`, galaxy: t`Galaktyka skilli`, heaven: GOD_NAME }

interface Props {
  state: AppState
  here: Screen
  go: (to: Screen) => void
  /** Numer ostatniego przeczytanego powiadomienia. */
  seen: number
  onSeen: () => void
  onNotice: (notice: Notice) => void
  /** Tylko w ogrodzie, gdy jest jeszcze kogo zasadzić. */
  onPlant?: () => void
}

/** Jedyne menu w aplikacji: miejsca, powiadomienia, Auto-zgoda i ustawienia. */
export function Nav({ state, here, go, seen, onSeen, onNotice, onPlant }: Props) {
  const [open, setOpen] = useState<'no' | 'places' | 'notices' | 'auto' | 'settings' | 'accounts' | 'packs' | 'usage'>('no')
  const fresh = state.notices.filter((notice) => notice.id > seen).length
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
      {ask && <span className="nav-ask" title={t`Ktoś czeka na zgodę`}>!</span>}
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
      <button className="pb light icon-button" aria-label={state.autoAllow ? t`Menu. Auto-zgoda jest włączona` : 'Menu'} title={state.autoAllow ? t`Menu. Auto-zgoda jest włączona` : 'Menu'} data-auto={state.autoAllow || undefined} aria-expanded={open !== 'no'} onClick={() => setOpen(open === 'no' ? 'places' : 'no')}>
        <Icon name={open === 'no' ? 'menu' : 'close'} />
        {elsewhere || (here !== 'heaven' && asks.heaven) || state.bozek.asks.length > 0 ? <span className="badge">!</span> : fresh > 0 && <span className="badge calm">{Math.min(fresh, 9)}</span>}
      </button>
      {open === 'places' && (
        <nav className="pb accounts-panel nav-panel" aria-label={t`Miejsca`}>
          {(['garden', 'planet', 'galaxy', 'heaven'] as const).map((place) =>
            item(place, icons[place], TITLES[place], () => go(place), asks[place], { current: place === here, disabled: place === 'garden' && !state.active, note: place === 'garden' ? garden?.name : undefined })
          )}
          {item('office', <Portrait id={OFFICE_ID} theme={0} size="small" />, t`Biuro Bożka`, () => void window.garden.openOffice(), state.bozek.asks.length > 0)}
          <hr />
          <button
            className="nav-item"
            onClick={() => {
              setOpen('notices')
              onSeen()
            }}
          >
            <span className="nav-icon">
              <Icon name="bell" />
            </span>
            <span className="nav-label">{t`Powiadomienia`}</span>
            {fresh > 0 && <span className="nav-ask calm">{Math.min(fresh, 9)}</span>}
          </button>
          <button className="nav-item" role="switch" aria-checked={state.autoAllow} title={state.autoAllow ? t`Postacie nie pytają o zgodę` : t`Każda zmiana czeka na Twoją zgodę`} onClick={() => (state.autoAllow ? void window.garden.setAutoAllow(false) : setOpen('auto'))}>
            <span className="nav-icon">
              <i className="switch" aria-hidden="true" />
            </span>
            <span className="nav-label">{t`Auto-zgoda`}</span>
          </button>
          {onPlant && item('plant', <Icon name="sprout" />, t`Zasadź agenta`, onPlant)}
          <button className="nav-item" onClick={() => setOpen('settings')}>
            <span className="nav-icon">
              <Icon name="settings" />
            </span>
            <span className="nav-label">{t`Ustawienia`}</span>
          </button>
          <div className="modes languages" role="radiogroup" aria-label="Język / Language">
            {LANGUAGES.map((language) => (
              <button key={language} className="pb kind" role="radio" aria-checked={language === currentLanguage()} lang={language} onClick={() => void window.garden.setLanguage(language)}>
                {LANGUAGE_NAMES[language]}
              </button>
            ))}
          </div>
        </nav>
      )}
      {open === 'notices' && (
        <section className="pb accounts-panel notice-list" aria-label={t`Powiadomienia`}>
          <NoticeList
            notices={state.notices}
            onOpen={(notice) => {
              setOpen('no')
              onNotice(notice)
            }}
          />
        </section>
      )}
      {open === 'auto' && !state.autoAllow && <AutoAllowAsk onDone={() => setOpen('no')} />}
      {open === 'settings' && (
        <nav className="pb accounts-panel nav-panel" aria-label={t`Ustawienia`}>
          <button className="nav-item" role="switch" aria-checked={state.helper} onClick={() => void window.garden.setHelper(!state.helper)}>
            <span className="nav-icon">
              <i className="switch" aria-hidden="true" />
            </span>
            <span className="nav-label">{t`Bożek na pulpicie`}</span>
          </button>
          <button className="nav-item" onClick={() => setOpen('usage')}>
            <span className="nav-icon">
              <Icon name="gauge" />
            </span>
            <span className="nav-label">{t`Zużycie planu`}</span>
          </button>
          <button className="nav-item" onClick={() => setOpen('packs')}>
            <span className="nav-icon">
              <Icon name="brush" />
            </span>
            <span className="nav-label">{t`Paczki grafik`}</span>
          </button>
          <button className="nav-item" onClick={() => setOpen('accounts')}>
            <span className="nav-icon">
              <Icon name="person" />
            </span>
            <span className="nav-label">{t`Konta`}</span>
          </button>
        </nav>
      )}
      {open === 'usage' && (
        <section className="pb accounts-panel" aria-label={t`Zużycie planu`}>
          <UsagePanel usage={state.usage} />
        </section>
      )}
      {open === 'packs' && (
        <section className="pb accounts-panel packs" aria-label={t`Paczki grafik`}>
          <PacksPanel />
        </section>
      )}
      {open === 'accounts' && (
        <section className="pb accounts-panel" aria-label={t`Konta`}>
          <AccountsList office={state.office} />
        </section>
      )}
    </div>
  )
}
