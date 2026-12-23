import { useCallback, useEffect, useRef, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from 'react'
import { AGENT_IDS, AGENT_NAMES, GOD_ID, OFFICE_ID, TREE_ID, isRead, type AgentId, type AppState, type Notice, type OpenTarget, type SpeakerId } from '../../shared/types'
import { AGENTS, JESION, PESTKA, type AgentCard } from './data'
import { Garden, type Command } from './Garden'
import { LimitsPanel } from './Panels'
import { GalaxyScreen, PlanetScreen } from './Space'
import { Conversation } from './Conversation'
import { HeavenScreen } from './Heaven'
import { Icon, Portrait, portraitOf } from './Icon'
import { Nav, type Screen } from './Nav'
import { Bell, iconKey, Toasts } from './Notices'
import { PalChat, type Drafts, type Talk } from './PalChat'
import { AutoAllow } from './AutoAllow'
import { SidePanel } from './Resize'
import { DetachButton, LoginNeeded, TalkAway, talkSpeaker } from './Talk'
import { Visitor } from './Visitor'
import { useSkin } from './world/skin'
import { Storm } from './world/storm'

type Pear = AgentCard & { id: AgentId }

export function App() {
  const [state, setState] = useState<AppState | null>(null)

  useEffect(() => {
    const unsubscribe = window.garden.onState(setState)
    void window.garden.getState().then(setState)
    return unsubscribe
  }, [])

  return state && <Screens state={state} />
}

function Screens({ state }: { state: AppState }) {
  const [screen, setScreen] = useState<Screen>(state.active ? 'garden' : 'planet')
  const { sky, view, travel } = useTravel(screen, setScreen)
  const [picked, setPicked] = useState<SpeakerId>(TREE_ID)
  // Gdy rozmowa jest w osobnym oknie, wybór postaci jest wspólny dla obu okien.
  const selected = talkSpeaker(state) ?? picked
  const apart = !!state.talk
  const setSelected = useCallback(
    (id: SpeakerId) => {
      setPicked(id)
      if (apart) void window.garden.turnTalk(id)
    },
    [apart]
  )
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  // Światełka z poprzedniego ogrodu albo sprzed otwarcia okna już nie lecą.
  const seenGift = useRef(state.gift?.id ?? 0)
  const { gardens, active } = state

  // Szybkie przełączanie: Ctrl+1 do Ctrl+9 działa na każdym ekranie, Ctrl+0 otwiera niebo, Escape wraca do ogrodu.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && active) travel('garden')
      if (!event.ctrlKey || event.altKey || event.shiftKey || !/^[0-9]$/.test(event.key)) return
      if (event.key === '0') return travel('heaven')
      const garden = gardens[Number(event.key) - 1]
      if (!garden) return
      event.preventDefault()
      if (garden.path === active) travel('garden')
      else travel('garden', () => void window.garden.selectGarden(garden.path))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [gardens, active, travel])

  const skin = useSkin()
  // Obrazki do powiadomień Windows rysuje ekran, bo tylko on ma płótno.
  useEffect(() => {
    const keys = [[GOD_ID, 0], [OFFICE_ID, 0], [TREE_ID, 0], [TREE_ID, 1], [TREE_ID, 2]] as const
    void window.garden.setIcons(Object.fromEntries(keys.map(([who, theme]) => [iconKey(who, theme), portraitOf(who, theme).toDataURL()])))
  }, [skin])

  const openNotice = useCallback((notice: OpenTarget | Notice) => {
    if ('who' in notice && notice.who === OFFICE_ID) return void window.garden.openOffice()
    const { garden, speaker = TREE_ID } = notice
    if (!garden) return travel('heaven')
    if (garden !== active) return travel('garden', () => void window.garden.selectGarden(garden).then(() => setSelected(speaker)))
    setSelected(speaker)
    travel('garden')
  }, [active, travel, setSelected])
  useEffect(() => window.garden.onNotice(openNotice), [openNotice])

  const [seen, setSeen] = useState(state.notices.at(-1)?.id ?? 0)
  // Bożek zagląda na każdy ekran. Kliknięty otwiera rozmowę, a znika razem z nią, gdy wychodzi.
  const [chatting, setChatting] = useState(false)
  const [talk, setTalk] = useState<Talk>(OFFICE_ID)
  const [notes, setNotes] = useState<Drafts>({ [OFFICE_ID]: '', [GOD_ID]: '' })
  useEffect(() => {
    if (!state.helper || state.office.open || apart) setChatting(false)
  }, [state.helper, state.office.open, apart])
  const visitor = (follow?: () => { x: number; y: number } | null) => {
    const where = screen === 'garden' && !active ? 'planet' : screen
    return state.helper && <Visitor key={where} state={state} screen={where} follow={follow} open={chatting} onClick={() => (apart ? void window.garden.openTalk(OFFICE_ID) : setChatting(!chatting))} />
  }
  // To, na co użytkownik właśnie patrzy, nie potrzebuje dymka.
  const hide = useCallback(
    (notice: Notice) =>
      isRead(notice, state.talk, active) ||
      (document.hasFocus() &&
      ((chatting && notice.who === talk) || (notice.who !== OFFICE_ID && (notice.garden ? screen === 'garden' && notice.garden === active && notice.speaker === selected : screen === 'heaven')))),
    [screen, active, selected, chatting, talk, state.talk]
  )
  const toGarden = () => travel('garden')
  const extras = (
    <>
      <Nav state={state} here={screen === 'garden' && !active ? 'planet' : screen} go={travel} />
      <Bell notices={state.notices} seen={seen} onSeen={() => setSeen(state.notices.at(-1)?.id ?? 0)} onOpen={openNotice} />
      <AutoAllow on={state.autoAllow} />
    </>
  )
  const setDraft = (text: string) => setDrafts((all) => ({ ...all, [GOD_ID]: text }))
  return (
    <>
      {/* Gdy bożek stoi na pulpicie, to on przynosi wiadomości. */}
      {chatting && <PalChat state={state} talk={talk} setTalk={setTalk} drafts={notes} setDrafts={setNotes} onClose={() => setChatting(false)} />}
      {(!state.helper || state.visiting) && <Toasts notices={state.notices} seen={seen} hide={hide} onOpen={openNotice} />}
      <canvas ref={sky} className="storm" aria-hidden="true" />
      <div ref={view}>
      {screen === 'heaven' ? (
        <HeavenScreen
          state={state}
          guest={visitor}
          draft={drafts[GOD_ID] ?? ''}
          setDraft={setDraft}
          extras={extras}
          onGarden={(path) => {
            void window.garden.selectGarden(path)
            toGarden()
          }}
        />
      ) : screen === 'galaxy' ? (
        <GalaxyScreen state={state} extras={extras} guest={visitor()} />
      ) : screen === 'planet' || !active ? (
        <PlanetScreen state={state} extras={extras} guest={visitor()} onEnter={toGarden} />
      ) : (
        <Main state={state} extras={extras} guest={visitor()} selectedId={selected} setSelectedId={setSelected} drafts={drafts} setDrafts={setDrafts} seenGift={seenGift} />
      )}
      </div>
    </>
  )
}

/** Przejście między ekranami: chmury zrywają się z dołu, a świat ucieka w górę. */
function useTravel(screen: Screen, setScreen: (screen: Screen) => void) {
  const sky = useRef<HTMLCanvasElement>(null)
  const view = useRef<HTMLDivElement>(null)
  const storm = useRef<Storm | null>(null)
  const next = useRef<{ to: Screen; change?: () => void } | null>(null)
  const flying = useRef(false)
  const here = useRef(screen)
  here.current = screen
  useEffect(() => () => storm.current?.destroy(), [])

  const travel = useCallback(
    (to: Screen, change?: () => void) => {
      if (to === here.current && !change && !flying.current) return
      next.current = { to, change }
      const arrive = () => {
        const goal = next.current
        next.current = null
        goal?.change?.()
        if (goal) setScreen(goal.to)
      }
      if (flying.current) return // chmury już lecą, więc zmieniamy tylko cel
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return arrive()
      storm.current ??= new Storm(sky.current!)
      const fly = () => {
        flying.current = true
        sky.current!.classList.add('on')
        document.documentElement.style.overflow = 'hidden'
        view.current!.animate([{ transform: 'none' }, { transform: 'translateY(-16vh)' }], { duration: 700, easing: 'ease-in' })
        storm.current!.play(
          () => {
            arrive()
            view.current!.animate([{ transform: 'translateY(22vh)' }, { transform: 'translateY(16vh)', offset: 0.15 }, { transform: 'none' }], { duration: 900, easing: 'ease-out' })
          },
          () => {
            flying.current = false
            sky.current!.classList.remove('on')
            document.documentElement.style.overflow = ''
            if (next.current && (next.current.to !== here.current || next.current.change)) fly()
            else next.current = null
          }
        )
      }
      fly()
    },
    [setScreen]
  )
  return { sky, view, travel }
}

interface MainProps {
  state: AppState
  extras: ReactNode
  guest: ReactNode
  selectedId: SpeakerId
  setSelectedId: (id: SpeakerId) => void
  drafts: Record<string, string>
  setDrafts: Dispatch<SetStateAction<Record<string, string>>>
  seenGift: RefObject<number>
}

function Main({ state, extras, guest, selectedId, setSelectedId, drafts, setDrafts, seenGift }: MainProps) {
  const [command, setCommand] = useState<Command | null>(null)

  const garden = state.gardens.find((other) => other.path === state.active)
  const theme = garden?.theme ?? 0
  const agents = (state.planted ? [...AGENTS, PESTKA] : AGENTS) as Pear[]
  const pear = agents.find((agent) => agent.id === selectedId)
  const card = pear ?? JESION
  // Ktoś inny w tym ogrodzie też może czekać na zgodę.
  const waiting = [JESION, ...agents].filter((other) => other.id !== card.id && state.agents[other.id].asks.length)

  const [gift, setGift] = useState<{ key: number; agent: AgentId } | null>(null)
  useEffect(() => {
    const latest = state.gift
    if (!latest || latest.id <= seenGift.current) return
    seenGift.current = latest.id
    if (!latest.garden || latest.garden === state.active) setGift({ key: latest.id, agent: latest.agent })
  }, [state.gift, state.active, seenGift])
  // Po wejściu do ogrodu można od razu pisać.
  useEffect(() => document.getElementById('msg')?.focus({ preventScroll: true }), [])

  const agent = state.agents[card.id]
  const draftKey = `${state.active}|${card.id}`
  const draft = drafts[draftKey] ?? ''

  return (
    <div className="app" data-theme={theme}>
      <main className="garden">
        <Garden state={state} agents={agents} selected={card.id} theme={theme} command={command} gift={gift} onSelect={setSelectedId} />

        {guest}

        <header className="topbar">
          <div className="topbar-side">
            <h1>{garden?.name}</h1>
            <div className="topbar-actions topbar-left">
              {extras}
              {!state.planted && (
                <button
                  className="pb light icon-button"
                  aria-label="Zasadź agenta"
                  title="Zasadź agenta"
                  onClick={() => {
                    void window.garden.plant()
                    setSelectedId('pestka')
                  }}
                >
                  <Icon name="sprout" />
                </button>
              )}
            </div>
          </div>
          <div className="topbar-side topbar-right">
            <LimitsPanel state={state} />
          </div>
        </header>

        <Shed key={card.id} state={state} pear={pear} />
      </main>

      <SidePanel state={state} label="Rozmowa z agentem">
        <div className="chat-tabs">
          {[JESION, ...agents].map((other) => (
            <button key={other.id} className="pb" aria-pressed={other.id === card.id} aria-label={other.name} title={other.name} onClick={() => setSelectedId(other.id)}>
              <Portrait id={other.id} theme={theme} size="small" />
            </button>
          ))}
          {!state.talk && <DetachButton who={card.id} draft={draft} onDone={() => setDrafts((all) => ({ ...all, [draftKey]: '' }))} />}
        </div>
        {state.talk ? (
          <TalkAway who={card.id} />
        ) : (
        <Conversation
          key={draftKey}
          who={card}
          agent={agent}
          theme={theme}
          draft={draft}
          setDraft={(text) => setDrafts((all) => ({ ...all, [draftKey]: text }))}
          onSent={(text) => setCommand({ key: Date.now(), text: pear ? `${card.name}: ${text}` : text })}
          placeholder={pear ? 'Co mam zrobić?' : 'Co robimy?'}
          disabled={!state.active}
          above={
            <>
              <LoginNeeded problem={state.accountProblem} />
              {waiting.map((other) => (
                <button key={other.id} className="pb waiting" onClick={() => setSelectedId(other.id)}>
                  {other.name} czeka na Twoją zgodę. Pokaż
                </button>
              ))}
            </>
          }
        />
        )}
      </SidePanel>
    </div>
  )
}

/** Wąski pasek na dole: skille wybranej gruszki do włączania i wyłączania, a pod plusem reszta szopy. */
function Shed({ state, pear }: { state: AppState; pear: Pear | undefined }) {
  const [open, setOpen] = useState(false)
  const owned = pear ? state.owned[pear.id] : []
  const active = pear ? state.skills[pear.id] : []
  const mine = state.library.filter((skill) => owned.includes(skill.id))
  const rest = state.library.filter((skill) => !owned.includes(skill.id))
  const users = (id: string) => AGENT_IDS.filter((agent) => state.skills[agent].includes(id)).map((agent) => AGENT_NAMES[agent]).join(', ') || 'nikt'
  const tip = (skill: AppState['library'][number]) => `${skill.about}. Używa: ${users(skill.id)}. Źródło: ${skill.source}`
  const title = pear ? `Skille: ${pear.name}` : 'Szopa ze skillami'
  return (
    <section className="pb shed" aria-label={title}>
      <span className="shed-title" title={title}>
        <Icon name="chest" />
        {!pear && `Szopa: ${state.library.length}`}
      </span>
      <div className="crates">
        {mine.map((skill) => {
          const on = active.includes(skill.id)
          return (
            <button
              key={skill.id}
              className="crate"
              role="switch"
              aria-checked={on}
              title={`${on ? 'Aktywny' : 'Nieaktywny'}. ${tip(skill)}`}
              onClick={() => pear && void window.garden.setSkill(pear.id, skill.id, !on)}
            >
              <i className="switch" aria-hidden="true" />
              {skill.name}
            </button>
          )
        })}
        {open &&
          rest.map((skill) =>
            pear ? (
              <button key={skill.id} className="crate spare" title={`Weź z szopy. ${tip(skill)}`} onClick={() => void window.garden.setSkill(pear.id, skill.id, true)}>
                + {skill.name}
              </button>
            ) : (
              <span key={skill.id} className="crate spare" title={tip(skill)}>
                {skill.name}
              </span>
            )
          )}
      </div>
      <button className="shed-more" aria-expanded={open} aria-label={open ? 'Zwiń szopę' : 'Pokaż resztę szopy'} title={open ? 'Zwiń szopę' : 'Pokaż resztę szopy'} onClick={() => setOpen(!open)}>
        <Icon name={open ? 'less' : 'plus'} />
      </button>
    </section>
  )
}
