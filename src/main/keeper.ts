import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { BUILT_IN } from '../shared/skills.ts'
import {
  AGENT_IDS,
  AGENT_NAMES,
  EFFORT_NAMES,
  EFFORTS,
  MODELS,
  modelName,
  TREE_ID,
  type AgentId,
  type AgentState,
  type Added,
  type AppState,
  type Brain,
  type Gift,
  type Limits,
  type Offer,
  type Repo,
  type SpeakerId
} from '../shared/types.ts'
import { Agent, type QueryFn } from './agent.ts'
import { Friendly, listOffers, searchRepos } from './github.ts'
import { Library, type SavedSkill } from './library.ts'
import { fetchLimits } from './limits.ts'
import { Slots } from './slots.ts'
import { guess, sortSkill, type Sorted } from './sorter.ts'
import { treeTools } from './tree.ts'

const MAX_WORKING = 2
/** Zanim Jesion wybierze coś innego. */
const DEFAULT_BRAIN: Record<SpeakerId, Brain> = {
  klapsa: { model: 'sonnet', effort: 'medium' },
  lukasowka: { model: 'sonnet', effort: 'high' },
  faworytka: { model: 'sonnet', effort: 'medium' },
  konferencja: { model: 'sonnet', effort: 'low' },
  pestka: { model: 'sonnet', effort: 'medium' },
  jesion: { model: 'sonnet', effort: 'medium' }
}
const resting = (brain: Brain): AgentState => ({ status: 'idle', messages: [], asks: [], backlog: 0, brain, usedModel: null, outcome: 'none' })
const brainText = ({ model, effort }: Brain) => `${modelName(model)}, effort ${EFFORT_NAMES[effort]}`
const STATUS_NAMES = { idle: 'odpoczywa', queued: 'czeka w kolejce', working: 'pracuje', waiting: 'czeka na zgodę użytkownika' }

interface SavedGarden {
  path: string
  theme: number
}

interface Saved {
  gardens: SavedGarden[]
  active: string | null
  owned: Record<AgentId, string[]>
  skills: Record<AgentId, string[]>
  added: SavedSkill[]
  removed: string[]
  planted: boolean
  brains: Record<AgentId, Brain>
  /** Projekty z folderu głównego, które użytkownik zdjął z planety. */
  hidden: string[]
}

type Garden = Record<SpeakerId, Agent>

const defaultSkills = (agent: AgentId): string[] => BUILT_IN.filter((skill) => skill.agent === agent).map((skill) => skill.id)

function forEachAgent<T>(make: (id: AgentId) => T): Record<AgentId, T> {
  return Object.fromEntries(AGENT_IDS.map((id) => [id, make(id)])) as Record<AgentId, T>
}

interface KeeperOptions {
  query: QueryFn
  env: NodeJS.ProcessEnv
  skillbox: string
  /** Folder na skille dodane w Galaktyce. */
  galaxy: string
  /** Plik, w którym zostają ogrody i skille po zamknięciu aplikacji. */
  file: string
  home: string
  /** Folder, w którym leżą projekty. Każdy podfolder to ogród. */
  root: string
  onChange: () => void
}

/** Ogrodnik: pamięta ogrody, rozdziela miejsca do pracy i pilnuje limitów planu. */
export class Keeper {
  private saved: Saved
  private readonly library: Library
  private gardens = new Map<string, Garden>()
  private gift: Gift | null = null
  private adding = new Set<string>()
  private slots = new Slots(MAX_WORKING)
  private costUsd = 0
  private limits: Limits | null = null
  private limitsStatus: AppState['limitsStatus'] = 'loading'
  private checking = false
  private readonly options: KeeperOptions

  constructor(options: KeeperOptions) {
    this.options = options
    this.saved = this.load()
    this.library = new Library(options.skillbox, options.galaxy, this.saved.added, this.saved.removed)
    this.scanRoot()
  }

  getState(): AppState {
    const active = this.saved.active ? this.gardens.get(this.saved.active) : undefined
    return {
      root: this.options.root,
      gardens: this.saved.gardens.map(({ path, theme }) => {
        const states = Object.values(this.gardens.get(path) ?? {}).map((agent) => agent.getState())
        return {
          path,
          theme,
          name: basename(path) || path,
          working: states.filter((state) => state.status !== 'idle').length,
          asks: states.reduce((sum, state) => sum + state.asks.length, 0)
        }
      }),
      active: this.saved.active,
      agents: { ...forEachAgent((id) => active?.[id].getState() ?? resting(this.brain(id))), [TREE_ID]: active?.[TREE_ID].getState() ?? resting(this.brain(TREE_ID)) },
      library: this.library.skills,
      owned: this.saved.owned,
      skills: this.saved.skills,
      gift: this.gift,
      planted: this.saved.planted,
      costUsd: this.costUsd,
      limits: this.limits,
      limitsStatus: this.limitsStatus
    }
  }

  private brain(id: SpeakerId): Brain {
    return id === TREE_ID ? DEFAULT_BRAIN[TREE_ID] : this.saved.brains[id]
  }

  private setBrain(id: AgentId, brain: Brain): void {
    this.saved.brains = { ...this.saved.brains, [id]: brain }
    this.save()
  }

  /** Każdy folder z projektami staje się ogrodem. Zniknięty folder znika też z planety. */
  scanRoot(): void {
    const { root } = this.options
    let names: string[]
    try {
      names = readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory() && !/^[.$]/.test(entry.name)).map((entry) => entry.name)
    } catch {
      return // folderu jeszcze nie ma: powstanie razem z pierwszym projektem
    }
    const found = names.map((name) => join(root, name))
    const before = this.saved.gardens.map((garden) => garden.path).join('|')
    const gone = this.saved.gardens.filter(({ path }) => dirname(path) === root && !found.includes(path) && !this.gardens.has(path))
    this.saved.gardens = this.saved.gardens.filter((garden) => !gone.includes(garden))
    for (const path of found) if (!this.saved.hidden.includes(path)) this.register(path)
    if (!this.saved.gardens.some((garden) => garden.path === this.saved.active)) this.saved.active = null
    if (before !== this.saved.gardens.map((garden) => garden.path).join('|')) this.save()
  }

  /** Zakłada w folderze z projektami nowy folder albo otwiera istniejący. */
  createGarden(input: string): void {
    const name = input.trim()
    if (!name || name.length > 60 || /[<>:"/\\|?*\u0000-\u001f]/.test(name) || /^[.$]|[. ]$/.test(name)) {
      throw new Friendly('Nazwa może mieć litery, cyfry, spacje i myślniki, najwyżej 60 znaków.')
    }
    if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name)) throw new Friendly('Windows nie pozwala na taką nazwę folderu.')
    try {
      mkdirSync(join(this.options.root, name), { recursive: true })
    } catch {
      throw new Friendly(`Nie udało się utworzyć folderu w ${this.options.root}.`)
    }
    // Windows nie odróżnia wielkości liter, więc bierzemy nazwę taką, jaka jest na dysku.
    const actual = readdirSync(this.options.root).find((other) => other.toLowerCase() === name.toLowerCase()) ?? name
    this.addGarden(join(this.options.root, actual))
  }

  addGarden(path: string): void {
    this.saved.hidden = this.saved.hidden.filter((other) => other !== path)
    this.register(path)
    this.selectGarden(path)
  }

  private register(path: string): void {
    if (this.saved.gardens.some((garden) => garden.path === path)) return
    // Każdy nowy ogród dostaje najrzadszą porę dnia, żeby łatwo było je odróżnić.
    const used = [0, 1, 2].map((theme) => this.saved.gardens.filter((garden) => garden.theme === theme).length)
    this.saved.gardens.push({ path, theme: used.indexOf(Math.min(...used)) })
  }

  selectGarden(path: string): void {
    if (!this.saved.gardens.some((garden) => garden.path === path)) return
    this.saved.active = path
    this.save()
  }

  /** Usuwa ogród tylko z listy. Pliki projektu zostają na dysku. */
  removeGarden(path: string): void {
    for (const agent of Object.values(this.gardens.get(path) ?? {})) agent.dispose()
    this.gardens.delete(path)
    if (dirname(path) === this.options.root) this.saved.hidden = [...this.saved.hidden.filter((other) => other !== path), path]
    this.saved.gardens = this.saved.gardens.filter((garden) => garden.path !== path)
    if (this.saved.active === path) this.saved.active = this.saved.gardens[0]?.path ?? null
    this.save()
  }

  send(id: SpeakerId, text: string): void {
    const path = this.saved.active
    if (!path || (id === 'pestka' && !this.saved.planted)) return
    void this.garden(path)[id].send(text)
  }

  private garden(path: string): Garden {
    let garden = this.gardens.get(path)
    if (!garden) {
      garden = { ...forEachAgent((id) => this.createAgent(id, path)), [TREE_ID]: this.createAgent(TREE_ID, path) }
      this.gardens.set(path, garden)
    }
    return garden
  }

  answer(askId: string, allow: boolean): void {
    for (const agent of this.allAgents()) if (agent.answer(askId, allow)) return
  }

  async stop(id: SpeakerId): Promise<void> {
    if (this.saved.active) await this.gardens.get(this.saved.active)?.[id].stop()
  }

  setSkill(id: AgentId, skill: string, on: boolean): void {
    if (!this.library.find(skill)) return
    const { owned, skills } = this.saved
    const others = skills[id].filter((other) => other !== skill)
    this.saved.skills = { ...skills, [id]: on ? [...others, skill] : others }
    if (on && !owned[id].includes(skill)) this.saved.owned = { ...owned, [id]: [...owned[id], skill] }
    this.save()
  }

  searchRepos(query: string): Promise<Repo[]> {
    return searchRepos(query)
  }

  listOffers(repo: string): Promise<Offer[]> {
    return listOffers(repo, (name, path) => this.library.installedId(name, path))
  }

  /** Pobiera skill, a Jesion wybiera dla niego gruszkę. Zwraca zdanie dla użytkownika. */
  async addSkill(repo: string, path: string): Promise<Added> {
    const key = `${repo}/${path}`
    if (this.adding.has(key) || this.library.installedId(repo, path)) throw new Friendly('Ten skill już jest w szopie.')
    this.adding.add(key)
    try {
      const restored = this.library.restore(repo, path)
      if (restored) return this.giveNewSkill(restored.id, restored.agent)
      const { query, env, home } = this.options
      const skill = await this.library.download(repo, path)
      // Gdy pracują już dwie postacie, Jesion po chwili wybiera sam, po słowach w opisie.
      const free = await this.slots.acquire(AbortSignal.timeout(5_000), true)
      const sorted: Sorted = free
        ? await sortSkill(query, env, home, skill.name, skill.about).finally(free)
        : { agent: guess(skill.name, skill.about), costUsd: 0 }
      this.costUsd += sorted.costUsd
      this.library.add({ ...skill, name: sorted.name ?? skill.name, about: sorted.about ?? skill.about, agent: sorted.agent })
      return this.giveNewSkill(skill.id, sorted.agent, sorted.why)
    } finally {
      this.adding.delete(key)
    }
  }

  private giveNewSkill(id: string, agent: AgentId, why = ''): Added {
    if (agent === 'pestka') this.saved.planted = true
    this.setSkill(agent, id, true)
    const text = `Skill „${this.library.find(id)?.name}” dostaje ${AGENT_NAMES[agent]}.${why ? ` ${why}` : ''}`
    this.announce(this.saved.active, agent, text)
    return { id, text }
  }

  removeSkill(id: string): void {
    this.library.remove(id)
    const without = (lists: Record<AgentId, string[]>) => forEachAgent((agent) => lists[agent].filter((skill) => skill !== id))
    this.saved.owned = without(this.saved.owned)
    this.saved.skills = without(this.saved.skills)
    this.save()
  }

  /** Jesion ogłasza, że coś dał gruszce: w swoim czacie i światełkiem na ekranie. */
  private announce(garden: string | null, agent: AgentId, text: string): void {
    this.gift = { id: (this.gift?.id ?? 0) + 1, garden, agent, text }
    if (garden) this.garden(garden)[TREE_ID].note(text)
    this.options.onChange()
  }

  private describeGarden(path: string): string {
    const garden = this.garden(path)
    const agents = AGENT_IDS.map((id) => {
      const { status, backlog, messages } = garden[id].getState()
      const last = messages.filter((message) => message.from === 'agent' && message.text).at(-1)?.text.slice(0, 600)
      return { gruszka: id, robi: STATUS_NAMES[status], w_kolejce: backlog, ...this.saved.brains[id], wlaczone_skille: this.saved.skills[id], ostatnia_odpowiedz: last ?? null }
    })
    const shed = this.library.skills.map(({ id, name, about }) => ({ id, nazwa: name, opis: about }))
    return JSON.stringify({ gruszki: agents, szopa: shed })
  }

  plant(): void {
    this.saved.planted = true
    this.save()
  }

  async refreshLimits(): Promise<void> {
    if (this.checking) return
    this.checking = true
    const limits = await fetchLimits(this.options.query, this.options.env, this.options.home)
    this.checking = false
    if (limits) this.setLimits(limits)
    else {
      this.limitsStatus = this.limits ? 'ready' : 'unavailable'
      this.options.onChange()
    }
  }

  dispose(): void {
    for (const agent of this.allAgents()) agent.dispose()
  }

  private allAgents(): Agent[] {
    return [...this.gardens.values()].flatMap((agents) => Object.values(agents))
  }

  private createAgent(id: SpeakerId, folder: string): Agent {
    const { query, env, onChange } = this.options
    const treeActions = {
      assign: (agent: AgentId, task: string, brain: Brain) => {
        if (agent === 'pestka' && !this.saved.planted) this.plant()
        const target = this.garden(folder)[agent]
        const busy = target.getState().status !== 'idle'
        this.setBrain(agent, brain)
        this.announce(folder, agent, `Zadanie dla: ${AGENT_NAMES[agent]} (${brainText(brain)}). ${task.length > 140 ? `${task.slice(0, 140)}...` : task}`)
        target.assign(task, brain)
        return busy ? 'Przyjęte. Gruszka zacznie po obecnym zadaniu.' : 'Przyjęte. Gruszka zaczyna.'
      },
      setSkill: (agent: AgentId, skill: string, on: boolean) => {
        const known = this.library.find(skill)
        if (!known) return 'Nie ma takiego skilla w szopie. Sprawdź stan_ogrodu.'
        if (this.saved.skills[agent].includes(skill) === on) return on ? 'Już jest włączony.' : 'Już jest wyłączony.'
        this.setSkill(agent, skill, on)
        this.announce(folder, agent, `${on ? 'Włączam' : 'Wyłączam'} skill „${known.name}”: ${AGENT_NAMES[agent]}.`)
        return 'Zrobione.'
      },
      setBrain: (agent: AgentId, brain: Brain) => {
        this.setBrain(agent, brain)
        this.announce(folder, agent, `${AGENT_NAMES[agent]} dostaje model: ${brainText(brain)}.`)
        return 'Zrobione.'
      },
      describe: () => this.describeGarden(folder)
    }
    return new Agent({
      id,
      folder,
      query,
      env,
      brain: () => this.brain(id),
      plugins: this.library.plugins,
      slots: this.slots,
      skills: () => (id === TREE_ID ? [] : this.saved.skills[id].map((skill) => this.library.qualified(skill))),
      skillName: (used) => this.library.skills.find((skill) => used === skill.id || used === this.library.qualified(skill.id))?.name,
      ...(id === TREE_ID && { tools: () => treeTools(treeActions) }),
      onChange,
      onCost: (usd) => (this.costUsd += usd),
      onLimits: (limits) => this.setLimits(limits),
      onLimitReached: (text) => {
        for (const agent of this.allAgents()) agent.haltWith(text)
        void this.refreshLimits()
      }
    })
  }

  private setLimits(limits: Limits): void {
    this.limits = limits
    this.limitsStatus = 'ready'
    this.options.onChange()
  }

  private load(): Saved {
    const fresh: Saved = {
      gardens: [], active: null, owned: forEachAgent(defaultSkills), skills: forEachAgent(defaultSkills), added: [], removed: [], planted: false,
      brains: forEachAgent((id) => DEFAULT_BRAIN[id]), hidden: []
    }
    if (!existsSync(this.options.file)) return fresh
    try {
      const data = JSON.parse(readFileSync(this.options.file, 'utf8')) as Partial<Saved>
      const gardens = (data.gardens ?? []).filter((garden) => typeof garden?.path === 'string')
      const added = (data.added ?? []).filter((skill) => typeof skill?.id === 'string' && AGENT_IDS.includes(skill.agent))
      const known = new Set([...BUILT_IN, ...added].map((skill) => skill.id))
      // Starsza wersja zapisała ten skill pod złą nazwą.
      const clean = (ids: string[] | undefined) =>
        ids?.map((id) => (id === 'react-best-practices' ? 'vercel-react-best-practices' : id)).filter((id) => known.has(id))
      const skills = forEachAgent((id) => clean(data.skills?.[id]) ?? defaultSkills(id))
      const owned = forEachAgent((id) => [...new Set([...(clean(data.owned?.[id]) ?? defaultSkills(id)), ...skills[id]])])
      return {
        gardens,
        active: gardens.find((garden) => garden.path === data.active)?.path ?? gardens[0]?.path ?? null,
        owned,
        skills,
        added,
        removed: data.removed ?? [],
        planted: data.planted === true,
        brains: forEachAgent((id) => {
          const brain = data.brains?.[id]
          return brain && MODELS.includes(brain.model) && EFFORTS.includes(brain.effort) ? brain : DEFAULT_BRAIN[id]
        }),
        hidden: (data.hidden ?? []).filter((path) => typeof path === 'string')
      }
    } catch {
      return fresh // uszkodzony plik ustawień nie może zablokować startu
    }
  }

  private save(): void {
    this.saved.added = this.library.added
    this.saved.removed = this.library.removed
    const temporary = `${this.options.file}.tmp`
    writeFileSync(temporary, JSON.stringify(this.saved, null, 2))
    renameSync(temporary, this.options.file)
    this.options.onChange()
  }
}
