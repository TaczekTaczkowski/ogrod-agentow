import { useEffect, useRef, useState } from 'react'
import { TREE_ID, type Notice } from '../../shared/types'
import { Portrait } from './Icon'
import { locale, t } from '../../shared/i18n'

const time = (at: number) => new Date(at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })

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

/** Lista ostatnich powiadomień, otwierana z menu. */
export function NoticeList({ notices, onOpen }: { notices: Notice[]; onOpen: (notice: Notice) => void }) {
  return notices.length ? [...notices].reverse().map((notice) => <Card key={notice.id} notice={notice} onOpen={onOpen} />) : <p className="hint">{t`Tu zobaczysz, kto skończył pracę albo o coś pyta.`}</p>
}

/** Nowe powiadomienia na wierzchu ekranu. Pytania zostają dłużej, a otwarcie listy w menu chowa wszystkie. */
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
