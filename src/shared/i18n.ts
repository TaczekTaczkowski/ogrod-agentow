import { EN } from './en.ts'

/** Teksty w kodzie są po polsku. Angielskie odpowiedniki leżą w en.ts, pod polskim tekstem jako kluczem. */
export const LANGUAGES = ['pl', 'en'] as const
export type Language = (typeof LANGUAGES)[number]
export const LANGUAGE_NAMES: Record<Language, string> = { pl: 'Polski', en: 'English' }

export const readLanguage = (value: unknown): Language => LANGUAGES.find((known) => known === value) ?? 'pl'

// Ekran zna język od pierwszej chwili, bo podaje go preload. Proces główny ustawia go po wczytaniu ustawień.
let language: Language = readLanguage((globalThis as { garden?: { language?: unknown } }).garden?.language)

export const currentLanguage = (): Language => language
export const setLanguage = (next: Language): void => void (language = next)
/** Do dat, godzin i liczb. */
export const locale = (): string => (language === 'en' ? 'en-GB' : 'pl-PL')

const fill = (text: string, values: unknown[]): string => text.replace(/\{(\d+)\}/g, (hole, index) => (Number(index) in values ? String(values[Number(index)]) : hole))
const keyOf = (parts: TemplateStringsArray): string => parts.reduce((all, part, index) => `${all}{${index - 1}}${part}`)

/** Tekst w wybranym języku: t`Plik ${name} zniknął`. Bez tłumaczenia zostaje polski. */
export function t(parts: TemplateStringsArray, ...values: unknown[]): string {
  const key = keyOf(parts)
  return fill((language === 'en' && EN[key]) || key, values)
}

/** Oznacza stały tekst, który powstaje przed wyborem języka. Tłumaczy go dopiero tr(). */
export const m = (parts: TemplateStringsArray): string => parts[0]
export const tr = (text: string): string => (language === 'en' && EN[text]) || text

/** Polecenia dla agentów zostają po polsku, zmienia się tylko język, w którym mają pisać. */
export const forAgent = (text: string): string =>
  language === 'pl' ? text : text.replace(/po polsku/g, 'po angielsku').replace(/polską/g, 'angielską').replace(/polski/g, 'angielski').replace(/polszczyzną/g, 'angielszczyzną')
