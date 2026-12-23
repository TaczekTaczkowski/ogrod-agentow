import { appendFileSync, existsSync } from 'node:fs'
import type { ChatMessage } from '../shared/types'

const FROM: Record<Exclude<ChatMessage['from'], 'agent'>, string> = { me: 'Ty', tree: 'Jesion', god: 'Gruszko BÓG', note: 'Aplikacja', error: 'Problem' }

/** Dopisuje rozmowy do jednego pliku tekstowego. Aplikacja czyta go tylko raz, żeby odzyskać rozmowy sprzed wersji z pamięcią. */
export class Journal {
  private readonly file: string

  constructor(file: string) {
    this.file = file
  }

  add(place: string, who: string, message: ChatMessage): void {
    const when = new Date().toLocaleString('pl-PL', { dateStyle: 'short', timeStyle: 'medium' })
    const author = message.from === 'agent' ? who : FROM[message.from]
    try {
      const start = existsSync(this.file) ? '' : '# Rozmowy z ogrodu agentów\n'
      appendFileSync(this.file, `${start}\n## ${when} | ${place} | rozmowa: ${who}\n\n**${author}:** ${message.text.trim()}\n`, 'utf8')
    } catch (error) {
      console.error('Zapis rozmowy:', error) // brak zapisu nie może zatrzymać pracy
    }
  }
}
