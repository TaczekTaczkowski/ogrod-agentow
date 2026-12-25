import { useEffect, useState } from 'react'
import { AGENT_IDS, GOD_ID, OFFICE_ID, TREE_ID, type AccountProblem, type ActorId, type AgentId, type AppState } from '../../shared/types'
import { Conversation } from './Conversation'
import { AGENTS, JESION, PESTKA } from './data'
import { Icon, Portrait } from './Icon'
import { BOZEK, GOD, ModePicker } from './Modes'
import { t } from '../../shared/i18n'

/** Odłącza rozmowę do osobnego okna, razem z zaczętym tekstem. */
export function DetachButton({ who, draft, onDone }: { who: ActorId; draft: string; onDone: () => void }) {
  return (
    <button
      className="pb light icon-button detach"
      aria-label={t`Otwórz rozmowę w osobnym oknie`}
      title={t`Otwórz rozmowę w osobnym oknie`}
      onClick={() => {
        void window.garden.openTalk(who, draft)
        onDone()
      }}
    >
      <Icon name="detach" />
    </button>
  )
}

/** To, co zostaje w panelu, gdy rozmowa jest w osobnym oknie. */
export function TalkAway({ who }: { who: ActorId }) {
  return (
    <div className="talk-away">
      <Portrait id={who} theme={0} size="big" />
      <p>{t`Rozmowa jest w osobnym oknie.`}</p>
      <button className="pb dark" onClick={() => void window.garden.openTalk(who)}>
        {t`Pokaż okno`}
      </button>
      <button className="pb light" onClick={() => void window.garden.closeTalk()}>
        {t`Przyłącz z powrotem`}
      </button>
    </div>
  )
}

export function LoginNeeded({ problem }: { problem: AccountProblem | null }) {
  if (!problem) return null
  return (
    <div className="pb waiting login-needed" role="status">
      <p>{problem === 'login' ? <>{t`Uruchom`} <code>claude</code> {t`w terminalu i się zaloguj.`}</> : t`To połączenie nie używa planu Claude. Zaloguj się na konto z planem.`}</p>
      <button className="pb dark" onClick={() => void window.garden.connect('claude')}>
        {t`Otwórz logowanie`}
      </button>
    </div>
  )
}

/** Osobne okno: jedna rozmowa na całe okno, a u góry wybór postaci. */
export function TalkWindow() {
  const [state, setState] = useState<AppState | null>(null)
  useEffect(() => {
    document.title = t`Rozmowa`
    const off = window.garden.onState(setState)
    void window.garden.getState().then(setState)
    return off
  }, [])
  return state?.talk && <Room state={state} talk={state.talk} />
}

function Room({ state, talk }: { state: AppState; talk: NonNullable<AppState['talk']> }) {
  const garden = state.gardens.find((other) => other.path === state.active)
  const theme = garden?.theme ?? 0
  const pears = state.planted ? [...AGENTS, PESTKA] : AGENTS
  const actors = [BOZEK, GOD, ...(garden ? [JESION, ...pears] : [])]
  const card = actors.find((other) => other.id === talk.who) ?? BOZEK
  const id = card.id as ActorId
  const own = id === GOD_ID || id === OFFICE_ID
  const agentOf = (who: ActorId) => (who === GOD_ID ? state.god : who === OFFICE_ID ? state.bozek : state.agents[who])
  const key = own ? id : `${state.active}|${id}`
  const [drafts, setDrafts] = useState<Record<string, string>>({ [key]: talk.draft })
  const pear = AGENT_IDS.includes(id as AgentId)
  useEffect(() => document.getElementById('msg')?.focus({ preventScroll: true }), [key])
  return (
    <main className="chat talk" aria-label={t`Rozmowa`}>
      <div className="chat-tabs">
        {actors.map((other) => {
          const asks = agentOf(other.id as ActorId).asks.length > 0
          return (
            <button key={other.id} className="pb" aria-pressed={other.id === id} aria-label={asks ? t`${other.name} czeka na zgodę` : other.name} title={other.name} onClick={() => void window.garden.turnTalk(other.id as ActorId)}>
              <Portrait id={other.id as ActorId} theme={theme} size="small" />
              {asks && <span className="badge">!</span>}
            </button>
          )
        })}
        <button className="pb light attach" title={t`Zamknij to okno i wróć do rozmowy w aplikacji`} onClick={() => void window.garden.closeTalk()}>
          {t`Przyłącz`}
        </button>
      </div>
      <Conversation
        key={key}
        who={{ ...card, id }}
        agent={agentOf(id)}
        theme={theme}
        draft={drafts[key] ?? ''}
        setDraft={(text) => setDrafts((all) => ({ ...all, [key]: text }))}
        placeholder={id === OFFICE_ID ? t`Napisz do bożka` : id === GOD_ID ? t`Napisz do Boga` : pear ? t`Co mam zrobić?` : t`Co robimy?`}
        above={<LoginNeeded problem={state.accountProblem} />}
      >
        {id === GOD_ID ? <ModePicker mode={state.godMode} /> : !own && <p className="talk-garden">{t`Ogród:`} {garden?.name}</p>}
      </Conversation>
    </main>
  )
}

/** Postać z ogrodu, z którą toczy się odłączona rozmowa. */
export function talkSpeaker(state: AppState): typeof TREE_ID | AgentId | null {
  const who = state.talk?.who
  return who && who !== GOD_ID && who !== OFFICE_ID ? who : null
}
