import { useEffect, useState } from 'react'
import { GOOGLE_IDS, ROBLOX_REDIRECT, type AccountId, type Accounts, type GoogleId, type Office } from '../../shared/types'

const CARDS: Array<{ id: AccountId; name: string; about: string }> = [
  { id: 'claude', name: 'Claude', about: 'Z tego konta pracują gruszki.' },
  { id: 'github', name: 'GitHub', about: 'Gruszki będą mogły wysyłać kod, za każdym razem za Twoją zgodą.' },
  { id: 'vercel', name: 'Vercel', about: 'Opublikujesz stronę z panelu Commity, zawsze za Twoją zgodą.' },
  { id: 'roblox', name: 'Roblox', about: 'Aplikacja pozna tylko nazwę konta. Budować w Studiu można też bez tego.' },
  { id: 'google', name: 'Google', about: 'Bożek przeczyta pocztę, pliki i kalendarz. Wyśle lub zmieni coś tylko za Twoją zgodą.' }
]
export const GOOGLE_NAMES: Record<GoogleId, string> = { gmail: 'Gmail', drive: 'Dysk Google', calendar: 'Kalendarz Google' }

/** Konta: stan połączenia i przycisk, który otwiera oficjalne logowanie. */
export function AccountsList({ office }: { office: Office }) {
  const [state, setState] = useState<Accounts | null>(null)
  const [opened, setOpened] = useState<AccountId | null>(null)

  // Po zalogowaniu użytkownik wraca do okna, więc wtedy sprawdzamy jeszcze raz.
  useEffect(() => {
    check()
    window.addEventListener('focus', check)
    return () => window.removeEventListener('focus', check)
  }, [])

  function check() {
    void window.garden.accounts().then(setState)
    void window.garden.checkGoogle()
  }

  const linked = GOOGLE_IDS.filter((id) => office.google?.[id] === 'connected').map((id) => GOOGLE_NAMES[id])
  const google = office.google && { connected: linked.length > 0, name: linked.join(', '), detail: '' }
  return (
    <>
      {CARDS.map(({ id, name, about }) => {
        const account = id === 'google' ? google : state?.[id]
        const unknown = id === 'google' && !office.checking ? 'Nie udało się sprawdzić' : 'Sprawdzam...'
        return (
          <div key={id} className="account">
            <div>
              <h3>
                <i className="dot" data-status={account?.connected ? 'working' : 'idle'} aria-hidden="true" /> {name}
              </h3>
              <p>{!account ? unknown : account.connected ? [account.name, account.detail].filter(Boolean).join(' · ') : 'Nie połączono'}</p>
              <small>{about}</small>
            </div>
            {(account || id === 'google') && (
              <button
                className={account?.connected ? 'pb light' : 'pb dark'}
                aria-label={`${account?.connected ? 'Zmień konto' : 'Połącz'} ${name}`}
                onClick={() => {
                  setOpened(id)
                  if (id === 'roblox') return
                  void window.garden.connect(id)
                }}
              >
                {account?.connected ? 'Zmień' : 'Połącz'}
              </button>
            )}
          </div>
        )
      })}
      {opened === 'roblox' && <RobloxLogin connected={!!state?.roblox.connected} onDone={check} onClose={() => setOpened(null)} />}
      {opened && opened !== 'roblox' && (
        <p className="hint">
          {opened === 'google' ? 'W przeglądarce znajdź na liście Gmail i Google Drive, przy każdym kliknij Connect, a potem wróć tutaj.' : opened === 'vercel' ? 'Za pierwszym razem nowe okno pobierze program Vercela (ok. 140 MB). Dokończ logowanie w przeglądarce, a potem wróć tutaj.' : 'Dokończ logowanie w nowym oknie i w przeglądarce, a potem wróć tutaj.'}
        </p>
      )}
    </>
  )
}

/** Logowanie Roblox wymaga własnego numeru aplikacji. Zakłada się go raz, na stronie Roblox. */
function RobloxLogin({ connected, onDone, onClose }: { connected: boolean; onDone: () => void; onClose: () => void }) {
  const [clientId, setClientId] = useState('')
  const [waiting, setWaiting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => void window.garden.robloxClient().then(setClientId), [])

  async function login() {
    setWaiting(true)
    setError('')
    const result = await window.garden.robloxLogin(clientId)
    setWaiting(false)
    if (!result.ok) return setError(result.error)
    onDone()
    onClose()
  }

  return (
    <form
      className="pb roblox-login"
      onSubmit={(event) => {
        event.preventDefault()
        void login()
      }}
    >
      <ol>
        <li>
          <button type="button" className="link" onClick={() => void window.garden.robloxPage()}>
            Otwórz stronę Roblox
          </button>{' '}
          i kliknij Create App. Roblox może poprosić o potwierdzenie tożsamości.
        </li>
        <li>Zaznacz uprawnienia openid i profile.</li>
        <li>
          Jako Redirect URL wpisz: <code>{ROBLOX_REDIRECT}</code>
        </li>
        <li>Skopiuj Client ID i wklej tutaj. Sekretu nie wklejaj.</li>
      </ol>
      <input className="pb" aria-label="Client ID" placeholder="Client ID" inputMode="numeric" maxLength={25} value={clientId} onChange={(event) => setClientId(event.target.value)} />
      <div className="naming-actions">
        <button className="pb dark" type="submit" disabled={!clientId.trim() || waiting}>
          {waiting ? 'Czekam na przeglądarkę...' : 'Zaloguj'}
        </button>
        {connected && (
          <button className="pb light" type="button" onClick={() => void window.garden.robloxLogout().then(onDone).then(onClose)}>
            Rozłącz
          </button>
        )}
        <button className="pb light" type="button" onClick={onClose}>
          Zamknij
        </button>
      </div>
      {error && (
        <p role="alert" className="pb notice bad">
          {error}
        </p>
      )}
    </form>
  )
}
