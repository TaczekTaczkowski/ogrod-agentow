import { useCallback, useEffect, useRef, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from 'react'
import { AGENT_IDS, AGENT_NAMES, GOD_ID, OFFICE_ID, TREE_ID, isRead, type AgentId, type AppState, type Notice, type OpenTarget, type SpeakerId } from '../../shared/types'
import { AGENTS, JESION, PESTKA, type AgentCard } from './data'
import { FeastBar, useEve, type Feast } from './Feast'
import { Garden, type Command } from './Garden'
import { LimitsPanel } from './Panels'
import { GalaxyScreen, PlanetScreen } from './Space'
import { Conversation } from './Conversation'
import { HeavenScreen } from './Heaven'
import { Icon, portraitOf } from './Icon'
import { Nav, type Screen } from './Nav'
import { iconKey, Toasts } from './Notices'
import { PalChat, type Drafts, type Talk } from './PalChat'
import { SIDE, SidePanel } from './Resize'
import { BlockbenchCheck } from './Blockbench'
import { StudioKit } from './Studio'
import { DetachButton, LoginNeeded, TalkAway, talkSpeaker } from './Talk'
import { Trail } from './Trail'
import { Visitor } from './Visitor'
import { grid } from './world/pixel'
import { useSkin } from './world/skin'
import { Storm } from './world/storm'
import { t } from '../../shared/i18n'


type Pear = AgentCard & { id: AgentId }

function kept<T>(name: 'rozmowy' | 'bozek'): T | null {
  try {
    return JSON.parse(sessionStorage.getItem('szkice') ?? '{}')[name] ?? null
  } catch {
    return null
  }
}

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
  // Rozmowa wysuwa się dopiero po kliknięciu postaci, więc na co dzień widać cały ogród.
  const [opened, setOpened] = useState(false)
  const setSelected = useCallback(
    (id: SpeakerId) => {
      setPicked(id)
      if (apart) void window.garden.openTalk(id)
      else setOpened(true)
    },
    [apart]
  )
  const talking = opened && !apart
  const [drafts, setDrafts] = useState<Record<string, string>>(() => kept('rozmowy') ?? {})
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
  const [notes, setNotes] = useState<Drafts>(() => kept('bozek') ?? { [OFFICE_ID]: '', [GOD_ID]: '' })
  // Zmiana języka wczytuje ekran od nowa, a niewysłane wiadomości mają to przetrwać.
  useEffect(() => {
    const keep = () => sessionStorage.setItem('szkice', JSON.stringify({ rozmowy: drafts, bozek: notes }))
    window.addEventListener('pagehide', keep)
    return () => window.removeEventListener('pagehide', keep)
  }, [drafts, notes])
  useEffect(() => {
    if (!state.helper || state.office.open || apart) setChatting(false)
  }, [state.helper, state.office.open, apart])
  const visitor = (follow?: () => { x: number; y: number } | null) => {
    const where = screen === 'garden' && !active ? 'planet' : screen
    return state.helper && <Visitor key={where} state={state} screen={where} feast={!!feast} follow={follow} open={chatting} onClick={() => (apart ? void window.garden.openTalk(OFFICE_ID) : setChatting(!chatting))} />
  }
  // To, na co użytkownik właśnie patrzy, nie potrzebuje dymka.
  const hide = useCallback(
    (notice: Notice) =>
      isRead(notice, state.talk, active) ||
      (document.hasFocus() &&
      ((chatting && notice.who === talk) || (notice.who !== OFFICE_ID && (notice.garden ? screen === 'garden' && notice.garden === active && notice.speaker === selected && talking : screen === 'heaven')))),
    [screen, active, selected, talking, chatting, talk, state.talk]
  )
  const [feast, setFeast] = useState<Feast | null>(null)
  const party = (on: boolean) => travel('garden', () => setFeast(on ? { key: 1, act: 'start', carol: false } : null))
  const toGarden = () => travel('garden')
  const here = screen === 'garden' && !active ? 'planet' : screen
  const extras = (
    <Nav
      state={state}
      here={here}
      go={travel}
      seen={seen}
      onSeen={() => setSeen(state.notices.at(-1)?.id ?? 0)}
      onNotice={openNotice}
      onPlant={
        here === 'garden' && !state.planted
          ? () => {
              void window.garden.plant()
              setSelected('pestka')
            }
          : undefined
      }
    />
  )
  const setDraft = (text: string) => setDrafts((all) => ({ ...all, [GOD_ID]: text }))
  return (
    <>
      {/* Gdy bożek stoi na pulpicie, to on przynosi wiadomości. */}
      {chatting && <PalChat state={state} talk={talk} setTalk={setTalk} drafts={notes} setDrafts={setNotes} onClose={() => setChatting(false)} />}
      {(!state.helper || state.visiting) && <Toasts notices={state.notices} seen={seen} hide={hide} onOpen={openNotice} />}
      <Trail here={here} active={active} gardens={gardens} travel={travel} />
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
        <PlanetScreen state={state} extras={extras} guest={visitor()} onEnter={toGarden} onPlan={() => travel('heaven')} />
      ) : (
        <Main state={state} extras={extras} guest={visitor()} selectedId={selected} setSelectedId={setSelected} open={talking} onClose={() => setOpened(false)} drafts={drafts} setDrafts={setDrafts} seenGift={seenGift} feast={feast} setFeast={setFeast} party={party} />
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
  /** Wybiera postać i wysuwa rozmowę z nią. */
  setSelectedId: (id: SpeakerId) => void
  open: boolean
  onClose: () => void
  drafts: Record<string, string>
  setDrafts: Dispatch<SetStateAction<Record<string, string>>>
  seenGift: RefObject<number>
  feast: Feast | null
  setFeast: (feast: Feast) => void
  /** Zaczyna albo kończy Wigilię. */
  party: (on: boolean) => void
}

function Main({ state, extras, guest, selectedId, setSelectedId, open, onClose, drafts, setDrafts, seenGift, feast, setFeast, party }: MainProps) {
  const eve = useEve()
  const [command, setCommand] = useState<Command | null>(null)

  const garden = state.gardens.find((other) => other.path === state.active)
  const theme = garden?.theme ?? 0
  const agents = (state.planted ? [...AGENTS, PESTKA] : AGENTS) as Pear[]
  const pear = agents.find((agent) => agent.id === selectedId)
  const card = pear ?? JESION
  // Prośby o zgodę widać zawsze, także gdy rozmowa jest schowana albo dotyczy kogoś innego.
  const waiting = [JESION, ...agents].filter((other) => !(open && other.id === card.id) && (state.agents[other.id].asks.length || state.agents[other.id].paused))

  const [gift, setGift] = useState<{ key: number; agent: AgentId } | null>(null)
  useEffect(() => {
    const latest = state.gift
    if (!latest || latest.id <= seenGift.current) return
    seenGift.current = latest.id
    if (!latest.garden || latest.garden === state.active) setGift({ key: latest.id, agent: latest.agent })
  }, [state.gift, state.active, seenGift])
  // Po wysunięciu rozmowy można od razu pisać, a Escape ją chowa.
  useEffect(() => {
    if (!open) return
    document.getElementById('msg')?.focus({ preventScroll: true })
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, card.id])
  const side = Math.min(state.layout.side ?? SIDE, Math.max(SIDE, innerWidth - 620))
  const shift = useShift(open ? side : 0, card.id)

  const agent = state.agents[card.id]
  const draftKey = `${state.active}|${card.id}`
  const draft = drafts[draftKey] ?? ''

  return (
    <div className="app" data-theme={feast ? 2 : theme} style={{ ['--room' as string]: `${open ? side : 0}px` }}>
      <main className="garden">
        {/* Scena się nie zmniejsza, tylko przesuwa, więc postacie nie skaczą. */}
        <div className="stage" style={{ transform: shift ? `translateX(${-shift}px)` : undefined }}>
          <Garden
            state={state}
            agents={agents}
            selected={open ? card.id : null}
            theme={theme}
            command={command}
            gift={gift}
            feast={feast}
            onSelect={(id) => {
              // Przy wigilijnym stole kliknięcie to pogawędka, a nie praca.
              if (!feast || state.agents[id].status !== 'idle') setSelectedId(id)
            }}
          />
          {guest}
        </div>

        <header className="topbar">
          <div className="topbar-side">
            <div className="topbar-line">
              {extras}
              <h1 title={garden?.name}>{garden?.name}</h1>
              {eve && !feast && (
                <button className="pb allow feast-start" onClick={() => party(true)}>
                  {t`Zacznij Wigilię`}
                </button>
              )}
            </div>
          </div>
          <div className="topbar-side topbar-right">
            <LimitsPanel state={state} />
          </div>
        </header>

        <footer className="garden-foot">
          {!open && !feast && <LoginNeeded problem={state.accountProblem} />}
          {!open && <Waiting who={waiting} onShow={setSelectedId} />}
          {feast ? (
            <FeastBar feast={feast} onChange={setFeast} onEnd={() => party(false)} />
          ) : (
            !open && (
              <button className="pb light start" title={t`Napisz do Jesiona, a on rozdzieli pracę. Możesz też kliknąć gruszkę`} onClick={() => setSelectedId(TREE_ID)}>
                {t`Co robimy?`}
              </button>
            )
          )}
        </footer>
      </main>

      <SidePanel state={state} label={t`Rozmowa z agentem`} open={open}>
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
          placeholder={pear ? t`Co mam zrobić?` : t`Co robimy?`}
          disabled={!state.active}
          tools={
            <div className="chat-tools">
              <DetachButton who={card.id} draft={draft} onDone={() => setDrafts((all) => ({ ...all, [draftKey]: '' }))} />
              <button className="pb light icon-button" aria-label={t`Schowaj rozmowę`} title={t`Schowaj rozmowę (Escape)`} onClick={onClose}>
                <Icon name="close" />
              </button>
            </div>
          }
          above={
            <>
              <LoginNeeded problem={state.accountProblem} />
              <Waiting who={waiting} onShow={setSelectedId} />
            </>
          }
        >
          <Kit key={card.id} state={state} pear={pear} studio={garden?.world === 'roblox' && <StudioKit key={garden.path} busy={garden.working > 0} onJob={setSelectedId} />} models={garden?.world === 'blockbench' && <BlockbenchCheck />} />
        </Conversation>
        )}
      </SidePanel>
    </div>
  )
}

/** Kto w tym ogrodzie czeka na zgodę albo ma przerwę. */
function Waiting({ who, onShow }: { who: AgentCard[]; onShow: (id: SpeakerId) => void }) {
  return who.map((other) => (
    <button key={other.id} className="pb waiting" onClick={() => onShow(other.id)}>
      {other.name} {t`czeka na Twoją decyzję. Pokaż`}
    </button>
  ))
}

/** O ile przesunąć scenę, żeby wysunięta rozmowa nie zasłoniła tego, z kim rozmawiamy. */
function useShift(side: number, id: SpeakerId): number {
  const [wide, setWide] = useState(innerWidth)
  useEffect(() => {
    const onResize = () => setWide(innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  if (!side) return 0
  // Gruszki z taczkami sięgają około 600 pikseli od środka. Gdy tyle nie ma, pierwszeństwo ma strona rozmówcy.
  const lack = Math.max(0, 600 - (wide - side) / 2)
  const lean = id === 'klapsa' || id === 'faworytka' ? -lack : id === 'lukasowka' || id === 'konferencja' ? lack : 0
  return grid(Math.min(Math.max(side / 2 + lean, 0), side - 24))
}

/** Narzędzia rozmówcy, schowane pod małymi przyciskami: skille z szopy, praca w Roblox Studio i w Blockbenchu. */
function Kit({ state, pear, studio, models }: { state: AppState; pear: Pear | undefined; studio: ReactNode; models: ReactNode }) {
  const [open, setOpen] = useState<'no' | 'skills' | 'studio' | 'models'>('no')
  const count = pear ? state.skills[pear.id].length : state.library.length
  const tab = (id: 'skills' | 'studio' | 'models', text: string) => (
    <button className="pb kind" aria-pressed={open === id} aria-expanded={open === id} onClick={() => setOpen(open === id ? 'no' : id)}>
      {text}
    </button>
  )
  return (
    <section className="kit" aria-label={t`Narzędzia`}>
      <div className="kinds">
        {tab('skills', `${pear ? t`Skille` : t`Szopa`}: ${count}`)}
        {studio && tab('studio', 'Roblox Studio')}
        {models && tab('models', 'Blockbench')}
      </div>
      {open === 'skills' && <Shed state={state} pear={pear} />}
      {open === 'studio' && studio}
      {open === 'models' && models}
    </section>
  )
}

/** Skille wybranej gruszki do włączania i wyłączania, a za nimi reszta szopy. */
function Shed({ state, pear }: { state: AppState; pear: Pear | undefined }) {
  const owned = pear ? state.owned[pear.id] : []
  const active = pear ? state.skills[pear.id] : []
  const users = (id: string) => AGENT_IDS.filter((agent) => state.skills[agent].includes(id)).map((agent) => AGENT_NAMES[agent]).join(', ') || t`nikt`
  const tip = (skill: AppState['library'][number]) => t`${skill.about}. Używa: ${users(skill.id)}. Źródło: ${skill.source}`
  if (!state.library.length) return <p className="hint">{t`Szopa jest pusta. Skille znajdziesz w Galaktyce.`}</p>
  return (
    <div className="crates">
      {[...state.library]
        .sort((a, b) => Number(owned.includes(b.id)) - Number(owned.includes(a.id)))
        .map((skill) => {
          if (!pear)
            return (
              <span key={skill.id} className="crate" title={tip(skill)}>
                {skill.name}
              </span>
            )
          const on = active.includes(skill.id)
          return (
            <button key={skill.id} className="crate" role="switch" aria-checked={on} title={tip(skill)} onClick={() => void window.garden.setSkill(pear.id, skill.id, !on)}>
              <i className="switch" aria-hidden="true" />
              {skill.name}
            </button>
          )
        })}
    </div>
  )
}
