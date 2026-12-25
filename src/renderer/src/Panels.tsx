import { useState } from 'react'
import { AGENT_NAMES, GOD_ID, GOD_NAME, HELPER, OFFICE_ID, OFFICE_NAME, SPENDERS, type AppState, type LimitWindow, type Spender } from '../../shared/types'
import { locale, t } from '../../shared/i18n'

const usd = (value: number) => value.toLocaleString(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const nameOf = (id: Spender) => (id === GOD_ID ? GOD_NAME : id === OFFICE_ID ? OFFICE_NAME : id === HELPER ? t`Rozdzielanie zadań` : AGENT_NAMES[id])

/** Kto ile zużył w ostatnim tygodniu, od największego zużycia. */
function Spent({ spent }: { spent: AppState['spent'] }) {
  const rows = SPENDERS.flatMap((id) => (spent[id] ? [{ id, value: spent[id] }] : [])).sort((a, b) => b.value - a.value)
  const sum = rows.reduce((all, row) => all + row.value, 0)
  return (
    <>
      <span className="limits-title">{t`Zużycie (szacunek), 7 dni:`} {usd(sum)} $</span>
      {!rows.length && <span>{t`Pojawi się po pierwszym zadaniu.`}</span>}
      {rows.map(({ id, value }) => {
        const share = (value / sum) * 100
        return (
          <span key={id} className="limit spent">
            <span>{nameOf(id)}</span>
            <span className="limit-track">
              <i style={{ transform: `scaleX(${share / 100})` }} />
            </span>
            <span className="limit-value">{share < 1 ? '<1' : Math.round(share)}%</span>
          </span>
        )
      })}
    </>
  )
}

function resetText(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  const time = date.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })
  const today = date.toDateString() === new Date().toDateString()
  return today ? t`odnowa ${time}` : t`odnowa ${date.toLocaleDateString(locale(), { weekday: 'short' })} ${time}`
}

function Bar({ label, short, window: limit, open }: { label: string; short: string; window: LimitWindow; open: boolean }) {
  const used = Math.min(100, Math.max(0, Math.round(limit.percent)))
  return (
    <span className="limit">
      <span>{open ? label : short}</span>
      <span className="limit-track" role="progressbar" aria-label={label} aria-valuenow={used} aria-valuemin={0} aria-valuemax={100}>
        <i data-level={used >= 90 ? 'high' : used >= 70 ? 'mid' : 'low'} style={{ transform: `scaleX(${used / 100})` }} />
      </span>
      <span className="limit-value">{used}%</span>
      {open && <small>{resetText(limit.resetsAt)}</small>}
    </span>
  )
}

/** Zużycie limitów planu: jeden cienki pasek, po kliknięciu szczegóły i świeże dane. */
export function LimitsPanel({ state }: { state: AppState }) {
  const [open, setOpen] = useState(false)
  const { limits, limitsStatus, spent } = state
  // Zwinięty pokazuje tylko ten limit, który skończy się pierwszy.
  const busiest = [limits?.fiveHour, limits?.week].filter((limit) => !!limit).sort((a, b) => b.percent - a.percent)[0]
  return (
    <button
      className="pb limits"
      aria-expanded={open}
      title={open ? t`Zwiń` : t`Zużyty limit planu. Kliknij po szczegóły`}
      onClick={() => {
        setOpen(!open)
        if (!open) void window.garden.refreshLimits()
      }}
    >
      {open && <span className="limits-title">{t`Zużyty limit planu`}</span>}
      {!open && busiest && <Bar label={t`Zużyty limit planu`} short="Limit" window={busiest} open={false} />}
      {open && limits?.fiveHour && <Bar label={t`5 godzin`} short="5h" window={limits.fiveHour} open={open} />}
      {open && limits?.week && <Bar label={t`Tydzień`} short="7d" window={limits.week} open={open} />}
      {!limits && <span>{limitsStatus === 'loading' ? t`Limit…` : t`Limit: brak danych`}</span>}
      {open && <Spent spent={spent} />}
    </button>
  )
}
