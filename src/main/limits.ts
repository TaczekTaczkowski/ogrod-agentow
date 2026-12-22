import type { AccountInfo, Query, SDKUserMessage } from '@anthropic-ai/claude-agent-sdk'
import type { AccountProblem, Limits, LimitWindow } from '../shared/types'
import type { QueryFn } from './agent'

interface RawWindow {
  utilization: number | null
  resets_at: string | null
}

const toWindow = (raw: RawWindow | null | undefined): LimitWindow | null =>
  raw && raw.utilization !== null ? { percent: raw.utilization, resetsAt: raw.resets_at } : null

/** Pracujemy tylko na logowaniu z planu Claude. */
export function accountProblem(info: AccountInfo): AccountProblem | null {
  const otherKey = info.apiKeySource && !['none', 'oauth'].includes(info.apiKeySource)
  const otherProvider = info.apiProvider && info.apiProvider !== 'firstParty'
  if (otherKey || otherProvider) return 'plan'
  if (info.subscriptionType) return null
  return (info.tokenSource ?? 'none') === 'none' ? 'login' : 'plan'
}

/** Limity planu z otwartej sesji. Funkcja SDK jest oznaczona jako próbna, więc jej brak to nie awaria. */
export async function readLimits(query: Query): Promise<Limits | null> {
  const usage = await query.usage_EXPERIMENTAL_MAY_CHANGE_DO_NOT_RELY_ON_THIS_API_YET({ skipBehaviors: true })
  if (!usage.rate_limits) return null
  const fiveHour = toWindow(usage.rate_limits.five_hour)
  const week = toWindow(usage.rate_limits.seven_day)
  return fiveHour || week ? { fiveHour, week, checkedAt: Date.now() } : null
}

/** Pyta o limity bez wysyłania wiadomości do Claude, więc samo sprawdzenie ich nie zużywa. */
export async function fetchLimits(query: QueryFn, env: NodeJS.ProcessEnv, cwd: string, onAccount: (problem: AccountProblem | null) => void): Promise<Limits | null> {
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
    const problem = accountProblem(await session.accountInfo())
    onAccount(problem)
    if (problem) return null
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
