import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ActorId, ChatMessage } from '../shared/types'

/** Tyle ostatnich wiadomości wraca na ekran po ponownym uruchomieniu. */
const KEEP = 100
const LONGEST = 20_000

export interface Remembered {
  /** Rozmowa w historii SDK. Null: trzeba ją przypomnieć słowami. */
  session: string | null
  messages: Array<Pick<ChatMessage, 'from' | 'text'>>
  /** Zadanie, które trwało w chwili zapisu, i te, które czekały za nim. */
  doing: { tasks: string[]; divine: boolean } | null
  /** Dopisek do następnej wiadomości. */
  recall: string
  /** Kiedy ostatnio coś się działo. */
  at: number
  /** Następna wiadomość zaczyna nową rozmowę, bez przypominania dawnej. */
  fresh?: boolean
  /** Dotychczasowy koszt tej rozmowy według SDK. Null: nie wiadomo. */
  spent?: number | null
}

/** Krótka notatka, z którą gruszka zaczyna nową rozmowę zamiast całej dawnej historii. */
export interface ProjectNote {
  /** Stałe ustalenia, które zapisał Jesion. */
  facts: string
  done: Array<{ who: string; task: string; result: string; at: number }>
}

/** Tyle ostatnich zadań zostaje w notatce. */
const NOTE_TASKS = 6
const brief = (text: string, max: number) => {
  const line = text.replace(/\s+/g, ' ').trim()
  return line.length > max ? `${line.slice(0, max)}...` : line
}

const FROM: ReadonlyArray<ChatMessage['from']> = ['me', 'tree', 'god', 'agent', 'note', 'error']
const AUTHORS: Record<string, ChatMessage['from']> = { Ty: 'me', Jesion: 'tree', 'Gruszko BÓG': 'god', Aplikacja: 'note', Problem: 'error' }

const cut = (messages: Remembered['messages']) =>
  messages
    .filter(({ text }) => text)
    .slice(-KEEP)
    .map(({ from, text }) => ({ from, text: text.length > LONGEST ? `${text.slice(0, LONGEST)}...` : text }))

/** Pamięć postaci: jeden mały plik na każdą postać w każdym ogrodzie. Leży tylko na tym komputerze. */
export class Memory {
  private readonly folder: string

  constructor(folder: string) {
    this.folder = folder
  }

  /** Pierwsze uruchomienie z pamięcią: nic jeszcze nie zapisano. */
  get fresh(): boolean {
    return !existsSync(this.folder)
  }

  private prefix(garden: string): string {
    return createHash('sha256').update(garden.toLowerCase()).digest('hex').slice(0, 16)
  }

  private file(garden: string, who: ActorId): string {
    return join(this.folder, `${this.prefix(garden)}-${who}.json`)
  }

  load(garden: string, who: ActorId): Remembered | null {
    try {
      const data = JSON.parse(readFileSync(this.file(garden, who), 'utf8')) as Partial<Remembered>
      const messages = (Array.isArray(data.messages) ? data.messages : []).filter((one) => FROM.includes(one?.from) && typeof one.text === 'string')
      const tasks = (Array.isArray(data.doing?.tasks) ? data.doing.tasks : []).filter((task) => typeof task === 'string')
      return {
        session: typeof data.session === 'string' ? data.session : null,
        messages: cut(messages),
        doing: tasks.length ? { tasks, divine: data.doing?.divine === true } : null,
        recall: typeof data.recall === 'string' ? data.recall : '',
        at: typeof data.at === 'number' ? data.at : 0,
        fresh: data.fresh === true,
        spent: typeof data.spent === 'number' ? data.spent : null
      }
    } catch {
      return null // brak pliku albo uszkodzony: postać zaczyna od nowa
    }
  }

  save(garden: string, who: ActorId, what: Remembered): void {
    try {
      mkdirSync(this.folder, { recursive: true })
      const file = this.file(garden, who)
      writeFileSync(`${file}.tmp`, JSON.stringify({ ...what, messages: cut(what.messages) }))
      renameSync(`${file}.tmp`, file)
    } catch (error) {
      console.error('Zapis pamięci:', error) // brak zapisu nie może zatrzymać pracy
    }
  }

  private noteFile(garden: string): string {
    return join(this.folder, `${this.prefix(garden)}-notatka.json`)
  }

  note(garden: string): ProjectNote {
    try {
      const data = JSON.parse(readFileSync(this.noteFile(garden), 'utf8')) as Partial<ProjectNote>
      return {
        facts: typeof data.facts === 'string' ? data.facts : '',
        done: (Array.isArray(data.done) ? data.done : []).filter((one) => typeof one?.who === 'string' && typeof one.task === 'string' && typeof one.result === 'string' && typeof one.at === 'number')
      }
    } catch {
      return { facts: '', done: [] }
    }
  }

  private saveNote(garden: string, note: ProjectNote): void {
    try {
      mkdirSync(this.folder, { recursive: true })
      const file = this.noteFile(garden)
      writeFileSync(`${file}.tmp`, JSON.stringify(note))
      renameSync(`${file}.tmp`, file)
    } catch (error) {
      console.error('Zapis notatki:', error)
    }
  }

  setFacts(garden: string, facts: string): void {
    this.saveNote(garden, { ...this.note(garden), facts: facts.trim() })
  }

  addDone(garden: string, who: string, task: string, result: string): void {
    const note = this.note(garden)
    this.saveNote(garden, { ...note, done: [...note.done, { who, task: brief(task, 200), result: brief(result, 350), at: Date.now() }].slice(-NOTE_TASKS) })
  }

  /** Zupełnie nowy projekt nie dziedziczy wspomnień po skasowanym o tej samej nazwie. */
  forget(garden: string): void {
    try {
      for (const name of readdirSync(this.folder)) if (name.startsWith(`${this.prefix(garden)}-`)) rmSync(join(this.folder, name))
    } catch {
      // folderu z pamięcią jeszcze nie ma
    }
  }

  /** Jednorazowo odzyskuje rozmowy sprzed tej funkcji z pliku rozmów. */
  recover(journal: string, find: (place: string, who: string) => { garden: string; id: ActorId } | null): void {
    mkdirSync(this.folder, { recursive: true })
    let text: string
    try {
      text = readFileSync(journal, 'utf8').replace(/\r\n/g, '\n')
    } catch {
      return
    }
    const heads = [...text.matchAll(/^## (\d[^|\n]*) \| ([^|\n]+) \| rozmowa: ([^|\n]+)\n\n\*\*([^*\n]+):\*\* /gm)]
    const found = new Map<string, { garden: string; id: ActorId; messages: Remembered['messages']; at: number }>()
    heads.forEach((head, index) => {
      const [, when, place, who, author] = head
      const actor = find(place, who)
      const from = author === who ? 'agent' : AUTHORS[author]
      if (!actor || !from) return
      const words = text.slice(head.index + head[0].length, heads[index + 1]?.index).trim()
      const key = this.file(actor.garden, actor.id)
      const one = found.get(key) ?? { ...actor, messages: [], at: 0 }
      one.messages.push({ from, text: words })
      one.at = readDate(when) || one.at
      found.set(key, one)
    })
    for (const { garden, id, messages, at } of found.values()) this.save(garden, id, { session: null, messages, doing: null, recall: '', at })
  }
}

/** Data w polskim zapisie: 22.12.2026, 21:50:03. */
function readDate(text: string): number {
  const [, day, month, year, hour, minute] = /^(\d{1,2})\.(\d{1,2})\.(\d{4}),? (\d{1,2}):(\d{2})/.exec(text) ?? []
  return year ? new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute)).getTime() : 0
}
