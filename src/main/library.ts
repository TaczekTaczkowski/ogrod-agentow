import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { BUILT_IN } from '../shared/skills.ts'
import type { Skill } from '../shared/types'
import { downloadSkill, Friendly } from './github.ts'
import { t, tr } from '../shared/i18n.ts'

const inLanguage = (skill: Skill): Skill => ({ ...skill, name: tr(skill.name), about: tr(skill.about) })

export interface SavedSkill extends Skill {
  path: string
  sha: string
}

/** Szopa: skille wbudowane w aplikację i pobrane w Galaktyce. */
export class Library {
  /** Folder wtyczki z pobranymi skillami. */
  readonly folder: string
  private readonly builtInFolder: string
  added: SavedSkill[]
  removed: string[]
  /** Nazwy skilli, które właśnie się pobierają. */
  private pending = new Set<string>()

  constructor(builtInFolder: string, folder: string, added: SavedSkill[], removed: string[]) {
    this.builtInFolder = builtInFolder
    this.folder = folder
    this.added = added
    this.removed = removed
    mkdirSync(join(folder, '.claude-plugin'), { recursive: true })
    mkdirSync(join(folder, 'skills'), { recursive: true })
    writeFileSync(
      join(folder, '.claude-plugin', 'plugin.json'),
      JSON.stringify({ name: 'galaktyka', version: '1.0.0', description: 'Skille dodane w Galaktyce' })
    )
  }

  get plugins(): string[] {
    return [this.builtInFolder, this.folder]
  }

  get skills(): Skill[] {
    return [
      ...BUILT_IN.filter((skill) => !this.removed.includes(skill.id)).map(inLanguage),
      ...this.added.map(({ id, name, about, source, agent, added }) => ({ id, name, about, source, agent, added }))
    ]
  }

  find(id: string): Skill | undefined {
    return this.skills.find((skill) => skill.id === id)
  }

  /** Pełna nazwa dla SDK. */
  qualified(id: string): string {
    return `${this.added.some((skill) => skill.id === id) ? 'galaktyka' : 'ogrod'}:${id}`
  }

  private builtInAt(repo: string, path: string): Skill | undefined {
    const folder = path.slice(path.lastIndexOf('/') + 1)
    return BUILT_IN.find((skill) => skill.source === repo && (skill.id === folder || skill.id === `vercel-${folder}`))
  }

  installedId(repo: string, path: string): string | null {
    const builtIn = this.builtInAt(repo, path)
    if (builtIn) return this.removed.includes(builtIn.id) ? null : builtIn.id
    return this.added.find((skill) => skill.source === repo && skill.path === path)?.id ?? null
  }

  /** Przywraca skill, który jest w aplikacji od początku. */
  restore(repo: string, path: string): Skill | null {
    const builtIn = this.builtInAt(repo, path)
    if (!builtIn || !this.removed.includes(builtIn.id)) return null
    this.removed = this.removed.filter((id) => id !== builtIn.id)
    return inLanguage(builtIn)
  }

  async download(repo: string, path: string): Promise<Omit<SavedSkill, 'agent'>> {
    const clean = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    const base = clean(path.slice(path.lastIndexOf('/') + 1)).slice(0, 40)
    const taken = (id: string) => this.pending.has(id) || this.added.some((skill) => skill.id === id) || BUILT_IN.some((skill) => skill.id === id)
    let id = taken(base) || !base ? `${base}-${clean(repo.split('/')[0])}`.replace(/^-/, '').slice(0, 60) : base
    for (let n = 2; taken(id); n++) id = `${id.replace(/-\d+$/, '')}-${n}`
    this.pending.add(id)
    try {
      return await this.fetchTo(id, repo, path)
    } catch (error) {
      this.pending.delete(id)
      throw error
    }
  }

  private async fetchTo(id: string, repo: string, path: string): Promise<Omit<SavedSkill, 'agent'>> {
    const skill = await downloadSkill(repo, path, id)
    // Najpierw komplet obok, potem jedno przeniesienie. Przerwane pobieranie nie zostawi połowy skilla.
    const target = this.place(id)
    const temporary = join(this.folder, `pobieranie-${id}`)
    try {
      rmSync(temporary, { recursive: true, force: true })
      for (const file of skill.files) {
        const path = join(temporary, ...file.path.split('/'))
        mkdirSync(dirname(path), { recursive: true })
        writeFileSync(path, file.bytes)
      }
      rmSync(target, { recursive: true, force: true })
      renameSync(temporary, target)
    } catch {
      rmSync(temporary, { recursive: true, force: true })
      throw new Friendly(t`Nie udało się zapisać skilla na dysku.`)
    }
    return { id, name: skill.name, about: skill.about, source: repo, added: true, path, sha: skill.sha }
  }

  add(skill: SavedSkill): void {
    this.added = [...this.added, skill]
    this.pending.delete(skill.id)
  }

  remove(id: string): void {
    if (this.added.some((skill) => skill.id === id)) {
      rmSync(this.place(id), { recursive: true, force: true })
      this.added = this.added.filter((skill) => skill.id !== id)
    } else if (BUILT_IN.some((skill) => skill.id === id) && !this.removed.includes(id)) this.removed = [...this.removed, id]
  }

  private place(id: string): string {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) throw new Friendly(t`Zła nazwa skilla.`)
    return join(this.folder, 'skills', id)
  }
}
