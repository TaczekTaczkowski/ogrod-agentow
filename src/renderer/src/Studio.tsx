import { useEffect, useState, type ReactNode } from 'react'
import type { AgentId, StudioJob, StudioStatus } from '../../shared/types'

const STUDIO_TEXT: Record<StudioStatus['state'], string> = {
  ready: 'Roblox Studio podłączone',
  closed: 'Nie widzę projektu w Roblox Studio. Otwórz go, w Asystencie wejdź w „... > Manage MCP Servers” i włącz „Enable Studio as MCP server”.',
  refused: 'Roblox Studio jest otwarte, ale odrzuca połączenie. Zamknij Studio i tę aplikację, a potem otwórz je jeszcze raz.',
  missing: 'Nie znalazłem Roblox Studio na tym komputerze.'
}

/** Stan połączenia w jednej linijce. Szczegóły i przyciski dopiero po kliknięciu. */
export function Fold({ ready, text, children }: { ready: boolean; text: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="fold">
      <button className="pb light" aria-expanded={open} onClick={() => setOpen(!open)}>
        <i className="dot" data-status={ready ? 'working' : 'idle'} aria-hidden="true" /> {text}
      </button>
      {open && children}
    </div>
  )
}

/** Czy Marian ma z czym pracować. Gdy ktoś już pracuje, nie wchodzimy mu w połączenie. */
export function StudioCheck({ busy, fold = false }: { busy: boolean; fold?: boolean }) {
  const [status, setStatus] = useState<StudioStatus | null>(null)
  const [checking, setChecking] = useState(false)
  const check = async () => {
    setChecking(true)
    setStatus(await window.garden.studioStatus().finally(() => setChecking(false)))
  }
  useEffect(() => {
    if (!busy) void check()
  }, [])
  const ready = status?.state === 'ready'
  const panel = (
    <div className="pb studio">
      <p role="status">
        <i className="dot" data-status={ready ? 'working' : 'idle'} aria-hidden="true" />{' '}
        {checking ? 'Sprawdzam Roblox Studio…' : status ? STUDIO_TEXT[status.state] : busy ? 'Ktoś teraz pracuje w grze.' : ''}
        {!checking && status?.places.length ? `: ${status.places.join(', ')}` : ''}
      </p>
      <button className="pb light" disabled={checking || busy} onClick={() => void check()}>
        Sprawdź
      </button>
    </div>
  )
  const short = checking ? 'Sprawdzam Roblox Studio…' : ready ? 'Roblox Studio podłączone' : status ? 'Roblox Studio niepodłączone' : 'Ktoś teraz pracuje w grze'
  return fold ? (
    <Fold ready={ready} text={short}>
      {panel}
    </Fold>
  ) : (
    panel
  )
}

const JOBS: Array<{ id: StudioJob; name: string; title: string }> = [
  { id: 'rozejrzyj', name: 'Rozejrzyj się', title: 'Marian opisze grę i podpowie następne kroki. Niczego nie zmieni.' },
  { id: 'przetestuj', name: 'Przetestuj', title: 'Gruszlock uruchomi próbną grę i poszuka błędów.' },
  { id: 'publikacja', name: 'Przed publikacją', title: 'Gruszlock sprawdzi oszustwa, zapis postępów, cudze modele, płynność i telefon.' }
]

/** Skrzynka narzędzi do gry na Roblox. Kopię robi sama aplikacja, bez zużycia limitu. */
export function StudioKit({ busy, onJob }: { busy: boolean; onJob: (who: AgentId) => void }) {
  const [open, setOpen] = useState(false)
  const [copying, setCopying] = useState(false)
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)

  async function start(job: StudioJob) {
    setNote(null)
    const done = await window.garden.studioJob(job)
    if (done.ok) onJob(done.value)
    else setNote({ ok: false, text: done.error })
  }

  async function copy(other: boolean) {
    setCopying(true)
    setNote(null)
    const done = await window.garden.backupGame(other)
    setCopying(false)
    if (!done.ok) setNote({ ok: false, text: done.error })
    else if (done.value) setNote({ ok: true, text: done.value })
  }

  return (
    <section className="studio-kit" aria-label="Roblox Studio">
      <div className="studio-jobs">
        {JOBS.map((job) => (
          <button key={job.id} className="pb light" title={job.title} onClick={() => void start(job.id)}>
            {job.name}
          </button>
        ))}
        <button className="pb light" title="Kopiuje zapisany plik gry do folderu kopie w tym ogrodzie." disabled={copying} onClick={() => void copy(false)}>
          {copying ? 'Kopiuję…' : 'Kopia gry'}
        </button>
        <button className="pb light" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Mniej' : 'Więcej'}
        </button>
      </div>
      {note && (
        <p role="status" className={`pb notice ${note.ok ? '' : 'bad'}`}>
          {note.text}
        </p>
      )}
      {open && (
        <>
          <StudioCheck busy={busy} />
          <p className="hint">Kopia bierze plik zapisany na dysku, więc najpierw zapisz grę w Studiu.</p>
          <button className="link" disabled={copying} onClick={() => void copy(true)}>
            Zrób kopię innego pliku
          </button>
        </>
      )}
    </section>
  )
}
