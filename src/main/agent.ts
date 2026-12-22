import { existsSync } from 'node:fs'
import { isAbsolute, relative, resolve as resolvePath, sep } from 'node:path'
import type {
  CanUseTool,
  HookCallback,
  McpSdkServerConfigWithInstance,
  Options,
  Query,
  SDKMessage,
  SDKUserMessage
} from '@anthropic-ai/claude-agent-sdk'
import { EFFORTS, type AgentState, type Ask, type Brain, type ChatMessage, type Limits, type SpeakerId } from '../shared/types.ts'
import { readLimits } from './limits.ts'
import { persona } from './personas.ts'
import type { Slots } from './slots.ts'

export type QueryFn = (params: { prompt: AsyncIterable<SDKUserMessage>; options: Options }) => Query

const TOOLS = ['Read', 'Glob', 'Grep', 'Edit', 'Write', 'Bash', 'PowerShell', 'Skill']
/** Czytanie plików w wybranym folderze nie wymaga zgody. Akcje wymagają jej zawsze. */
const READ_ONLY = new Set(['Read', 'Glob', 'Grep'])

export const TEXT = {
  login: 'Uruchom `claude` w terminalu i się zaloguj.',
  notPlan:
    'Zatrzymałam się, bo to połączenie nie używa logowania z planu Claude i mogłoby kosztować osobno. Uruchom `claude` w terminalu, wpisz /login i wybierz konto z planem.',
  budget: 'Zatrzymałam się: to zadanie doszło do bezpiecznika zużycia (1 $ szacunkowo). Napisz, jeśli mam kontynuować.',
  stopped: 'Zatrzymano.',
  overloaded: 'Claude jest teraz przeciążony. Spróbuj ponownie za chwilę.',
  noFolder: 'Nie widzę folderu tego projektu. Może został przeniesiony albo usunięty.',
  denied: 'Użytkownik odrzucił tę akcję. Nie wykonuj jej innym sposobem. Zapytaj, co dalej.'
}

function limitText(resetsAt?: number): string {
  const when = resetsAt
    ? ` Odnowi się ${new Date(resetsAt * 1000).toLocaleString('pl-PL', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}.`
    : ' Poczekaj, aż się odnowi.'
  return `Skończył się limit Twojego planu Claude, więc przestaję pracować.${when}`
}

/** Pokazuje niewidoczne znaki sterujące, żeby treść zgody nie mogła niczego ukryć. */
function reveal(text: string): string {
  return text.replace(
    /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g,
    (char) => (char === '\r' ? '' : `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`)
  )
}

export function describe(tool: string, input: Record<string, unknown>): Omit<Ask, 'id'> {
  const { command, description: _description, file_path, content, old_string, new_string, ...rest } = input
  let question = `Chce użyć narzędzia ${tool}:`
  let detail: string
  if (typeof command === 'string') {
    question = 'Chce uruchomić komendę w Twoim projekcie:'
    detail = command
  } else if (tool === 'Write') {
    question = 'Chce zapisać plik:'
    detail = `${file_path}\n\n${content}`
  } else if (tool === 'Edit') {
    question = 'Chce zmienić plik:'
    detail = `${file_path}\n\nByło:\n${old_string}\n\nBędzie:\n${new_string}`
  } else {
    if (READ_ONLY.has(tool)) question = 'Chce zajrzeć poza wybrany folder:'
    return { question, detail: reveal(JSON.stringify(input, null, 2)) }
  }
  // Dodatkowe ustawienia też pokazujemy: zgoda ma dotyczyć całości.
  if (Object.keys(rest).length) detail += `\n\nUstawienia: ${JSON.stringify(rest)}`
  return { question, detail: reveal(detail) }
}

/** Wczytanie instrukcji ze skilla nic nie zmienia na dysku. SDK wpuszcza tylko skille z listy agentki. */
const NO_CONSENT = new Set([...READ_ONLY, 'Skill'])

/** Narzędzia Jesiona tylko przydzielają pracę w aplikacji. Każda komenda gruszki i tak czeka na zgodę. */
const TREE_TOOLS = 'mcp__ogrodnik__'

/** Skill mógłby uruchomić komendę już przy wczytywaniu. Nie pozwalamy na to nigdy. */
const noSkillCommands: HookCallback = async () => ({
  hookSpecificOutput: {
    hookEventName: 'PreSkillShellCommand',
    permissionDecision: 'deny',
    permissionDecisionReason: 'Skille nie mogą same uruchamiać komend.'
  }
})

/** Pozostałe narzędzia trafiają do okna zgody, nawet gdy SDK uznałoby je za bezpieczne. */
const alwaysAsk: HookCallback = async (input) =>
  input.hook_event_name === 'PreToolUse' && !NO_CONSENT.has(input.tool_name) && !input.tool_name.startsWith(TREE_TOOLS)
    ? { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask' } }
    : {}

/** Czy wskazany plik leży w podanym folderze. */
function inside(folder: string, path: unknown): boolean {
  if (typeof path !== 'string' || !isAbsolute(path)) return false
  const rest = relative(folder, resolvePath(path))
  return rest !== '..' && !rest.startsWith(`..${sep}`) && !isAbsolute(rest)
}

interface Run {
  query: Query | null
  abort: AbortController
  /** Zamyka wejście rozmowy, dzięki czemu proces SDK kończy pracę. */
  finish: () => void
  /** Zatrzymane przez użytkownika albo przez nas: dalsze błędy już nic nie wnoszą. */
  ended: boolean
}

export interface AgentContext {
  id: SpeakerId
  folder: string
  query: QueryFn
  env: NodeJS.ProcessEnv
  slots: Slots
  /** Foldery wtyczek ze skillami. */
  plugins: string[]
  /** Włączone skille w postaci wtyczka:nazwa. */
  skills: () => string[]
  skillName: (used: string) => string | undefined
  /** Model i effort, które ostatnio wybrał Jesion. */
  brain: () => Brain
  /** Własne narzędzia (ma je tylko Jesion). Nowy zestaw na każdą rozmowę. */
  tools?: () => McpSdkServerConfigWithInstance
  onChange: () => void
  onCost: (usd: number) => void
  onLimits: (limits: Limits) => void
  /** Limit planu się skończył: trzeba zatrzymać wszystkie gruszki. */
  onLimitReached: (text: string) => void
}

let nextId = 1

export class Agent {
  private state: AgentState
  private pending = new Map<string, (allow: boolean, byUser?: boolean) => void>()
  private run: Run | null = null
  private sessionId: string | undefined
  private backlog: Array<{ text: string; brain: Brain }> = []
  private readonly context: AgentContext

  constructor(context: AgentContext) {
    this.context = context
    this.state = { status: 'idle', messages: [], asks: [], backlog: 0, brain: context.brain(), usedModel: null, outcome: 'none' }
  }

  getState(): AgentState {
    // Odpoczywająca postać pokazuje to, z czym zacznie następne zadanie.
    const next = this.context.brain()
    if (this.run || (next.model === this.state.brain.model && next.effort === this.state.brain.effort)) return this.state
    return { ...this.state, brain: next, usedModel: null }
  }

  /** Zwraca true, jeśli to pytanie należało do tej gruszki. */
  answer(askId: string, allow: boolean): boolean {
    const settle = this.pending.get(askId)
    settle?.(allow)
    return settle !== undefined
  }

  /** Polecenie od Jesiona. Zajęta gruszka zrobi je po obecnym zadaniu. */
  assign(text: string, brain: Brain): void {
    if (this.run) {
      this.backlog.push({ text, brain })
      this.update({ backlog: this.backlog.length })
    } else void this.send(text, 'tree', brain)
  }

  /** Dopisuje do rozmowy informację od aplikacji. */
  note(text: string): void {
    this.say('note', text)
  }

  async stop(): Promise<void> {
    const run = this.run
    this.clearBacklog()
    if (!run || run.ended) return
    run.ended = true
    this.denyAll()
    this.say('note', TEXT.stopped)
    this.update({ outcome: 'stopped' })
    // Grzeczne przerwanie pozwala doliczyć zużycie. Gdy się nie uda, zamykamy proces.
    const timer = setTimeout(() => run.abort.abort(), 4000)
    run.abort.signal.addEventListener('abort', () => clearTimeout(timer))
    try {
      if (run.query) await run.query.interrupt()
      else run.abort.abort()
    } catch {
      run.abort.abort()
    }
  }

  /** Zatrzymuje pracę z powodu, który dotyczy wszystkich gruszek. */
  haltWith(text: string): void {
    this.clearBacklog()
    if (this.run) this.halt(this.run, text)
  }

  /** Natychmiast kończy pracę, np. przy zamykaniu okna. */
  dispose(): void {
    this.clearBacklog()
    this.denyAll()
    this.run?.abort.abort()
  }

  async send(text: string, from: 'me' | 'tree' = 'me', brain: Brain = this.context.brain()): Promise<void> {
    const { id, folder, query, env, slots, plugins, skills, tools } = this.context
    if (this.run || !text.trim()) return

    let finish = () => {}
    const finished = new Promise<void>((resolve) => (finish = resolve))
    let release = (_go: boolean) => {}
    const released = new Promise<boolean>((resolve) => (release = resolve))
    const run: Run = { query: null, abort: new AbortController(), finish, ended: false }
    run.abort.signal.addEventListener('abort', () => {
      release(false)
      finish()
    })
    this.run = run
    this.say(from, text.trim())
    this.update({ status: 'queued', outcome: 'none', brain, usedModel: null })

    // Wiadomość wychodzi dopiero po sprawdzeniu, że używamy logowania z planu.
    async function* prompt(): AsyncGenerator<SDKUserMessage> {
      if (!(await released)) return
      yield { type: 'user', message: { role: 'user', content: text.trim() }, parent_tool_use_id: null }
      await finished
    }

    let freeSlot: (() => void) | null = null
    try {
      freeSlot = await slots.acquire(run.abort.signal, id === 'jesion')
      if (!freeSlot || run.ended) return
      if (!existsSync(folder)) return this.halt(run, TEXT.noFolder)
      this.update({ status: 'working' })
      run.query = query({
        prompt: prompt(),
        options: {
          cwd: folder,
          env,
          resume: this.sessionId,
          abortController: run.abort,
          maxBudgetUsd: 1,
          model: brain.model,
          effort: brain.effort,
          tools: tools ? [...READ_ONLY] : TOOLS,
          ...(tools && { mcpServers: { ogrodnik: tools() } }),
          permissionMode: 'default',
          canUseTool: this.askUser,
          hooks: { PreToolUse: [{ hooks: [alwaysAsk, this.noteEffort] }], PreSkillShellCommand: [{ hooks: [noSkillCommands] }] },
          // Ustawienia z dysku mogłyby same zezwalać na komendy albo podstawić klucz API.
          settingSources: [],
          strictMcpConfig: true,
          includePartialMessages: true,
          systemPrompt: { type: 'preset', preset: 'claude_code', append: persona(id) },
          plugins: plugins.map((path) => ({ type: 'local' as const, path, skipMcpDiscovery: true })),
          skills: skills()
        }
      })
      const account = run.query.accountInfo()
      account.then(
        (info) => {
          const otherKey = info.apiKeySource && !['none', 'oauth'].includes(info.apiKeySource)
          const otherProvider = info.apiProvider && info.apiProvider !== 'firstParty'
          if (otherKey || otherProvider) this.halt(run, TEXT.notPlan)
          else if (!info.subscriptionType && (info.tokenSource ?? 'none') === 'none') this.halt(run, TEXT.login)
          else if (!info.subscriptionType) this.halt(run, TEXT.notPlan)
          else release(!run.ended)
        },
        () => release(false)
      )
      for await (const message of run.query) {
        this.handle(message, run)
        if (message.type === 'result') {
          await this.refreshLimits(run)
          finish()
        }
      }
    } catch (error) {
      if (!run.ended) this.fail(`Coś poszło nie tak: ${error instanceof Error ? error.message : String(error)}`)
    } finally {
      release(false)
      finish()
      this.denyAll()
      this.run = null
      freeSlot?.()
      this.update({ status: 'idle' })
      const next = this.backlog.shift()
      if (next !== undefined) {
        this.update({ backlog: this.backlog.length })
        void this.send(next.text, 'tree', next.brain)
      }
    }
  }

  private clearBacklog(): void {
    if (!this.backlog.length) return
    this.backlog = []
    this.update({ backlog: 0 })
  }

  /** Przy okazji końca pracy odświeża limity planu, ale nie czeka na nie długo. */
  private async refreshLimits(run: Run): Promise<void> {
    if (!run.query) return
    const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000))
    const limits = await Promise.race([readLimits(run.query).catch(() => null), timeout])
    if (limits) this.context.onLimits(limits)
  }

  /** SDK może po cichu obniżyć effort, więc pokazujemy ten, który naprawdę działa. */
  private noteEffort: HookCallback = async (input) => {
    const level = 'effort' in input ? input.effort?.level : undefined
    const effort = EFFORTS.find((known) => known === level)
    if (effort && effort !== this.state.brain.effort) this.update({ brain: { ...this.state.brain, effort } })
    return {}
  }

  private askUser: CanUseTool = (tool, input, { signal, mcpServer }) =>
    new Promise((resolve) => {
      if (signal.aborted || !this.run || this.run.ended) {
        resolve({ behavior: 'deny', message: TEXT.denied })
        return
      }
      // Instrukcje z własnej szopy może czytać bez pytania. Własne narzędzia Jesiona też nie pytają.
      const target = input.file_path ?? input.path
      const ownSkill = READ_ONLY.has(tool) && this.context.plugins.some((path) => inside(resolvePath(path), target))
      if (ownSkill || (tool.startsWith(TREE_TOOLS) && mcpServer?.source === 'sdk')) {
        resolve({ behavior: 'allow', updatedInput: input })
        return
      }
      const ask: Ask = { id: `zgoda-${nextId++}`, ...describe(tool, input) }
      const settle = (allow: boolean, byUser = true) => {
        if (!this.pending.delete(ask.id)) return
        const asks = this.state.asks.filter((other) => other.id !== ask.id)
        this.update({ asks, status: asks.length ? 'waiting' : 'working' })
        if (byUser) this.say('note', `${allow ? 'Zezwolono' : 'Odrzucono'}: ${ask.detail.split('\n')[0]}`)
        resolve(
          allow ? { behavior: 'allow', updatedInput: input } : { behavior: 'deny', message: TEXT.denied }
        )
      }
      this.pending.set(ask.id, settle)
      signal.addEventListener('abort', () => settle(false, false))
      this.update({ asks: [...this.state.asks, ask], status: 'waiting' })
    })

  private handle(message: SDKMessage, run: Run): void {
    if ('session_id' in message && message.session_id) this.sessionId = message.session_id

    switch (message.type) {
      case 'system':
        if (message.subtype === 'init') this.update({ usedModel: message.model })
        if (message.subtype === 'init' && !['none', 'oauth'].includes(message.apiKeySource)) {
          this.halt(run, TEXT.notPlan)
        } else if (message.subtype === 'api_retry' && (message.usage_limit || message.error === 'rate_limit')) {
          this.context.onLimitReached(limitText(message.usage_limit?.resets_at))
        } else if (message.subtype === 'api_retry' && message.error === 'authentication_failed') {
          this.halt(run, TEXT.login)
        }
        break
      case 'rate_limit_event': {
        // Zatrzymujemy się także wtedy, gdy dalsza praca szłaby z płatnego zużycia ponad plan.
        const info = message.rate_limit_info
        if (info.status === 'rejected' || info.isUsingOverage || info.overageInUse) {
          this.context.onLimitReached(limitText(info.resetsAt))
        }
        break
      }
      case 'stream_event': {
        if (message.parent_tool_use_id || run.ended) break
        const event = message.event
        if (event.type === 'content_block_start' && event.content_block.type === 'text') this.say('agent', '')
        else if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
          this.append(event.delta.text)
        }
        break
      }
      case 'assistant':
        if (!message.error) {
          if (!run.ended) this.noteSkills(message.message.content)
          break
        }
        if (message.error === 'authentication_failed') this.halt(run, TEXT.login)
        else if (message.error === 'rate_limit') this.context.onLimitReached(limitText())
        else if (message.error === 'billing_error') this.context.onLimitReached(limitText())
        else if (message.error === 'overloaded') this.halt(run, TEXT.overloaded)
        else {
          const text = message.message.content.map((block) => (block.type === 'text' ? block.text : '')).join('')
          this.halt(run, `Claude zwrócił błąd: ${text || message.error}`)
        }
        break
      case 'result':
        this.context.onCost(message.total_cost_usd)
        if (run.ended) break
        if (message.subtype === 'error_max_budget_usd') this.fail(TEXT.budget)
        else if (message.subtype !== 'success') {
          this.fail(`Nie udało się dokończyć: ${message.errors.join(' ') || message.subtype}`)
        } else if (message.is_error) this.fail(`Nie udało się dokończyć: ${message.result}`)
        else this.update({ outcome: 'done' })
        break
    }
  }

  private noteSkills(content: ReadonlyArray<{ type: string; name?: string; input?: unknown }>): void {
    for (const block of content) {
      if (block.type !== 'tool_use' || block.name !== 'Skill') continue
      const name = this.context.skillName(String((block.input as { skill?: unknown } | null)?.skill ?? ''))
      if (name) this.say('note', `Używa skilla: ${name}`)
    }
  }

  /** Pokazuje problem i od razu kończy pracę, żeby nic nie ponawiało się w kółko. */
  private halt(run: Run, text: string): void {
    if (run.ended) return
    run.ended = true
    this.fail(text)
    this.denyAll()
    run.abort.abort()
  }

  private fail(text: string): void {
    this.say('error', text)
    this.update({ outcome: 'error' })
  }

  private denyAll(): void {
    for (const settle of [...this.pending.values()]) settle(false, false)
  }

  private say(from: ChatMessage['from'], text: string): void {
    // Pusty dymek po przerwanej odpowiedzi nie jest potrzebny.
    const messages = this.state.messages.filter((m) => m.text !== '')
    this.update({ messages: [...messages, { id: nextId++, from, text }] })
  }

  private append(text: string): void {
    const messages = [...this.state.messages]
    const last = messages.at(-1)
    if (last?.from !== 'agent') return this.say('agent', text)
    messages[messages.length - 1] = { ...last, text: last.text + text }
    this.update({ messages })
  }

  private update(patch: Partial<AgentState>): void {
    this.state = { ...this.state, ...patch }
    this.context.onChange()
  }
}
