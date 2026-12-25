import { m, type Language } from './i18n.ts'
import type { Pack, PackList, PackSource } from './packs'
// Wspólny język procesu głównego i ekranu.

export const AGENT_IDS = ['klapsa', 'lukasowka', 'faworytka', 'konferencja', 'pestka'] as const
export type AgentId = (typeof AGENT_IDS)[number]

/** Jesion: drzewo, które rozdziela gruszkom zadania i skille. */
export const TREE_ID = 'jesion'
export type SpeakerId = AgentId | typeof TREE_ID

/** Gruszko BÓG: jeden na całą aplikację, stoi nad drzewami wszystkich ogrodów. */
export const GOD_ID = 'gruszkobog'
export const GOD_NAME = 'Gruszko BÓG'

/** Bożek: osobny agent, prowadzi biuro, czyli pocztę i pliki Google. */
export const OFFICE_ID = 'bozek'
export const OFFICE_NAME = 'Bożek'
export type ActorId = SpeakerId | typeof GOD_ID | typeof OFFICE_ID

/** Recepcja na modelu Haiku: rozdziela drobne sprawy i nowe skille. Nie jest postacią, ale też zużywa limit. */
export const HELPER = 'pomocnik'
export const SPENDERS = [GOD_ID, OFFICE_ID, TREE_ID, ...AGENT_IDS, HELPER] as const
export type Spender = (typeof SPENDERS)[number]

/** Usługi Google połączone z kontem Claude. */
export const GOOGLE_IDS = ['gmail', 'drive', 'calendar'] as const
export type GoogleId = (typeof GOOGLE_IDS)[number]
export type GoogleLinks = Record<GoogleId, 'connected' | 'failed' | 'needs-auth' | 'pending' | 'disabled' | 'missing'>

/** Mail streszczony przez bożka. */
export interface Mail {
  id: string
  from: string
  subject: string
  when: string
  summary: string
  important: boolean
  replied: boolean
}

export interface Doc {
  name: string
  kind: 'arkusz' | 'dokument' | 'prezentacja' | 'inny'
  about: string
  link: string | null
}

/** Wydarzenie z Kalendarza Google. */
export interface Meeting {
  id: string
  title: string
  /** RRRR-MM-DD */
  day: string
  /** Np. 14:00-15:00 albo cały dzień. */
  time: string
  place: string
  about: string
  /** Zaproszenie, na które użytkownik jeszcze nie odpowiedział. */
  invite: boolean
  link: string | null
  /** Spotkanie wideo. */
  meet: string | null
}

export const MEETING_WISHES = ['zmien', 'usun', 'przyjmij', 'odrzuc'] as const
export type MeetingWish = (typeof MEETING_WISHES)[number]
/** Na ile dni naprzód zagląda bożek. */
export const CALENDAR_DAYS = [1, 7, 30] as const

export interface Office {
  open: boolean
  /** null: jeszcze nie sprawdzono albo się nie udało. */
  google: GoogleLinks | null
  checking: boolean
  /** null: bożek jeszcze nie zaglądał. */
  mails: Mail[] | null
  docs: Doc[] | null
  meetings: Meeting[] | null
}

/** Jak często Gruszko BÓG pyta użytkownika. */
export const GOD_MODES = ['rozkaz', 'rownowaga', 'narada'] as const
export type GodMode = (typeof GOD_MODES)[number]

export const AGENT_NAMES: Record<SpeakerId, string> = {
  klapsa: 'Marian',
  lukasowka: 'Gruszlock',
  faworytka: 'Gruszkasso',
  konferencja: 'Gruszkiewicz',
  pestka: 'Egon',
  jesion: 'Jesion'
}
/** Imiona sprzed zmiany. Są w zapisanych rozmowach. */
export const OLD_NAMES: Record<AgentId, string> = { klapsa: 'Klapsa', lukasowka: 'Lukasówka', faworytka: 'Faworytka', konferencja: 'Konferencja', pestka: 'Pestka' }

/** Modele, z których wybiera Jesion. Bez Fable: poza limitem planu może kosztować osobno i bez pytania. */
export const MODELS = ['haiku', 'sonnet', 'opus'] as const
export const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const
export const EFFORT_NAMES: Record<Brain['effort'], string> = {
  low: m`niski`, medium: m`średni`, high: m`wysoki`, xhigh: m`bardzo wysoki`, max: m`maksymalny`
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

/** Jak duże zadanie może zrobić postać bez przerwy. Kwota to szacunek SDK, a nie opłata, więc ekran pokazuje tylko nazwy. */
export const TASK_SIZES = ['small', 'normal', 'big'] as const
export type TaskSize = (typeof TASK_SIZES)[number]
export const TASK_BUDGET: Record<TaskSize, number> = { small: 1, normal: 3, big: 10 }

/** Przy tylu procentach limitu planu postacie robią przerwę. */
export const PAUSE_LEVELS = [70, 80, 90] as const
export type PauseLevel = (typeof PAUSE_LEVELS)[number]

export interface UsageRules {
  size: TaskSize
  /** Null: bez przerwy, aż do końca limitu. */
  pauseAt: PauseLevel | null
}

/** size: duże zadanie, plan: limit planu doszedł do progu z ustawień. */
export type PauseReason = 'size' | 'plan'

/** To wysyła przycisk po przerwie. */
export const CONTINUE = m`Kontynuuj`

export interface ChatMessage {
  id: number
  /** me: użytkownik, tree: polecenie od Jesiona, god: rozkaz od Gruszko BOGA, agent: ta postać, note: co aplikacja zrobiła, error: problem */
  from: 'me' | 'tree' | 'god' | 'agent' | 'note' | 'error'
  text: string
}

/** Akcja, która czeka na "Zezwól" albo "Odrzuć". */
export interface Ask {
  id: string
  question: string
  /** Pełna treść komendy albo zmiany w pliku. */
  detail: string
  /** Gotowe odpowiedzi, gdy to pytanie, a nie zgoda. */
  options?: string[]
  /** O to zawsze pytamy, nawet przy automatycznym zezwalaniu. */
  manual?: boolean
  /** Auto-zgoda to przepuszcza, ale Gruszko BÓG w trybie Rozkaz o tym nie decyduje. */
  notForGod?: boolean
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
  /** Przerwa, po której o dalszej pracy decyduje użytkownik. */
  paused: PauseReason | null
  /** Następna wiadomość zacznie nową rozmowę. */
  fresh: boolean
}

/** Ogród to jeden projekt: folder i własne rozmowy. */
export interface GardenInfo {
  path: string
  name: string
  /** Pora dnia w tle: 0 dzień, 1 zmierzch, 2 noc. */
  theme: number
  working: number
  asks: number
  /** Ogród wykonuje teraz rozkaz Gruszko BOGA. */
  mission: boolean
  world: World
  /** Adres strony na Vercelu po pierwszej publikacji. */
  site: string | null
}

/** Zwykłe projekty, gry na Roblox i modele 3D rosną na osobnych planetach. */
export const WORLDS = ['zwykly', 'roblox', 'blockbench'] as const
export type World = (typeof WORLDS)[number]

/** Odpowiedzi na pytania przy zakładaniu projektu. Gruszko BÓG układa z nich plan. */
export interface Brief {
  /** Rodzaj gry albo strony, np. Obby. */
  kind: string
  what: string
  who: string
  /** Gra: co gracz robi przez pierwszą minutę. Zwykły projekt: co musi działać najpierw. */
  first: string
}

/** Gotowe prace w Roblox Studio pod jednym przyciskiem. */
export const STUDIO_JOBS = ['rozejrzyj', 'przetestuj', 'publikacja'] as const
export type StudioJob = (typeof STUDIO_JOBS)[number]

/** Powiadomienie. Obrazek zależy od tego, kto je wysyła: drzewo ogrodu albo Gruszko BÓG. */
export interface Notice {
  id: number
  at: number
  who: typeof TREE_ID | typeof GOD_ID | typeof OFFICE_ID
  kind: 'done' | 'ask' | 'error'
  title: string
  text: string
  garden: string | null
  theme: number
  /** Kogo pokazać po kliknięciu. */
  speaker: SpeakerId
}

/** Co i dokąd poleci na Vercela. Użytkownik widzi to przed zgodą. */
export interface PublishPlan {
  project: string
  /** Taki projekt już jest na koncie, więc jego strona zostanie zastąpiona. */
  exists: boolean
  /** Ten folder był już publikowany. */
  linked: boolean
  account: string
  files: number
  /** Tajne pliki, które nie zostaną wysłane. */
  secrets: string[]
}

export interface Commit {
  id: string
  author: string
  at: string
  text: string
}

export interface GitInfo {
  path: string
  name: string
  repo: boolean
  branch: string
  /** Pliki, których nie ma jeszcze w commicie. */
  changes: number
  /** Commity, których nie ma jeszcze na serwerze. */
  ahead: number
  remote: string | null
  link: string | null
  commits: Commit[]
  error: string | null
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

export type AccountProblem = 'login' | 'plan'

/** Miejsce, w którym użytkownik postawił bożka: na dole pulpitu albo na chmurce w górnym rogu. */
export interface Perch {
  side: 'left' | 'right'
  cloud: boolean
  /** Odległość od tego boku ekranu, w pikselach CSS. */
  offset: number
}

/** Rozmiary i miejsca ustawione przez użytkownika. */
export interface Layout {
  /** Okienko rozmowy z bożkiem. */
  chat: { w: number; h: number }
  /** Szerokość panelu rozmowy z boku okna. Brak: domyślna. */
  side: number | null
  /** Brak: bożek mieszka w prawym rogu i spaceruje. */
  perch: Perch | null
}

/** Rozmowa odłączona do osobnego okna. */
export interface Talk {
  who: ActorId
  /** Tekst zaczęty przed odłączeniem. */
  draft: string
  /** Użytkownik właśnie patrzy na to okno. */
  focused: boolean
}

/** Czy użytkownik właśnie czyta w osobnym oknie rozmowę, której dotyczy powiadomienie. */
export function isRead(notice: Notice, talk: Talk | null, active: string | null): boolean {
  if (!talk?.focused) return false
  return notice.garden ? notice.garden === active && notice.speaker === talk.who : notice.who === talk.who
}

export interface AppState {
  /** Skrót klawiszowy do spojrzenia na ekran. Null: wszystkie były zajęte. */
  lookKey: string | null
  /** Automatyczne zezwalanie: postacie w ogrodach nie pytają o zgodę. */
  autoAllow: boolean
  usage: UsageRules
  layout: Layout
  talk: Talk | null
  /** Folder, w którym leżą projekty. */
  root: string
  gardens: GardenInfo[]
  active: string | null
  /** Postacie w wybranym ogrodzie. */
  agents: Record<SpeakerId, AgentState>
  god: AgentState
  bozek: AgentState
  office: Office
  godMode: GodMode
  /** Czy bożek stoi na pulpicie. */
  helper: boolean
  /** Użytkownik jest w aplikacji, więc bożek przeszedł z pulpitu na jej ekran. */
  visiting: boolean
  /** Na komputerze gra muzyka, więc bożek tańczy. */
  music: boolean
  notices: Notice[]
  /** Rośnie po każdej zmianie, która mogła ruszyć pliki albo commity. */
  gitVersion: number
  library: Skill[]
  /** Skille, które gruszka ma, i te z nich, które są włączone. */
  owned: Record<AgentId, string[]>
  skills: Record<AgentId, string[]>
  planted: boolean
  gift: Gift | null
  /** Szacowane zużycie od startu aplikacji, w dolarach. To nie jest rachunek. */
  spent: Partial<Record<Spender, number>>
  limits: Limits | null
  limitsStatus: 'loading' | 'ready' | 'unavailable'
  /** Co przeszkadza w pracy: brak logowania albo logowanie bez planu. Sprawdzane zaraz po starcie. */
  accountProblem: AccountProblem | null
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

/** Plik dołączony do wiadomości. */
export interface Upload {
  name: string
  data: Uint8Array
}
/** Tyle plików i bajtów mieści jedna wiadomość. */
export const UPLOADS = { count: 8, size: 20 * 1024 * 1024, total: 50 * 1024 * 1024 }

export type AccountId = 'claude' | 'github' | 'google' | 'roblox' | 'vercel'

/** Adres powrotu po logowaniu. Musi być dokładnie taki sam na stronie Roblox. */
export const ROBLOX_REDIRECT = 'http://localhost:43117/roblox'

/** ready: Studio podłączone, closed: nie widać otwartego projektu, refused: łącznik odrzuca połączenie (401), missing: brak Studia. */
export interface StudioStatus {
  state: 'ready' | 'closed' | 'refused' | 'missing'
  places: string[]
}

/** Wtyczka MCP do Blockbencha. Użytkownik dodaje ją sam, w Blockbenchu. */
export const BLOCKBENCH_PLUGIN = 'https://jasonjgardner.github.io/blockbench-mcp-plugin/mcp.js'

/** ready: podłączony, closed: program albo wtyczka nie działa, taken: pod tym adresem jest inny program, missing: brak Blockbencha. */
export interface BlockbenchStatus {
  state: 'ready' | 'closed' | 'taken' | 'missing'
  model: string
}

export interface Account {
  connected: boolean
  name: string
  detail: string
}

/** Google sprawdza biuro, bo trwa to dłużej. */
export type Accounts = Record<Exclude<AccountId, 'google'>, Account>

/** Miejsce w aplikacji: ogród i rozmówca, a bez ogrodu niebo. */
export type OpenTarget = Pick<Notice, 'garden'> & Partial<Pick<Notice, 'speaker'>>

/** Punkt na ekranie, na który skacze bożek: odległość od prawej i dolnej krawędzi jego okna. */
export interface Leap {
  right: number
  bottom: number
  /** Ile razy bożek w biurze jest większy niż na pulpicie. */
  scale: number
  /** Wraca z biura na pulpit. */
  back: boolean
}

/** Fragment ekranu, w ułamkach jego szerokości i wysokości. */
export interface Area {
  x: number
  y: number
  w: number
  h: number
}

/** Tak zaczyna się w czacie polecenie ze zdjęciem ekranu. */
export const LOOK = m`Spójrz na ekran: `

export interface GardenApi {
  language: Language
  setLanguage: (language: Language) => Promise<void>
  /** Włączona paczka grafik. Null: domyślny wygląd. */
  currentPack(): Promise<Pack | null>
  onPack(listener: (pack: Pack | null) => void): () => void
  listPacks(): Promise<PackList>
  usePack(id: string | null): Promise<Result<PackList>>
  /** Pozwala wskazać folder paczki, kopiuje ją i od razu włącza. */
  importPack(): Promise<Result<PackList>>
  /** Zapisuje domyślne grafiki jako nową paczkę i pokazuje jej folder. */
  exportPack(source: PackSource): Promise<Result<PackList>>
  removePack(id: string): Promise<Result<PackList>>
  openPacks(): Promise<void>
  /** Robi zdjęcie ekranu i otwiera na nim okienko z poleceniem. */
  openLook(): Promise<void>
  lookImage(): Promise<Uint8Array>
  /** Zdjęcie narysowane, okno może się pokazać. */
  lookReady(): Promise<void>
  /** Wysyła bożkowi zdjęcie albo jego fragment razem z poleceniem. */
  lookSend(area: Area | null, wish: string): Promise<void>
  lookClose(): Promise<void>
  /** Bożek na pulpicie ma otworzyć rozmowę z odpowiedzią. */
  onTalk(listener: () => void): () => void
  openOffice(): Promise<void>
  /** Biuro: scena gotowa, bożek ma wylądować w tym miejscu okna. */
  officeReady(x: number, y: number, scale: number): Promise<void>
  onLanded(listener: () => void): () => void
  /** Bożek na pulpicie: skok do biura albo z powrotem. */
  onLeap(listener: (leap: Leap) => void): () => void
  palLanded(): Promise<void>
  /** Bożek ma się pojawić albo zniknąć. */
  onShow(listener: (on: boolean) => void): () => void
  /** Zniknął, można zamknąć okno. */
  palGone(): Promise<void>
  checkGoogle(): Promise<void>
  checkMail(): Promise<void>
  replyMail(id: string, hint: string): Promise<void>
  readMail(id: string): Promise<void>
  ignoreMail(id: string): Promise<void>
  findDocs(what: string): Promise<void>
  openDoc(link: string): Promise<void>
  checkCalendar(days: number): Promise<void>
  addMeeting(text: string): Promise<void>
  changeMeeting(id: string, wish: MeetingWish, hint?: string): Promise<void>
  accounts(): Promise<Accounts>
  /** Otwiera oficjalne logowanie w osobnym oknie. */
  connect(id: AccountId): Promise<void>
  /** Numer aplikacji, którą użytkownik założył na stronie Roblox. To nie jest sekret. */
  robloxClient(): Promise<string>
  /** Otwiera logowanie Roblox w przeglądarce i czeka na powrót. */
  robloxLogin(clientId: string): Promise<Result<null>>
  robloxLogout(): Promise<void>
  /** Strona, na której zakłada się aplikację Roblox. */
  robloxPage(): Promise<void>
  studioStatus(): Promise<StudioStatus>
  blockbenchStatus(): Promise<BlockbenchStatus>
  copyBlockbenchPlugin(): Promise<void>
  getState(): Promise<AppState>
  onState(listener: (state: AppState) => void): () => void
  /** Zakłada projekt o tej nazwie w folderze z projektami. */
  /** Z odpowiedziami Gruszko BÓG od razu układa plan, który czeka na zgodę. */
  createGarden(name: string, world: World, brief: Brief | null): Promise<Result<null>>
  /** Zleca gotową pracę w Studiu i mówi, kto ją robi. */
  studioJob(job: StudioJob): Promise<Result<AgentId>>
  /** Kopiuje plik gry do ogrodu. Null: użytkownik nie wybrał pliku. */
  backupGame(other: boolean): Promise<Result<string | null>>
  /** Pozwala wskazać dowolny folder. */
  addGarden(world: World): Promise<Result<boolean>>
  selectGarden(path: string): Promise<void>
  removeGarden(path: string): Promise<void>
  /** Z plikami tekst może być pusty. */
  send(who: ActorId, text: string, files?: Upload[]): Promise<Result<null>>
  /** Zgoda (true albo false) lub numer wybranej odpowiedzi. */
  answer(askId: string, answer: boolean | number): Promise<void>
  stop(who: ActorId): Promise<void>
  /** Następna wiadomość zacznie nową rozmowę, bez wysyłania całej dawnej. */
  newTalk(who: ActorId): Promise<void>
  setGodMode(mode: GodMode): Promise<void>
  setAutoAllow(on: boolean): Promise<void>
  setUsage(rules: Partial<UsageRules>): Promise<void>
  readGit(): Promise<GitInfo[]>
  commit(path: string, message: string): Promise<Result<string>>
  push(path: string): Promise<Result<string>>
  openRepo(path: string): Promise<void>
  /** Sprawdza publikację na Vercelu, niczego nie wysyła. */
  planPublish(path: string): Promise<Result<PublishPlan>>
  publish(path: string, seen: PublishPlan): Promise<Result<string>>
  openSite(path: string): Promise<void>
  /** Obrazki do powiadomień Windows, narysowane przez ekran. */
  setHelper(on: boolean): Promise<void>
  /** Bożek: czy okno ma łapać kliknięcia. */
  palSolid(on: boolean): Promise<void>
  palMenu(): Promise<void>
  /** Bożek: okno na cały ekran na czas przeciągania albo zmiany rozmiaru. */
  palWide(on: boolean): Promise<void>
  /** Bożek: tu go postawiono. */
  palPerch(perch: Perch): Promise<void>
  setSizes(sizes: { chat?: Layout['chat']; side?: number }): Promise<void>
  /** Otwiera rozmowę w osobnym oknie. */
  openTalk(who: ActorId, draft?: string): Promise<void>
  /** Zmienia rozmówcę w osobnym oknie, bez wyciągania go na wierzch. */
  turnTalk(who: ActorId): Promise<void>
  closeTalk(): Promise<void>
  /** Bożek: pokazuje aplikację, opcjonalnie w miejscu z powiadomienia. */
  openApp(target: OpenTarget | null): Promise<void>
  setIcons(icons: Record<string, string>): Promise<void>
  /** Użytkownik kliknął powiadomienie Windows. */
  onNotice(listener: (notice: OpenTarget) => void): () => void
  /** Włącza albo wyłącza skill. Włączenie skilla z szopy od razu daje go gruszce. */
  setSkill(agent: AgentId, skill: string, on: boolean): Promise<void>
  plant(): Promise<void>
  refreshLimits(): Promise<void>
  searchRepos(query: string): Promise<Result<Repo[]>>
  listOffers(repo: string): Promise<Result<Offer[]>>
  addSkill(repo: string, path: string): Promise<Result<Added>>
  removeSkill(id: string): Promise<Result<null>>
}
