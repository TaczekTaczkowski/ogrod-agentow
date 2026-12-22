import { useEffect, useState } from 'react'
import { GOOGLE_IDS, type AccountId, type Accounts, type GoogleId, type Office } from '../../shared/types'

const CARDS: Array<{ id: AccountId; name: string; about: string }> = [
  { id: 'claude', name: 'Claude', about: 'Z tego konta pracują gruszki.' },
  { id: 'github', name: 'GitHub', about: 'Gruszki będą mogły wysyłać kod, za każdym razem za Twoją zgodą.' },
  { id: 'google', name: 'Google', about: 'Bożek przeczyta pocztę, pliki i kalendarz. Wyśle lub zmieni coś tylko za Twoją zgodą.' }
]
export const GOOGLE_NAMES: Record<GoogleId, string> = { gmail: 'Gmail', drive: 'Dysk Google', calendar: 'Kalendarz Google' }

/** Konta: stan połączenia i przycisk, który otwiera oficjalne logowanie. */
export function AccountsList({ office }: { office: Office }) {
  const [state, setState] = useState<Accounts | null>(null)
  const [opened, setOpened] = useState<AccountId | null>(null)

  // Po zalogowaniu użytkownik wraca do okna, więc wtedy sprawdzamy jeszcze raz.
  useEffect(() => {
    let current = true
    const check = () => {
      void window.garden.accounts().then((next) => current && setState(next))
      void window.garden.checkGoogle()
    }
    check()
    window.addEventListener('focus', check)
    return () => {
      current = false
      window.removeEventListener('focus', check)
    }
  }, [])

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
                  void window.garden.connect(id)
                }}
              >
                {account?.connected ? 'Zmień' : 'Połącz'}
              </button>
            )}
          </div>
        )
      })}
      {opened && (
        <p className="hint">
          {opened === 'google' ? 'W przeglądarce znajdź na liście Gmail i Google Drive, przy każdym kliknij Connect, a potem wróć tutaj.' : 'Dokończ logowanie w nowym oknie i w przeglądarce, a potem wróć tutaj.'}
        </p>
      )}
    </>
  )
}
