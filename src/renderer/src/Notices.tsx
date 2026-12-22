import { useEffect, useRef, useState } from 'react'
import { TREE_ID, type Notice } from '../../shared/types'
import { Icon, Portrait } from './Icon'

const time = (at: number) => new Date(at).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })

function Card({ notice, onOpen }: { notice: Notice; onOpen: (notice: Notice) => void }) {
  return (
    <button className="pb notice-card" data-solid data-kind={notice.kind} onClick={() => onOpen(notice)}>
      <Portrait id={notice.who} theme={notice.theme} size="big" />
      <span>
        <strong>{notice.title}</strong>
        <span className="notice-text">{notice.text}</span>
      </span>
      <small>{time(notice.at)}</small>
    </button>
  )
}

/** Dzwonek z listą ostatnich powiadomień. */
export function Bell({ notices, seen, onSeen, onOpen }: { notices: Notice[]; seen: number; onSeen: () => void; onOpen: (notice: Notice) => void }) {
  const [open, setOpen] = useState(false)
  const fresh = notices.filter((notice) => notice.id > seen).length
  return (
    <div className="accounts">
      <button
        className="pb light icon-button"
        aria-label={fresh ? `Powiadomienia, nowe: ${fresh}` : 'Powiadomienia'}
        title="Powiadomienia"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open)
          onSeen()
        }}
      >
        <Icon name="bell" />
        {fresh > 0 && <span className="badge">{Math.min(fresh, 9)}</span>}
      </button>
      {open && (
        <section className="pb accounts-panel notice-list" aria-label="Powiadomienia" onKeyDown={(event) => event.key === 'Escape' && setOpen(false)}>
          {notices.length ? (
            [...notices].reverse().map((notice) => (
              <Card
                key={notice.id}
                notice={notice}
                onOpen={(chosen) => {
                  setOpen(false)
                  onOpen(chosen)
                }}
              />
            ))
          ) : (
            <p className="hint">Tu zobaczysz, kto skończył pracę albo o coś pyta.</p>
          )}
        </section>
      )}
    </div>
  )
}

/** Nowe powiadomienia na wierzchu ekranu. Pytania zostają dłużej, a otwarcie dzwonka chowa wszystkie. */
export function Toasts({ notices, seen, hide, onOpen, onCount }: { notices: Notice[]; seen: number; onCount?: (count: number) => void; hide: (notice: Notice) => boolean; onOpen: (notice: Notice) => void }) {
  const [shown, setShown] = useState<Notice[]>([])
  const last = useRef(notices.at(-1)?.id ?? 0)
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>())
  const drop = (id: number) => setShown((all) => all.filter((notice) => notice.id !== id))

  useEffect(() => {
    const fresh = notices.filter((notice) => notice.id > last.current)
    if (!fresh.length) return
    last.current = fresh.at(-1)!.id
    const visible = fresh.filter((notice) => !hide(notice))
    if (!visible.length) return
    setShown((all) => [...all, ...visible].slice(-3))
    for (const { id, kind } of visible) timers.current.add(setTimeout(() => drop(id), kind === 'done' ? 8000 : 20_000))
  }, [notices, hide])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const visible = shown.filter((notice) => notice.id > seen && !hide(notice))
  useEffect(() => onCount?.(visible.length), [onCount, visible.length])

  return (
    <div className="toasts" role="status">
      {visible.map((notice) => (
        <Card
          key={notice.id}
          notice={notice}
          onOpen={(chosen) => {
            drop(chosen.id)
            onOpen(chosen)
          }}
        />
      ))}
    </div>
  )
}

/** Klucz obrazka dla powiadomień Windows. */
export const iconKey = (who: Notice['who'], theme: number) => (who === TREE_ID ? `${who}-${theme}` : who)
