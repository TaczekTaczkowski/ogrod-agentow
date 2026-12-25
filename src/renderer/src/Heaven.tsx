import { Icon } from './Icon'
import { useCallback, useEffect, useRef, useState, type FormEvent, type PointerEvent, type ReactNode } from 'react'
import { GOD_ID, GOD_NAME, type AppState, type GardenInfo, type GitInfo, type PublishPlan, type World } from '../../shared/types'
import { Conversation } from './Conversation'
import { SidePanel } from './Resize'
import { DetachButton, TalkAway } from './Talk'
import { GOD, ModePicker } from './Modes'
import { gardenStatus, useScene } from './Space'
import { HeavenScene, heavenLayout } from './world/god'
import { locale, t } from '../../shared/i18n'

const SAYINGS = [
  t`Niech commit będzie z Tobą.`,
  t`Widzę każdy średnik. Tak, ten też.`,
  t`Nie będziesz wysyłał bez testów.`,
  t`Błogosławię tę gałąź.`,
  t`I rzekłem: niech się zbuduje. I się zbudowało.`
]

/** Strzałka w lewo. Prawa to jej odbicie. */
function Arrow() {
  return (
    <Icon name="arrow" />
  )
}

const ago = (iso: string) => new Date(iso).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Niebo: Gruszko BÓG nad wszystkimi ogrodami, jego tryby i GitHub. */
export function HeavenScreen({ state, draft, setDraft, extras, guest, onGarden }: {
  state: AppState
  draft: string
  setDraft: (text: string) => void
  extras: ReactNode
  /** Bożek siada na ramieniu. */
  guest: (shoulder: () => { x: number; y: number } | null) => ReactNode
  onGarden: (path: string) => void
}) {
  const front = useRef<HTMLCanvasElement>(null)
  const { canvas, scene, size } = useScene((element) => new HeavenScene(element, front.current!))
  const [tab, setTab] = useState<'chat' | 'git'>('chat')
  const [hint, setHint] = useState<{ text: string; pointer: boolean }>({ text: '', pointer: false })
  const [saying, setSaying] = useState('')
  const drag = useRef<{ x: number; moved: number; planet: boolean } | null>(null)
  const { god, godMode, gardens } = state
  const held = Math.max(0, gardens.findIndex((garden) => garden.path === state.active))
  const garden = gardens[held]
  const spot = heavenLayout(size.width, size.height)
  const missions = gardens.filter((item) => item.mission)
  const speaking = god.status === 'working' && god.messages.at(-1)?.from === 'agent'

  useEffect(() => {
    scene.current?.update(
      gardens.map(({ theme, working, asks, mission }) => ({ theme, working: working > 0, asks: asks > 0, mission })),
      held,
      god.status === 'working' || gardens.some((item) => item.mission),
      speaking,
      god.asks.length > 0
    )
  }, [scene, gardens, held, god.status, god.asks.length, speaking])

  const turn = useCallback(
    (by: number) => {
      const next = gardens[(held + by + gardens.length) % gardens.length]
      if (next) void window.garden.selectGarden(next.path)
    },
    [gardens, held]
  )
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, [role=radiogroup], code')) return
      if (event.key === 'ArrowLeft') turn(-1)
      if (event.key === 'ArrowRight') turn(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [turn])
  useEffect(() => {
    if (!saying) return
    const timer = setTimeout(() => setSaying(''), 3500)
    return () => clearTimeout(timer)
  }, [saying])

  const place = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    return [event.clientX - box.left, event.clientY - box.top] as const
  }
  function onMove(event: PointerEvent<HTMLElement>) {
    const touched = scene.current?.point(...place(event)) ?? null
    if (drag.current?.planet) {
      const by = event.clientX - drag.current.x
      drag.current.x = event.clientX
      drag.current.moved += Math.abs(by)
      scene.current?.drag(by)
    }
    const text = touched?.kind === 'world' ? (gardens[touched.index]?.name ?? '') : touched?.kind === 'planet' ? t`Kliknij, żeby wejść do ogrodu. Przeciągnij, żeby potrząsnąć drzewem` : ''
    if (text !== hint.text || !!touched !== hint.pointer) setHint({ text, pointer: !!touched })
  }
  function onUp(event: PointerEvent<HTMLElement>) {
    const from = drag.current
    drag.current = null
    if (!from || from.moved > 6) return
    const touched = scene.current?.touch(...place(event))
    if (touched?.kind === 'planet' && from.planet && garden) onGarden(garden.path)
    else if (touched?.kind === 'world') void window.garden.selectGarden(gardens[touched.index].path)
    else if (touched?.kind === 'god') {
      scene.current?.bless()
      setSaying((old) => SAYINGS[(SAYINGS.indexOf(old) + 1 + Math.floor(Math.random() * (SAYINGS.length - 1))) % SAYINGS.length])
    }
  }

  return (
    <main className="space galaxy">
      <div className="galaxy-sky heaven-sky">
        <canvas ref={canvas} className="scene" aria-hidden="true" />
        <canvas ref={front} className="scene" aria-hidden="true" />
        <div
          className="heaven-touch"
          title={hint.text}
          data-pointer={hint.pointer}
          onPointerMove={onMove}
          onPointerDown={(event) => {
            if (event.button !== 0) return
            event.currentTarget.setPointerCapture(event.pointerId)
            drag.current = { x: event.clientX, moved: 0, planet: scene.current?.touch(...place(event))?.kind === 'planet' }
          }}
          onPointerUp={onUp}
          onPointerCancel={() => (drag.current = null)}
        />
        {guest(() => scene.current?.shoulder() ?? null)}
        <header className="topbar">
          <div className="topbar-side">
            <div className="topbar-line">
              {extras}
              <h1>{GOD_NAME}</h1>
            </div>
          </div>
        </header>
        {saying && (
          <p className="pb god-says" role="status" style={{ left: Math.min(spot.headX, size.width - 230), top: spot.bubbleY }}>
            {saying}
          </p>
        )}
        {garden ? (
          <>
            {gardens.length > 1 && (
              <>
                <button className="turn" style={{ left: spot.left, top: spot.planetY }} aria-label={t`Poprzedni projekt`} title={t`Poprzedni projekt (strzałka w lewo)`} onClick={() => turn(-1)}>
                  <Arrow />
                </button>
                <button className="turn next" style={{ left: spot.right, top: spot.planetY }} aria-label={t`Następny projekt`} title={t`Następny projekt (strzałka w prawo)`} onClick={() => turn(1)}>
                  <Arrow />
                </button>
              </>
            )}
            <button className="pb held" style={{ left: spot.cx, top: spot.labelY }} title={t`Wejdź do ogrodu: ${garden.path}`} onClick={() => onGarden(garden.path)}>
              {garden.name}
              <small aria-live="polite" className="bits">
                <span>{worldStatus(garden)}</span>
                {gardens.length > 1 && <span>{t`${held + 1} z ${gardens.length}`}</span>}
              </small>
            </button>
          </>
        ) : (
          <p className="pb no-worlds">{t`Nie masz jeszcze żadnego ogrodu. Załóż go na planecie.`}</p>
        )}
      </div>

      <SidePanel state={state} className="heaven-panel" label={GOD_NAME}>
        <div className="chat-tabs heaven-tabs">
          <button className="pb" aria-pressed={tab === 'chat'} onClick={() => setTab('chat')}>
            {t`Rozmowa`}
          </button>
          <button className="pb" aria-pressed={tab === 'git'} onClick={() => setTab('git')}>
            {t`Commity i GitHub`}
          </button>
          {tab === 'chat' && !state.talk && <DetachButton who={GOD_ID} draft={draft} onDone={() => setDraft('')} />}
        </div>
        {tab === 'git' ? (
          <GitPanel state={state} />
        ) : state.talk ? (
          <TalkAway who={GOD_ID} />
        ) : (
          <Conversation who={GOD} agent={god} theme={0} draft={draft} setDraft={setDraft} placeholder={garden ? t`Co zrobić z: ${garden.name}?` : t`Co mam sprawdzić?`} above={
            god.status === 'idle' && missions.length > 0 && (
              <div className="pb waiting mission">
                <span>{t`Drzewa wykonują rozkaz:`} {missions.map((item) => item.name).join(', ')}</span>
                <button className="pb light" onClick={() => void window.garden.stop(GOD_ID)}>
                  {t`Zatrzymaj`}
                </button>
              </div>
            )
          }>
            <ModePicker mode={godMode} />
          </Conversation>
        )}
      </SidePanel>
    </main>
  )
}

function worldStatus(garden: GardenInfo): string {
  return garden.mission && !garden.asks ? t`Wykonuje rozkaz` : gardenStatus(garden)
}

function GitPanel({ state }: { state: AppState }) {
  const [list, setList] = useState<GitInfo[] | null>(null)
  const count = state.gardens.length

  useEffect(() => {
    let current = true
    const read = () => void window.garden.readGit().then((next) => current && setList(next))
    read()
    window.addEventListener('focus', read)
    return () => {
      current = false
      window.removeEventListener('focus', read)
    }
  }, [state.gitVersion, count])

  if (!list) return <p className="hint">{t`Czytam commity…`}</p>
  if (!list.length) return <p className="hint">{t`Nie masz jeszcze żadnego ogrodu.`}</p>
  return (
    <ul className="offers repos">
      {[...list].sort((a, b) => Number(b.path === state.active) - Number(a.path === state.active)).map((info) => {
        const garden = state.gardens.find((other) => other.path === info.path)
        return <Repository key={info.path} info={info} busy={(garden?.working ?? 0) > 0} world={garden?.world ?? 'zwykly'} site={garden?.site ?? null} />
      })}
    </ul>
  )
}

/** Publikowanie strony na Vercelu: najpierw pokazuje, co poleci, a wysyła dopiero po zgodzie. */
function Publish({ path, site, busy }: { path: string; site: string | null; busy: boolean }) {
  const [step, setStep] = useState<'rest' | 'checking' | 'sending'>('rest')
  const [plan, setPlan] = useState<PublishPlan | null>(null)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)

  async function check() {
    setStep('checking')
    setResult(null)
    const next = await window.garden.planPublish(path)
    setStep('rest')
    if (next.ok) setPlan(next.value)
    else setResult({ ok: false, text: next.error })
  }

  async function send(seen: PublishPlan) {
    setPlan(null)
    setStep('sending')
    const done = await window.garden.publish(path, seen)
    setStep('rest')
    setResult(done.ok ? { ok: true, text: t`Opublikowano: ${done.value}` } : { ok: false, text: done.error })
  }

  return (
    <>
      {site && (
        <button className="link" title={t`Otwórz stronę`} onClick={() => void window.garden.openSite(path)}>
          {site.replace('https://', '')}
        </button>
      )}
      {plan ? (
        <div className="pb publish" role="group" aria-label={t`Zgoda na publikację`}>
          <p>{t`Strona będzie publiczna w internecie.`}</p>
          <p>{t`Konto Vercel:`} {plan.account}</p>
          <p>{t`Projekt:`} {plan.project}. {plan.exists ? t`Już tam jest, więc jego obecna strona zostanie zastąpiona.` : t`Powstanie nowy.`}</p>
          <p>{t`Pliki w folderze:`} {plan.files}</p>
          {plan.secrets.length > 0 && <p>{t`Nie wyślę tajnych plików, dopiszę je do .vercelignore:`} {plan.secrets.join(', ')}</p>}
          <div className="naming-actions">
            <button className="pb allow" disabled={busy} onClick={() => void send(plan)}>
              {t`Zezwól`}
            </button>
            <button className="pb light" onClick={() => setPlan(null)}>
              {t`Odrzuć`}
            </button>
          </div>
        </div>
      ) : (
        <button className="pb light push" disabled={busy || step !== 'rest'} onClick={() => void check()}>
          {step === 'checking' ? t`Sprawdzam…` : step === 'sending' ? t`Publikuję, to może potrwać kilka minut…` : site ? t`Opublikuj nową wersję` : t`Opublikuj na Vercelu`}
        </button>
      )}
      {result && (
        <p role="status" className={`pb notice ${result.ok ? '' : 'bad'}`}>
          {result.text}
        </p>
      )}
    </>
  )
}

function Repository({ info, busy, world, site }: { info: GitInfo; busy: boolean; world: World; site: string | null }) {
  const [message, setMessage] = useState('')
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)
  const [all, setAll] = useState(false)
  const commits = all ? info.commits : info.commits.slice(0, 4)

  async function run(action: Promise<{ ok: true; value: string } | { ok: false; error: string }>) {
    setRunning(true)
    setResult(null)
    const done = await action
    setRunning(false)
    setResult(done.ok ? { ok: true, text: done.value } : { ok: false, text: done.error })
    if (done.ok) setMessage('')
  }

  const save = (event: FormEvent) => {
    event.preventDefault()
    if (message.trim()) void run(window.garden.commit(info.path, message))
  }

  return (
    <li className="pb repository">
      <h3>{info.name}</h3>
      <p className="bits">
        <span>{info.repo ? (info.changes ? t`Niezapisane pliki: ${info.changes}` : t`Wszystko zapisane`) : t`Bez commitów. Pierwszy założy repozytorium.`}</span>
        {info.ahead > 0 && <span>{t`Do wysłania:`} {info.ahead}</span>}
      </p>
      {info.link ? (
        <button className="link" title={t`Otwórz na GitHubie`} onClick={() => void window.garden.openRepo(info.path)}>
          {info.remote}
        </button>
      ) : (
        <small>{info.remote ?? t`Nie ma go jeszcze na GitHubie`}</small>
      )}
      {(!info.repo || info.changes > 0) && !info.error && (
        <form className="commit-form" onSubmit={save}>
          <input className="pb" aria-label={t`Opis commita, ${info.name}`} placeholder={t`Co się zmieniło?`} value={message} maxLength={500} onChange={(event) => setMessage(event.target.value)} />
          <button className="pb allow" type="submit" disabled={running || busy || !message.trim()}>
            Commit
          </button>
        </form>
      )}
      {info.ahead > 0 && (
        <button className="pb dark push" disabled={running || busy} onClick={() => void run(window.garden.push(info.path))}>
          {running ? t`Chwila…` : info.remote ? t`Wyślij na GitHuba` : t`Załóż prywatne repozytorium i wyślij`}
        </button>
      )}
      {world === 'zwykly' && <Publish path={info.path} site={site} busy={busy || running} />}
      {busy && <small>{t`Ktoś tu jeszcze pracuje, więc commity i publikacja poczekają.`}</small>}
      {(result || info.error) && (
        <p role="status" className={`pb notice ${result?.ok ? '' : 'bad'}`}>
          {result?.text ?? info.error}
        </p>
      )}
      {commits.length > 0 && (
        <ol className="commits">
          {commits.map((commit, index) => (
            <li key={commit.id} data-local={index < info.ahead} title={index < info.ahead ? t`Jeszcze nie na GitHubie` : t`Na GitHubie`}>
              {commit.text}
              <small className="bits">
                <span>{ago(commit.at)}</span>
                <span>{commit.author}</span>
                <span>{commit.id}</span>
              </small>
            </li>
          ))}
        </ol>
      )}
      {info.commits.length > 4 && (
        <button className="link" onClick={() => setAll(!all)}>
          {all ? t`Zwiń` : t`Pokaż więcej (${info.commits.length - 4})`}
        </button>
      )}
    </li>
  )
}
