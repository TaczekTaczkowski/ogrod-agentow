import { useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { GOD_ID, GOD_NAME, OFFICE_ID, OFFICE_NAME, type AppState, type Perch } from '../../shared/types'
import { Conversation } from './Conversation'
import { Icon } from './Icon'
import { BOZEK, GOD, ModePicker } from './Modes'
import { Grips } from './Resize'
import { DetachButton } from './Talk'
import { t } from '../../shared/i18n'

export type Talk = typeof OFFICE_ID | typeof GOD_ID
export type Drafts = Record<Talk, string>

/** Okienko rozmowy z bożkiem: to samo na pulpicie i w aplikacji. */
export function PalChat({ state, talk, setTalk, drafts, setDrafts, onClose, desktop }: {
  state: AppState
  talk: Talk
  setTalk: (talk: Talk) => void
  drafts: Drafts
  setDrafts: Dispatch<SetStateAction<Drafts>>
  onClose: () => void
  /** Miejsce bożka na pulpicie. Brak: okienko w aplikacji. */
  desktop?: Perch
}) {
  const { god, bozek } = state
  const panel = useRef<HTMLElement>(null)
  const [size, setSize] = useState(state.layout.chat)
  const latest = useRef(size)
  const left = desktop?.side === 'left'
  const place = desktop && { [left ? 'left' : 'right']: (desktop.cloud ? 235.2 : 16) + desktop.offset, ...(desktop.cloud ? { top: 16, bottom: 'auto' } : {}) }
  const most = desktop ? { w: window.screen.availWidth / 2 - 48, h: window.screen.availHeight - (desktop.cloud ? 32 : 192) } : { w: innerWidth - 32, h: innerHeight - 100 }
  const waiting = desktop ? state.gardens.filter((garden) => garden.asks > 0) : []
  return (
    <section
      ref={panel}
      style={{ ['--w' as string]: `${size.w}px`, ['--h' as string]: `${size.h}px`, ...place }}
      data-cloud={desktop?.cloud}
      className={`pb pal-panel ${desktop ? '' : 'pal-inside'}`}
      data-solid
      aria-label={t`Rozmowa: ${talk === GOD_ID ? GOD_NAME : OFFICE_NAME}`}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        event.stopPropagation()
        onClose()
      }}
    >
      <Grips
        x={left ? 'right' : 'left'}
        y={desktop?.cloud ? 'bottom' : 'top'}
        measure={() => ({ w: panel.current!.offsetWidth, h: panel.current!.offsetHeight })}
        onStart={() => desktop && void window.garden.palWide(true)}
        onSize={({ w, h }) => setSize((latest.current = { w: Math.max(320, Math.min(w, most.w)), h: Math.max(360, Math.min(h, most.h)) }))}
        onEnd={() => void window.garden.setSizes({ chat: latest.current }).then(() => desktop && window.garden.palWide(false))}
      />
      <div className="pal-tools">
        <DetachButton
          who={talk}
          draft={drafts[talk]}
          onDone={() => {
            setDrafts((all) => ({ ...all, [talk]: '' }))
            onClose()
          }}
        />
        {desktop && (
          <button className="pb light icon-button" aria-label={t`Otwórz ogród`} title={t`Otwórz ogród`} onClick={() => void window.garden.openApp(null)}>
            <Icon name="back" />
          </button>
        )}
        <button className="pb light icon-button" aria-label={t`Zamknij rozmowę`} title={t`Zamknij rozmowę`} onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <div className="chat-tabs heaven-tabs pal-tabs">
        {([[OFFICE_ID, OFFICE_NAME, bozek], [GOD_ID, GOD_NAME, god]] as const).map(([id, name, other]) => (
          <button key={id} className="pb" aria-pressed={talk === id} onClick={() => setTalk(id)}>
            {name}
            {other.asks.length > 0 && talk !== id && ' !'}
          </button>
        ))}
      </div>
      <Conversation
        key={talk}
        who={talk === GOD_ID ? GOD : BOZEK}
        agent={talk === GOD_ID ? god : bozek}
        theme={0}
        draft={drafts[talk]}
        setDraft={(text) => setDrafts((all) => ({ ...all, [talk]: text }))}
        placeholder={talk === GOD_ID ? t`Napisz do Boga` : t`Napisz do bożka`}
        above={waiting.map((garden) => (
          <button key={garden.path} className="pb waiting" onClick={() => void window.garden.openApp({ garden: garden.path })}>
            {garden.name}{t`: ktoś czeka na zgodę. Pokaż`}
          </button>
        ))}
      >
        {talk === GOD_ID ? (
          <ModePicker mode={state.godMode} brief />
        ) : (
          <>
            <button className="pb light to-office" title={t`Zrobię zdjęcie ekranu, a Ty powiesz, co z nim zrobić`} onClick={() => void window.garden.openLook()}>
              {t`Spójrz na ekran`}{state.lookKey && ` (${state.lookKey})`}
            </button>
            <button className="pb light to-office" onClick={() => void window.garden.openOffice()}>
              {t`Do biura: poczta, pliki, kalendarz`}
            </button>
          </>
        )}
      </Conversation>
    </section>
  )
}
