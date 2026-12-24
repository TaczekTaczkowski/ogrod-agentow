import { useEffect, useRef, useState, type FormEvent } from 'react'
import { CALENDAR_DAYS, type AppState, type Doc, type Mail, type Meeting, OFFICE_ID } from '../../shared/types'
import { GOOGLE_NAMES } from './Accounts'
import { Conversation } from './Conversation'
import { SidePanel } from './Resize'
import { DetachButton, TalkAway } from './Talk'
import { Icon } from './Icon'
import { BOZEK } from './Modes'
import { useScene } from './Space'
import { grid } from './world/pixel'
import { EGGS, officeLayout, OfficeScene, STAND_SCALE, type Egg, type Poke } from './world/office'

const SECRETS = 'biuro-sekrety'
function readSecrets(): Egg[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(SECRETS) ?? '[]')
    return EGGS.filter((egg) => Array.isArray(saved) && saved.includes(egg))
  } catch {
    return []
  }
}
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']

export function OfficeWindow() {
  const [state, setState] = useState<AppState | null>(null)
  useEffect(() => {
    document.title = 'Biuro Bożka'
    const off = window.garden.onState(setState)
    void window.garden.getState().then(setState)
    return off
  }, [])
  return state && <Room state={state} />
}

type Tab = 'mail' | 'docs' | 'calendar'
const SERVICE = { mail: 'gmail', docs: 'drive', calendar: 'calendar' } as const

/** Biuro: bożek za biurkiem, a na wielkim ekranie poczta, pliki i kalendarz. */
function Room({ state }: { state: AppState }) {
  const { canvas, scene, size } = useScene((element) => new OfficeScene(element))
  const [draft, setDraft] = useState('')
  const [tab, setTab] = useState<Tab>('mail')
  const { bozek, office } = state
  const { screen, stand } = officeLayout(size.width, size.height)
  const busy = bozek.status !== 'idle'

  useEffect(() => {
    scene.current?.set({
      working: bozek.status === 'working',
      asking: bozek.asks.length > 0,
      talking: bozek.status === 'working' && bozek.messages.at(-1)?.from === 'agent',
      letters: office.mails?.filter((mail) => !mail.replied).length ?? 3,
      lit: true,
      music: state.music
    })
  }, [scene, bozek, office.mails, state.music])

  // Sekrety: klikanie w przedmioty i kod z klawiatury
  const [found, setFound] = useState(readSecrets)
  const [says, setSays] = useState<(Poke & { key: number }) | null>(null)
  useEffect(() => {
    if (scene.current) scene.current.found = new Set(found)
    localStorage.setItem(SECRETS, JSON.stringify(found))
  }, [scene, found])
  const tell = (poke: Poke | null | undefined) => {
    if (!poke) return
    const last = !found.includes(poke.egg) && found.length === EGGS.length - 1
    if (last) scene.current!.win()
    setFound((all) => (all.includes(poke.egg) ? all : [...all, poke.egg]))
    setSays({ ...poke, key: Date.now(), ...(last && { text: `Masz wszystkie ${EGGS.length} sekretów! Od dziś noszę koronę.` }) })
  }
  const latest = useRef(tell)
  useEffect(() => void (latest.current = tell))
  useEffect(() => {
    if (!says) return
    const timer = setTimeout(() => setSays(null), 3600)
    return () => clearTimeout(timer)
  }, [says])
  useEffect(() => {
    let at = 0
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest('input, textarea')
      at = typing ? 0 : event.key === KONAMI[at] ? at + 1 : event.key === KONAMI[0] ? 1 : 0
      if (at < KONAMI.length) return
      at = 0
      latest.current(scene.current?.poke('konami'))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [scene])

  // Bożek ląduje dopiero wtedy, gdy doskoczy z pulpitu.
  useEffect(() => {
    const land = () => scene.current?.land()
    const off = window.garden.onLanded(land)
    const late = setTimeout(land, 4000)
    return () => {
      off()
      clearTimeout(late)
    }
  }, [scene])
  useEffect(() => {
    const box = canvas.current!.getBoundingClientRect()
    // Pierwszy rozmiar jest zgadnięty, prawdziwy przychodzi zaraz po otwarciu okna.
    if (Math.abs(box.width - size.width) > 1) return
    void window.garden.officeReady(box.left + stand.x, box.top + stand.y, STAND_SCALE)
  }, [canvas, size.width, stand.x, stand.y])

  // Po połączeniu Google w przeglądarce użytkownik wraca do okna.
  const service = SERVICE[tab]
  const linked = office.google?.[service] === 'connected'
  useEffect(() => {
    if (linked) return
    const check = () => void window.garden.checkGoogle()
    window.addEventListener('focus', check)
    return () => window.removeEventListener('focus', check)
  }, [linked])

  // Gdy bożek pokazuje pliki, ekran sam się przełącza.
  const shown = useRef(office)
  useEffect(() => {
    const before = shown.current
    shown.current = office
    if (office.docs && !same(office.docs, before.docs)) setTab('docs')
    else if (office.meetings && !same(office.meetings, before.meetings)) setTab('calendar')
    else if (office.mails && !before.mails) setTab('mail')
  }, [office])

  return (
    <main className="space galaxy office">
      <div className="galaxy-sky heaven-sky">
        <canvas
          ref={canvas}
          className="scene"
          aria-hidden="true"
          onPointerMove={({ nativeEvent: { offsetX, offsetY }, currentTarget }) => (currentTarget.style.cursor = scene.current?.over(offsetX, offsetY) ? 'pointer' : '')}
          onPointerLeave={() => scene.current?.over(-1, -1)}
          onClick={({ nativeEvent: { offsetX, offsetY } }) => tell(scene.current?.click(offsetX, offsetY))}
        />
        {says && (
          <p key={says.key} className="pb god-says office-says" role="status" style={{ left: grid(Math.max(8, Math.min(says.x - 112, size.width - 236))), ...(says.y > 260 ? { bottom: grid(size.height - says.y + 8) } : { top: grid(says.y + 116) }) }}>
            {says.text}
          </p>
        )}
        <header className="topbar">
          <h1 className="pb plaque">Biuro Bożka</h1>
          {found.length > 0 && (
            <span className="pb secrets" title="Złote gruszki pod ekranem to znalezione sekrety. Klikaj w przedmioty">
              Sekrety: {found.length} z {EGGS.length}
            </span>
          )}
          <button className="pb light icon-button" aria-label="Otwórz ogród" title="Otwórz ogród" onClick={() => void window.garden.openApp(null)}>
            <Icon name="back" />
          </button>
        </header>
        <section className="big-screen" style={screen} aria-label="Wielki ekran" data-busy={busy}>
          <div className="screen-tabs">
            <button className="pb" aria-pressed={tab === 'mail'} onClick={() => setTab('mail')}>
              Poczta{office.mails?.length ? ` (${office.mails.length})` : ''}
            </button>
            <button className="pb" aria-pressed={tab === 'docs'} onClick={() => setTab('docs')}>
              Arkusze i dokumenty
            </button>
            <button className="pb" aria-pressed={tab === 'calendar'} onClick={() => setTab('calendar')}>
              Kalendarz
            </button>
            {linked && tab === 'mail' && (
              <button className="pb screen-do" disabled={busy} onClick={() => void window.garden.checkMail()}>
                {busy ? 'Bożek pracuje…' : office.mails ? 'Odśwież' : 'Sprawdź pocztę'}
              </button>
            )}
          </div>
          {!linked ? (
            <Connect name={GOOGLE_NAMES[service]} checking={office.checking || (!office.google && busy)} failed={!office.google} />
          ) : tab === 'mail' ? (
            <Mails mails={office.mails} busy={busy} />
          ) : tab === 'docs' ? (
            <Docs docs={office.docs} busy={busy} />
          ) : (
            <Calendar meetings={office.meetings} busy={busy} />
          )}
        </section>
      </div>
      <SidePanel state={state} className="heaven-panel" label="Rozmowa z bożkiem">
        {state.talk ? (
          <TalkAway who={OFFICE_ID} />
        ) : (
          <Conversation who={BOZEK} agent={bozek} theme={0} draft={draft} setDraft={setDraft} placeholder="Co sprawdzić?" tools={<DetachButton who={OFFICE_ID} draft={draft} onDone={() => setDraft('')} />} />
        )}
      </SidePanel>
    </main>
  )
}

function Connect({ name, checking, failed }: { name: string; checking: boolean; failed: boolean }) {
  if (checking) return <p className="screen-empty">Sprawdzam połączenie z Google…</p>
  return (
    <div className="screen-empty">
      <h2>{failed ? 'Nie udało się sprawdzić połączenia' : `${name} nie jest jeszcze połączony`}</h2>
      <ol>
        <li>Kliknij „Połącz Google”. Otworzy się strona Claude w przeglądarce.</li>
        <li>Zaloguj się tam na to samo konto Claude, z którego korzysta aplikacja.</li>
        <li>Znajdź Gmail, kliknij Connect i zaloguj się w Google. To samo zrób z Google Drive i Google Calendar.</li>
        <li>Wróć do tego okna. Bożek sam zauważy połączenie.</li>
      </ol>
      <p>Aplikacja nie widzi Twojego hasła. Bożek czyta sam, ale każde wysłanie i każdą zmianę musisz zatwierdzić.</p>
      <div className="mail-actions">
        <button className="pb allow" onClick={() => void window.garden.connect('google')}>
          Połącz Google
        </button>
        <button className="pb light" onClick={() => void window.garden.checkGoogle()}>
          Sprawdź ponownie
        </button>
      </div>
    </div>
  )
}

function Mails({ mails, busy }: { mails: Mail[] | null; busy: boolean }) {
  if (!mails) return <p className="screen-empty">{busy ? 'Bożek zagląda do skrzynki…' : 'Kliknij „Sprawdź pocztę”, a bożek streści nowe maile.'}</p>
  if (!mails.length) return <p className="screen-empty">Skrzynka przejrzana. Nic nie czeka.</p>
  return (
    <ul className="mails">
      {mails.map((mail) => (
        <Letter key={mail.id} mail={mail} busy={busy} />
      ))}
    </ul>
  )
}

function Letter({ mail, busy }: { mail: Mail; busy: boolean }) {
  const [answering, setAnswering] = useState(false)
  const [hint, setHint] = useState('')
  const send = (event: FormEvent) => {
    event.preventDefault()
    if (!hint.trim()) return
    void window.garden.replyMail(mail.id, hint)
    setHint('')
    setAnswering(false)
  }
  return (
    <li className="pb mail" data-important={mail.important && !mail.replied}>
      <header>
        <h3>{mail.subject || '(bez tematu)'}</h3>
        <small>{mail.when}</small>
      </header>
      <p className="mail-from bits">
        <span>{mail.from}</span>
        {(mail.replied || mail.important) && <strong>{mail.replied ? 'Odpisano' : 'Ważne'}</strong>}
      </p>
      <p>{mail.summary}</p>
      {answering ? (
        <form className="mail-reply" onSubmit={send}>
          <textarea
            className="pb"
            autoFocus
            rows={2}
            maxLength={4000}
            value={hint}
            aria-label={`Co odpisać: ${mail.subject}`}
            placeholder="Napisz w skrócie, co odpisać. Gotowy tekst zobaczysz przed wysłaniem."
            onChange={(event) => setHint(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) send(event)
              if (event.key === 'Escape') setAnswering(false)
            }}
          />
          <div className="mail-actions">
            <button className="pb allow" type="submit" disabled={!hint.trim()}>
              Przygotuj odpowiedź
            </button>
            <button className="pb light" type="button" onClick={() => setAnswering(false)}>
              Anuluj
            </button>
          </div>
        </form>
      ) : (
        <div className="mail-actions">
          <button className="pb allow" onClick={() => setAnswering(true)}>
            Odpowiedz
          </button>
          <button className="pb light" disabled={busy} title="Bożek przeczyta cały wątek i opowie w czacie" onClick={() => void window.garden.readMail(mail.id)}>
            Opowiedz więcej
          </button>
          <button className="pb light" title="Znika z tego ekranu. W Gmailu nic się nie zmieni" onClick={() => void window.garden.ignoreMail(mail.id)}>
            Ignoruj
          </button>
        </div>
      )}
    </li>
  )
}

function Docs({ docs, busy }: { docs: Doc[] | null; busy: boolean }) {
  const [what, setWhat] = useState('')
  const find = (event: FormEvent) => {
    event.preventDefault()
    void window.garden.findDocs(what)
  }
  return (
    <>
      <form className="doc-search" onSubmit={find}>
        <input className="pb" aria-label="Szukaj na Dysku" placeholder="Czego szukasz? Puste pole: ostatnie pliki" maxLength={500} value={what} onChange={(event) => setWhat(event.target.value)} />
        <button className="pb allow" type="submit" disabled={busy}>
          {busy ? 'Szukam…' : 'Pokaż'}
        </button>
      </form>
      {!docs ? (
        <p className="screen-empty">Bożek może pokazać pliki z Twojego Dysku. O treść zapytaj go w czacie.</p>
      ) : !docs.length ? (
        <p className="screen-empty">Nic nie znalazłem.</p>
      ) : (
        <ul className="mails">
          {docs.map((doc, index) => (
            <li key={index} className="pb mail">
              <header>
                <h3>{doc.name}</h3>
                <small>{doc.kind}</small>
              </header>
              <p>{doc.about}</p>
              {doc.link && (
                <div className="mail-actions">
                  <button className="pb light" onClick={() => void window.garden.openDoc(doc.link!)}>
                    Otwórz w przeglądarce
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

/** Stan przychodzi za każdym razem jako nowy obiekt, więc porównujemy treść. */
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

const SPAN: Record<number, string> = { 1: 'Dziś', 7: '7 dni', 30: '30 dni' }

function dayName(day: string): string {
  const date = new Date(`${day}T12:00:00`)
  if (Number.isNaN(date.getTime())) return day
  const today = new Date()
  today.setHours(12, 0, 0, 0)
  const away = Math.round((date.getTime() - today.getTime()) / 86_400_000)
  const name = date.toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' })
  return away === 0 ? `Dziś, ${name}` : away === 1 ? `Jutro, ${name}` : name
}

function Calendar({ meetings, busy }: { meetings: Meeting[] | null; busy: boolean }) {
  const [wish, setWish] = useState('')
  const add = (event: FormEvent) => {
    event.preventDefault()
    if (busy || !wish.trim()) return
    void window.garden.addMeeting(wish)
    setWish('')
  }
  const days = [...new Set(meetings?.map((meeting) => meeting.day))]
  return (
    <>
      <div className="doc-search calendar-bar">
        <form className="doc-search" onSubmit={add}>
          <input className="pb" aria-label="Dodaj do kalendarza" placeholder="Np. dentysta w piątek o 15" maxLength={2000} value={wish} onChange={(event) => setWish(event.target.value)} />
          <button className="pb allow" type="submit" disabled={busy || !wish.trim()}>
            Dodaj
          </button>
        </form>
        <div className="doc-search" role="group" aria-label="Pokaż kalendarz">
          {CALENDAR_DAYS.map((count) => (
            <button key={count} className="pb light" disabled={busy} title={`Pokaż wydarzenia: ${SPAN[count].toLowerCase()}`} onClick={() => void window.garden.checkCalendar(count)}>
              {SPAN[count]}
            </button>
          ))}
        </div>
      </div>
      {!meetings ? (
        <p className="screen-empty">{busy ? 'Bożek pracuje…' : 'Wybierz „Dziś”, „7 dni” albo „30 dni”, a bożek pokaże Twoje plany.'}</p>
      ) : !meetings.length ? (
        <p className="screen-empty">Nic nie zaplanowano.</p>
      ) : (
        <div className="mails" tabIndex={0} aria-label="Wydarzenia">
          {days.map((day) => (
            <section key={day} className="day">
              <h3>{dayName(day)}</h3>
              <ul>
                {meetings.filter((meeting) => meeting.day === day).map((meeting) => (
                  <Event key={meeting.id} meeting={meeting} busy={busy} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  )
}

function Event({ meeting, busy }: { meeting: Meeting; busy: boolean }) {
  const [changing, setChanging] = useState(false)
  const [hint, setHint] = useState('')
  const send = (event: FormEvent) => {
    event.preventDefault()
    if (busy || !hint.trim()) return
    void window.garden.changeMeeting(meeting.id, 'zmien', hint)
    setHint('')
    setChanging(false)
  }
  const { link, meet } = meeting
  return (
    <li className="pb mail" data-important={meeting.invite}>
      <header>
        <h3>{meeting.title || '(bez tytułu)'}</h3>
        <small>{meeting.time}</small>
      </header>
      {(meeting.place || meeting.invite) && <p className="mail-from">{[meeting.place, meeting.invite && 'zaproszenie czeka na odpowiedź'].filter(Boolean).join(', ')}</p>}
      {meeting.about && <p>{meeting.about}</p>}
      {changing ? (
        <form className="doc-search" onSubmit={send}>
          <input
            className="pb"
            autoFocus
            maxLength={2000}
            value={hint}
            aria-label={`Co zmienić: ${meeting.title}`}
            placeholder="Np. przesuń na 16"
            onChange={(event) => setHint(event.target.value)}
            onKeyDown={(event) => event.key === 'Escape' && setChanging(false)}
          />
          <button className="pb allow" type="submit" disabled={busy || !hint.trim()}>
            Zmień
          </button>
          <button className="pb light" type="button" onClick={() => setChanging(false)}>
            Anuluj
          </button>
        </form>
      ) : (
        <div className="mail-actions">
          {meeting.invite && (
            <>
              <button className="pb allow" disabled={busy} onClick={() => void window.garden.changeMeeting(meeting.id, 'przyjmij')}>
                Przyjmij
              </button>
              <button className="pb light" disabled={busy} onClick={() => void window.garden.changeMeeting(meeting.id, 'odrzuc')}>
                Odrzuć
              </button>
            </>
          )}
          {meet && (
            <button className="pb allow" onClick={() => void window.garden.openDoc(meet)}>
              Dołącz
            </button>
          )}
          <button className="pb light" disabled={busy} onClick={() => setChanging(true)}>
            Zmień
          </button>
          <button className="pb light" disabled={busy} title="Bożek najpierw poprosi o zgodę" onClick={() => void window.garden.changeMeeting(meeting.id, 'usun')}>
            Usuń
          </button>
          {link && (
            <button className="pb light" onClick={() => void window.garden.openDoc(link)}>
              Otwórz
            </button>
          )}
        </div>
      )}
    </li>
  )
}
