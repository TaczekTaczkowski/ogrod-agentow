import type { Query, SDKUserMessage } from '@anthropic-ai/claude-agent-sdk'
import type { Limits, LimitWindow } from '../shared/types'
import type { QueryFn } from './agent'

interface RawWindow {
  utilization: number | null
  resets_at: string | null
}

const toWindow = (raw: RawWindow | null | undefined): LimitWindow | null =>
  raw && raw.utilization !== null ? { percent: raw.utilization, resetsAt: raw.resets_at } : null

/** Limity planu z otwartej sesji. Funkcja SDK jest oznaczona jako próbna, więc jej brak to nie awaria. */
export async function readLimits(query: Query): Promise<Limits | null> {
  const usage = await query.usage_EXPERIMENTAL_MAY_CHANGE_DO_NOT_RELY_ON_THIS_API_YET({ skipBehaviors: true })
  if (!usage.rate_limits) return null
  const fiveHour = toWindow(usage.rate_limits.five_hour)
  const week = toWindow(usage.rate_limits.seven_day)
  return fiveHour || week ? { fiveHour, week, checkedAt: Date.now() } : null
}

/** Pyta o limity bez wysyłania wiadomości do Claude, więc samo sprawdzenie ich nie zużywa. */
export async function fetchLimits(query: QueryFn, env: NodeJS.ProcessEnv, cwd: string): Promise<Limits | null> {
  const abort = new AbortController()
  const timeout = setTimeout(() => abort.abort(), 45_000)
  async function* silence(): AsyncGenerator<SDKUserMessage> {
    await new Promise<void>((resolve) => abort.signal.addEventListener('abort', () => resolve()))
  }
  try {
    const session = query({
      prompt: silence(),
      options: { cwd, env, abortController: abort, tools: [], settingSources: [], strictMcpConfig: true, persistSession: false }
    })
    // Chwilowy brak internetu daje puste dane, więc próbujemy kilka razy.
    for (let attempt = 0; attempt < 4 && !abort.signal.aborted; attempt++) {
      if (attempt) await new Promise((resolve) => setTimeout(resolve, 5000))
      const limits = await readLimits(session)
      if (limits) return limits
    }
    return null
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
    abort.abort()
  }
}
