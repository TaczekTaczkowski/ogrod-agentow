import { useEffect, useState } from 'react'
import type { AccountId, Accounts as State } from '../../shared/types'
import { Icon } from './Icon'

const CARDS: Array<{ id: AccountId; name: string; about: string }> = [
  { id: 'claude', name: 'Claude', about: 'Z tego konta pracują gruszki.' },
  { id: 'github', name: 'GitHub', about: 'Gruszki będą mogły wysyłać kod, za każdym razem za Twoją zgodą.' }
]

/** Konta: stan połączenia i przycisk, który otwiera oficjalne logowanie. */
export function Accounts() {
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<State | null>(null)
  const [opened, setOpened] = useState(false)

  // Po zalogowaniu użytkownik wraca do okna, więc wtedy sprawdzamy jeszcze raz.
  useEffect(() => {
    if (!open) return
    let current = true
    const check = () => void window.garden.accounts().then((next) => current && setState(next))
    check()
    window.addEventListener('focus', check)
    return () => {
      current = false
      window.removeEventListener('focus', check)
    }
  }, [open])

  return (
    <div className="accounts">
      <button className="pb light icon-button" aria-label="Konta" title="Konta: Claude i GitHub" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="person" />
      </button>
      {open && (
        <section className="pb accounts-panel" aria-label="Konta" onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}>
          {CARDS.map(({ id, name, about }) => {
            const account = state?.[id]
            return (
              <div key={id} className="account">
                <div>
                  <h3>
                    <i className="dot" data-status={account?.connected ? 'working' : 'idle'} aria-hidden="true" /> {name}
                  </h3>
                  <p>{!account ? 'Sprawdzam...' : account.connected ? [account.name, account.detail].filter(Boolean).join(' · ') : 'Nie połączono'}</p>
                  <small>{about}</small>
                </div>
                {account && (
                  <button
                    className={account.connected ? 'pb light' : 'pb dark'}
                    aria-label={`${account.connected ? 'Zmień konto' : 'Połącz'} ${name}`}
                    onClick={() => {
                      setOpened(true)
                      void window.garden.connect(id)
                    }}
                  >
                    {account.connected ? 'Zmień' : 'Połącz'}
                  </button>
                )}
              </div>
            )
          })}
          {opened && <p className="hint">Dokończ logowanie w nowym oknie i w przeglądarce, a potem wróć tutaj.</p>}
        </section>
      )}
    </div>
  )
}
