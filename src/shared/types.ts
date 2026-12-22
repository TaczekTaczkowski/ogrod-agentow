// Wspólny język procesu głównego i ekranu.

export const AGENT_IDS = ['klapsa', 'lukasowka', 'faworytka', 'konferencja', 'pestka'] as const
export type AgentId = (typeof AGENT_IDS)[number]

/** Jesion: drzewo, które rozdziela gruszkom zadania i skille. */
export const TREE_ID = 'jesion'
export type SpeakerId = AgentId | typeof TREE_ID

export const AGENT_NAMES: Record<SpeakerId, string> = {
  klapsa: 'Klapsa',
  lukasowka: 'Lukasówka',
  faworytka: 'Faworytka',
  konferencja: 'Konferencja',
  pestka: 'Pestka',
  jesion: 'Jesion'
}

/** Modele, z których wybiera Jesion. Bez Fable: poza limitem planu może kosztować osobno i bez pytania. */
export const MODELS = ['haiku', 'sonnet', 'opus'] as const
export const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const
export const EFFORT_NAMES: Record<Brain['effort'], string> = {
  low: 'niski', medium: 'średni', high: 'wysoki', xhigh: 'bardzo wysoki', max: 'maksymalny'
}

export interface Brain {
  model: (typeof MODELS)[number]
  effort: (typeof EFFORTS)[number]
}

/** "claude-sonnet-5-6" albo "sonnet" jako nazwa dla ludzi. */
export function modelName(id: string): string {
  const [, family, version] = /(haiku|sonnet|opus|fable)(?:-(\d+(?:-\d{1,2})?)(?!\d))?/.exec(id) ?? [null, id, undefined]
  return `${family.charAt(0).toUpperCase()}${family.slice(1)}${version ? ` ${version.replace('-', '.')}` : ''}`
}

export interface ChatMessage {
  id: number
  /** me: użytkownik, tree: polecenie od Jesiona, agent: ta postać, note: co aplikacja zrobiła, error: problem */
  from: 'me' | 'tree' | 'agent' | 'note' | 'error'
  text: string
}

/** Akcja, która czeka na "Zezwól" albo "Odrzuć". */
export interface Ask {
  id: string
  question: string
  /** Pełna treść komendy albo zmiany w pliku. */
  detail: string
}

export interface AgentState {
  /** idle: odpoczywa, queued: czeka na wolne miejsce, working: pracuje, waiting: czeka na zgodę */
  status: 'idle' | 'queued' | 'working' | 'waiting'
  messages: ChatMessage[]
  asks: Ask[]
  /** Ile zadań od Jesiona czeka, aż skończy obecne. */
  backlog: number
  /** Model i effort obecnego albo następnego zadania. */
  brain: Brain
  /** Model, który naprawdę odpowiedział, według SDK. */
  usedModel: string | null
  /** Jak skończyło się ostatnie zadanie. Od tego zależy, czy gruszka świętuje. */
  outcome: 'none' | 'done' | 'stopped' | 'error'
}

/** Ogród to jeden projekt: folder i własne rozmowy. */
export interface GardenInfo {
  path: string
  name: string
  /** Pora dnia w tle: 0 dzień, 1 zmierzch, 2 noc. */
  theme: number
  working: number
  asks: number
}

export interface Skill {
  id: string
  name: string
  about: string
  /** Repozytorium na GitHubie, np. obra/superpowers. */
  source: string
  /** Gruszka, do której ten skill pasuje. */
  agent: AgentId
  /** true: pobrany w Galaktyce, false: był w aplikacji od początku. */
  added: boolean
}

export interface LimitWindow {
  /** Ile limitu już zużyto, 0-100. */
  percent: number
  resetsAt: string | null
}

export interface Limits {
  fiveHour: LimitWindow | null
  week: LimitWindow | null
  checkedAt: number
}

/** Coś, co Jesion właśnie dał gruszce. Ekran pokazuje to jako lecące światełko. */
export interface Gift {
  id: number
  garden: string | null
  agent: AgentId
  text: string
}

export interface AppState {
  /** Folder, w którym leżą projekty. */
  root: string
  gardens: GardenInfo[]
  active: string | null
  /** Postacie w wybranym ogrodzie. */
  agents: Record<SpeakerId, AgentState>
  library: Skill[]
  /** Skille, które gruszka ma, i te z nich, które są włączone. */
  owned: Record<AgentId, string[]>
  skills: Record<AgentId, string[]>
  planted: boolean
  gift: Gift | null
  /** Szacowane zużycie od startu aplikacji, w dolarach. To nie jest rachunek. */
  costUsd: number
  limits: Limits | null
  limitsStatus: 'loading' | 'ready' | 'unavailable'
}

/** Planeta w Galaktyce, czyli repozytorium ze skillami. */
export interface Repo {
  name: string
  about: string
  stars: number
  license: string | null
}

/** Skill do pobrania. */
export interface Offer {
  repo: string
  path: string
  name: string
  about: string
  files: number
  scripts: number
  /** Identyfikator w szopie, jeśli skill jest już dodany. */
  installed: string | null
}

export interface Added {
  id: string
  /** Zdanie o tym, kto dostał skill. */
  text: string
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: string }

export type AccountId = 'claude' | 'github'

export interface Account {
  connected: boolean
  name: string
  detail: string
}

export type Accounts = Record<AccountId, Account>

export interface GardenApi {
  accounts(): Promise<Accounts>
  /** Otwiera oficjalne logowanie w osobnym oknie. */
  connect(id: AccountId): Promise<void>
  getState(): Promise<AppState>
  onState(listener: (state: AppState) => void): () => void
  /** Zakłada projekt o tej nazwie w folderze z projektami. */
  createGarden(name: string): Promise<Result<null>>
  /** Pozwala wskazać dowolny folder. */
  addGarden(): Promise<boolean>
  selectGarden(path: string): Promise<void>
  removeGarden(path: string): Promise<void>
  send(who: SpeakerId, text: string): Promise<void>
  answer(askId: string, allow: boolean): Promise<void>
  stop(who: SpeakerId): Promise<void>
  /** Włącza albo wyłącza skill. Włączenie skilla z szopy od razu daje go gruszce. */
  setSkill(agent: AgentId, skill: string, on: boolean): Promise<void>
  plant(): Promise<void>
  refreshLimits(): Promise<void>
  searchRepos(query: string): Promise<Result<Repo[]>>
  listOffers(repo: string): Promise<Result<Offer[]>>
  addSkill(repo: string, path: string): Promise<Result<Added>>
  removeSkill(id: string): Promise<Result<null>>
}
