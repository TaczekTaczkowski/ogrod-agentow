import { createHash, randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import type { Picture } from './agent.ts'
import { Friendly } from './github.ts'
import { t } from '../shared/i18n.ts'


/** Pliki dołączone do wiadomości. Leżą w danych aplikacji, a nie w projekcie użytkownika. */

/** Plik z okna rozmowy. picture: zdjęcie gotowe do pokazania agentowi. */
export interface Incoming {
  name: string
  data: Buffer
  picture?: Picture
}

export interface Attachment {
  name: string
  path: string
  picture?: Picture
  /** Dla bożka, który nie ma narzędzi do plików: treść od razu w wiadomości. */
  pdf?: string
  text?: string
}

const DAYS = 30
const LONGEST_TEXT = 200_000

const plainText = (data: Buffer): boolean => data.length <= LONGEST_TEXT && !data.subarray(0, 8000).includes(0)

/** Nazwa bez ścieżki i znaków, których Windows nie przyjmie. */
function safeName(name: string): string {
  const clean = name.split(/[\\/]/).pop()!.replace(/[<>:"|?*\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '_').replace(/^[. ]+|[. ]+$/g, '')
  const end = extname(clean).slice(0, 12)
  const stem = clean.slice(0, clean.length - extname(clean).length).slice(0, 80)
  return `${/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(stem) ? `_${stem}` : stem || t`plik`}${end}`
}

export class Uploads {
  private readonly root: string

  constructor(root: string) {
    this.root = root
    this.clean()
  }

  /** Każda postać czyta bez pytania tylko to, co dostała sama. */
  folder(garden: string, id: string): string {
    return join(this.root, createHash('sha256').update(garden.toLowerCase()).digest('hex').slice(0, 16), id)
  }

  /** inline: postać nie otworzy pliku z dysku, więc treść musi być w wiadomości. */
  save(garden: string, id: string, files: Incoming[], inline: boolean): Attachment[] {
    if (inline) {
      const strange = files.find(({ name, data, picture }) => !picture && !/\.pdf$/i.test(name) && !plainText(data))
      if (strange) throw new Friendly(t`Bożek nie otworzy pliku „${strange.name}”. Przyjmuje zdjęcia, PDF-y i krótkie pliki tekstowe.`)
    }
    if (!files.length) return []
    const folder = join(this.folder(garden, id), randomUUID().slice(0, 8))
    try {
      mkdirSync(folder, { recursive: true })
      return files.map(({ name, data, picture }, i) => {
        const safe = safeName(name)
        const path = join(folder, existsSync(join(folder, safe)) ? `${i + 1}-${safe}` : safe)
        writeFileSync(path, data, { flag: 'wx' })
        const content = !inline || picture ? {} : /\.pdf$/i.test(name) ? { pdf: data.toString('base64') } : { text: data.toString('utf8') }
        return { name: safe, path, ...(picture && { picture }), ...content }
      })
    } catch {
      throw new Friendly(t`Nie udało się zapisać załączników. Sprawdź, czy jest miejsce na dysku.`)
    }
  }

  forget(garden: string): void {
    rmSync(join(this.folder(garden, 'x'), '..'), { recursive: true, force: true })
  }

  /** Kopie starsze niż miesiąc nie są już potrzebne. Oryginałów nie ruszamy. */
  private clean(): void {
    try {
      for (const garden of readdirSync(this.root)) {
        for (const id of readdirSync(join(this.root, garden))) {
          for (const one of readdirSync(join(this.root, garden, id))) {
            const path = join(this.root, garden, id, one)
            if (Date.now() - statSync(path).mtimeMs > DAYS * 86_400_000) rmSync(path, { recursive: true, force: true })
          }
        }
      }
    } catch {
      // Folderu jeszcze nie ma albo coś trzyma plik: spróbujemy następnym razem.
    }
  }
}
