import { useState } from 'react'
import type { AppState, LimitWindow } from '../../shared/types'

const usd = (value: number) => value.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

function resetText(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  const time = date.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })
  const today = date.toDateString() === new Date().toDateString()
  return today ? `odnowa ${time}` : `odnowa ${date.toLocaleDateString('pl-PL', { weekday: 'short' })} ${time}`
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
  const { limits, limitsStatus, costUsd } = state
  // Zwinięty pokazuje tylko ten limit, który skończy się pierwszy.
  const busiest = [limits?.fiveHour, limits?.week].filter((limit) => !!limit).sort((a, b) => b.percent - a.percent)[0]
  return (
    <button
      className="pb limits"
      aria-expanded={open}
      title={open ? 'Zwiń' : 'Zużyty limit planu. Kliknij po szczegóły'}
      onClick={() => {
        setOpen(!open)
        if (!open) void window.garden.refreshLimits()
      }}
    >
      {open && <span className="limits-title">Zużyty limit planu</span>}
      {!open && busiest && <Bar label="Zużyty limit planu" short="Limit" window={busiest} open={false} />}
      {open && limits?.fiveHour && <Bar label="5 godzin" short="5h" window={limits.fiveHour} open={open} />}
      {open && limits?.week && <Bar label="Tydzień" short="7d" window={limits.week} open={open} />}
      {!limits && <span>{limitsStatus === 'loading' ? 'Limit…' : 'Limit: brak danych'}</span>}
      {open && <span className="usage">Zużycie (szacunek): {usd(costUsd)} $</span>}
    </button>
  )
}
