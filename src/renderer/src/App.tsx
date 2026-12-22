import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type FormEvent, type RefObject, type SetStateAction } from 'react'
import { AGENT_IDS, AGENT_NAMES, TREE_ID, type AgentId, type AppState, type ChatMessage, type SpeakerId } from '../../shared/types'
import { AGENTS, JESION, PESTKA, type AgentCard } from './data'
import { Garden, type Command } from './Garden'
import { LimitsPanel } from './Panels'
import { GalaxyScreen, PlanetScreen } from './Space'
import { Accounts } from './Accounts'
import { BrainBadge, Icon, Portrait } from './Icon'

type Screen = 'garden' | 'planet' | 'galaxy'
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
  const [selected, setSelected] = useState<SpeakerId>(TREE_ID)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  // Światełka z poprzedniego ogrodu albo sprzed otwarcia okna już nie lecą.
  const seenGift = useRef(state.gift?.id ?? 0)
  const { gardens, active } = state

  // Szybkie przełączanie: Ctrl+1 do Ctrl+9 działa na każdym ekranie, Escape wraca do ogrodu.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && active) setScreen('garden')
      if (!event.ctrlKey || event.altKey || event.shiftKey || !/^[1-9]$/.test(event.key)) return
      const garden = gardens[Number(event.key) - 1]
      if (!garden) return
      event.preventDefault()
      void window.garden.selectGarden(garden.path)
      setScreen('garden')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [gardens, active])

  const toGarden = () => setScreen('garden')
  if (screen === 'galaxy') return <GalaxyScreen state={state} onBack={toGarden} onPlanet={() => setScreen('planet')} />
  if (screen === 'planet' || !active) return <PlanetScreen state={state} onEnter={toGarden} onGalaxy={() => setScreen('galaxy')} />
  return <Main state={state} selectedId={selected} setSelectedId={setSelected} drafts={drafts} setDrafts={setDrafts} seenGift={seenGift} go={setScreen} />
}

interface MainProps {
  state: AppState
  selectedId: SpeakerId
  setSelectedId: (id: SpeakerId) => void
  drafts: Record<string, string>
  setDrafts: Dispatch<SetStateAction<Record<string, string>>>
  seenGift: RefObject<number>
  go: (screen: Screen) => void
}

function Main({ state, selectedId, setSelectedId, drafts, setDrafts, seenGift, go }: MainProps) {
  const [command, setCommand] = useState<Command | null>(null)
  const messagesRef = useRef<HTMLDivElement>(null)
  const atBottom = useRef(true)

  const garden = state.gardens.find((other) => other.path === state.active)
  const theme = garden?.theme ?? 0
  const asksElsewhere = state.gardens.some((other) => other !== garden && other.asks > 0)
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
  const agent = state.agents[card.id]
  const busy = agent.status !== 'idle'
  const ask = agent.asks[0]
  const draftKey = `${state.active}|${card.id}`
  const draft = drafts[draftKey] ?? ''

  const messages: ChatMessage[] = [
    { id: 0, from: 'agent', text: card.hello },
    ...agent.messages.filter((message) => message.text)
  ]

  // Nowe wiadomości przewijają rozmowę, chyba że użytkownik czyta wyżej.
  useLayoutEffect(() => {
    const box = messagesRef.current
    if (box && atBottom.current) box.scrollTop = box.scrollHeight
  }, [state, selectedId])

  function select(id: SpeakerId) {
    atBottom.current = true
    setSelectedId(id)
  }

  function send(event: FormEvent) {
    event.preventDefault()
    const text = draft.trim()
    if (!text || busy || !state.active) return
    atBottom.current = true
    void window.garden.send(card.id, text)
    setCommand({ key: Date.now(), text: pear ? `${card.name}: ${text}` : text })
    setDrafts((all) => ({ ...all, [draftKey]: '' }))
  }

  return (
    <div className="app" data-theme={theme}>
      <main className="garden">
        <Garden state={state} agents={agents} selected={card.id} theme={theme} command={command} gift={gift} onSelect={select} />

        <header className="topbar">
          <div className="topbar-side">
            <h1>{garden?.name}</h1>
            <div className="topbar-actions topbar-left">
              <button className="pb light icon-button" aria-label="Wybierz ogród" title={`Wybierz ogród. Teraz: ${garden?.path}`} onClick={() => go('planet')}>
                <Icon name="planet" />
                {asksElsewhere && <span className="badge" title="W innym ogrodzie ktoś czeka na zgodę">!</span>}
              </button>
              <button className="pb violet icon-button" aria-label="Galaktyka skilli" title="Galaktyka skilli" onClick={() => go('galaxy')}>
                <Icon name="galaxy" />
              </button>
              <Accounts />
              {!state.planted && (
                <button
                  className="pb light icon-button"
                  aria-label="Zasadź agenta"
                  title="Zasadź agenta"
                  onClick={() => {
                    void window.garden.plant()
                    select('pestka')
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

      <aside className="chat" aria-label="Rozmowa z agentem">
        <div className="chat-tabs">
          {[JESION, ...agents].map((other) => (
            <button key={other.id} className="pb" aria-pressed={other.id === card.id} aria-label={other.name} title={other.name} onClick={() => select(other.id)}>
              <Portrait id={other.id} theme={theme} size={30} />
            </button>
          ))}
        </div>
        <div className="chat-head">
          <Portrait id={card.id} theme={theme} size={56} />
          <div>
            <h2>{card.name}</h2>
            <p title={card.role}>
              <BrainBadge agent={agent} full />
            </p>
          </div>
        </div>

        <div
          className="messages"
          ref={messagesRef}
          aria-live="polite"
          onScroll={({ currentTarget: box }) => {
            atBottom.current = box.scrollHeight - box.scrollTop - box.clientHeight < 40
          }}
        >
          {messages.map((message) => (
            <p key={message.id} className={`${message.from === 'note' ? '' : 'pb'} message from-${message.from}`}>
              {message.from === 'tree' && <strong>Od Jesiona</strong>}
              {message.text}
            </p>
          ))}
        </div>

        {waiting.map((other) => (
          <button key={other.id} className="pb waiting" onClick={() => select(other.id)}>
            {other.name} czeka na Twoją zgodę. Pokaż
          </button>
        ))}

        {ask && (
          <div className="pb ask" key={ask.id}>
            <h3>{card.name} prosi o zgodę</h3>
            <p>{ask.question}</p>
            <code tabIndex={0}>{ask.detail}</code>
            <div className="ask-actions">
              <button className="pb allow" onClick={() => void window.garden.answer(ask.id, true)}>
                Zezwól
              </button>
              <button className="pb deny" onClick={() => void window.garden.answer(ask.id, false)}>
                Odrzuć
              </button>
            </div>
          </div>
        )}

        <form className="composer" onSubmit={send}>
          <div className="composer-row">
            <input
              className="pb"
              id="msg"
              value={draft}
              onChange={(event) => setDrafts((all) => ({ ...all, [draftKey]: event.target.value }))}
              autoComplete="off"
              aria-label={`Wiadomość, ${card.name}`}
              placeholder={pear ? 'Co mam zrobić?' : 'Co robimy?'}
              disabled={!state.active}
            />
            {busy ? (
              <button key="stop" className="pb light" type="button" aria-label="Zatrzymaj" title="Zatrzymaj" onClick={() => void window.garden.stop(card.id)}>
                <Icon name="stop" size={16} />
              </button>
            ) : (
              <button key="send" className="pb dark" type="submit" aria-label="Wyślij" title="Wyślij. Naraz pracują najwyżej 2 postacie" disabled={!state.active}>
                <Icon name="send" size={18} />
              </button>
            )}
          </div>
        </form>
      </aside>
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
        <Icon name="chest" size={26} />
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
        <Icon name={open ? 'less' : 'plus'} size={16} />
      </button>
    </section>
  )
}
