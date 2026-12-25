import { createSdkMcpServer, tool, type McpSdkServerConfigWithInstance, type McpServerStatus, type Query, type SDKUserMessage } from '@anthropic-ai/claude-agent-sdk'
import { z } from 'zod'
import { GOOGLE_IDS, type Ask, type Doc, type GoogleId, type GoogleLinks, type Mail, type Meeting, type Office } from '../shared/types.ts'
import type { QueryFn } from './agent.ts'
import { forAgent, t } from '../shared/i18n.ts'

export const OFFICE = 'biuro'
/** Tu użytkownik łączy Google. Logowanie prowadzi Google, a aplikacja nie widzi hasła ani tokenów. */
export const CONNECTORS_PAGE = 'https://claude.ai/customize/connectors'

/** Tylko te usługi z konta Claude są dla bożka. Wszystkie inne są dla niego zamknięte. */
const GOOGLE = /^claude\.ai (Gmail|Google (?:Drive|Calendar|Docs|Sheets|Slides))$/
const NAMES: Record<GoogleId, string> = { gmail: 'claude.ai Gmail', drive: 'claude.ai Google Drive', calendar: 'claude.ai Google Calendar' }
const READING = /^(?:(?:search|list|get|read|fetch)(?:_|$)|suggest_time$)/

const toolPrefix = (server: string) => `mcp__${server.replace(/[^a-zA-Z0-9_-]/g, '_')}`

export interface Services {
  links: GoogleLinks
  /** Narzędzia, które tylko czytają. */
  reading: Set<string>
  /** Obce serwery, których bożek nie dostaje. */
  blocked: string[]
}

const isGoogle = (server: Pick<McpServerStatus, 'name' | 'source'>) => server.source === 'claudeai' && GOOGLE.test(server.name)

/** Czytanie musi tak się nazywać i nie może być oznaczone inaczej. W razie wątpliwości pytamy użytkownika. */
export function toServices(servers: McpServerStatus[]): Services {
  const google = servers.filter(isGoogle)
  const reading = google.flatMap(({ name, tools = [] }) => {
    const marked = tools.some((item) => item.annotations?.readOnly)
    return tools
      .filter((item) => READING.test(item.name) && !item.annotations?.destructive && (!marked || item.annotations?.readOnly))
      .map((item) => `${toolPrefix(name)}__${item.name}`)
  })
  const link = (id: GoogleId) => google.find((server) => server.name === NAMES[id])?.status ?? 'missing'
  return {
    links: Object.fromEntries(GOOGLE_IDS.map((id) => [id, link(id)])) as GoogleLinks,
    reading: new Set(reading),
    blocked: servers.filter((server) => !isGoogle(server) && server.source !== 'sdk').map((server) => toolPrefix(server.name))
  }
}

/** Lista usług dochodzi chwilę po starcie, więc czekamy, aż się ustali. */
export async function waitForServices(query: Query, signal: AbortSignal, seconds = 15): Promise<Services> {
  const until = Date.now() + seconds * 1000
  for (;;) {
    const servers = await query.mcpServerStatus()
    const outside = servers.filter((server) => server.source !== 'sdk')
    if ((outside.length && outside.every((server) => server.status !== 'pending')) || Date.now() > until || signal.aborted) return toServices(servers)
    await new Promise((resolve) => setTimeout(resolve, 700))
  }
}

/** Sprawdza połączenie z Google bez wiadomości do Claude, więc nie zużywa limitu. */
export async function fetchServices(query: QueryFn, env: NodeJS.ProcessEnv, cwd: string): Promise<Services | null> {
  const abort = new AbortController()
  const timeout = setTimeout(() => abort.abort(), 40_000)
  async function* silence(): AsyncGenerator<SDKUserMessage> {
    await new Promise<void>((resolve) => abort.signal.addEventListener('abort', () => resolve()))
  }
  try {
    return await waitForServices(query({ prompt: silence(), options: { cwd, env, abortController: abort, tools: [], settingSources: [], persistSession: false } }), abort.signal)
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
    abort.abort()
  }
}

const LINKS = ['docs.google.com', 'drive.google.com', 'calendar.google.com', 'meet.google.com']

/** Link do pliku, wydarzenia albo spotkania otwieramy tylko wtedy, gdy naprawdę prowadzi do Google. */
export function googleLink(value: string): string | null {
  try {
    const url = new URL(value)
    const google = LINKS.includes(url.hostname) || (url.hostname === 'www.google.com' && url.pathname.startsWith('/calendar/'))
    return url.protocol === 'https:' && google && !url.username ? url.href : null
  } catch {
    return null
  }
}

export interface OfficeActions {
  showMails: (mails: Mail[]) => string
  showDocs: (docs: Doc[]) => string
  markReplied: (id: string) => string
  showMeetings: (meetings: Meeting[]) => string
}

/** Własne narzędzia bożka tylko wyświetlają coś na ekranie w biurze. */
export function officeTools(actions: OfficeActions): McpSdkServerConfigWithInstance {
  const reply = (text: string) => ({ content: [{ type: 'text' as const, text }] })
  return createSdkMcpServer({
    name: OFFICE,
    version: '1.0.0',
    alwaysLoad: true,
    tools: [
      tool(
        'pokaz_maile',
        'Wyświetla podsumowanie maili na dużym ekranie w biurze. Zastępuje poprzednią listę.',
        {
          maile: z.array(
            z.object({
              id: z.string().min(1).max(200).describe('Identyfikator wątku z Gmaila, przepisany dokładnie'),
              od: z.string().max(200).describe('Nazwa i adres nadawcy'),
              temat: z.string().max(300),
              kiedy: z.string().max(60).describe('Krótko, np. dziś 9:14 albo 12 maja'),
              streszczenie: z.string().max(700).describe(forAgent('Jedno lub dwa zdania po polsku: o co chodzi i czego ktoś chce')),
              wazne: z.boolean().describe('true, gdy ktoś czeka na odpowiedź albo zbliża się termin')
            })
          ).max(25)
        },
        async ({ maile }) => reply(actions.showMails(maile.map(({ id, od, temat, kiedy, streszczenie, wazne }) => ({ id, from: od, subject: temat, when: kiedy, summary: streszczenie, important: wazne, replied: false }))))
      ),
      tool(
        'pokaz_pliki',
        'Wyświetla na dużym ekranie w biurze listę arkuszy i dokumentów. Zastępuje poprzednią listę.',
        {
          pliki: z.array(
            z.object({
              nazwa: z.string().max(300),
              rodzaj: z.enum(['arkusz', 'dokument', 'prezentacja', 'inny']),
              opis: z.string().max(500).describe('Co jest w środku albo kiedy był zmieniany'),
              link: z.string().max(500).describe('Adres pliku na docs.google.com albo drive.google.com')
            })
          ).max(25)
        },
        async ({ pliki }) => reply(actions.showDocs(pliki.map(({ nazwa, rodzaj, opis, link }) => ({ name: nazwa, kind: rodzaj, about: opis, link: googleLink(link) }))))
      ),
      tool(
        'pokaz_kalendarz',
        'Wyświetla wydarzenia z kalendarza na dużym ekranie w biurze. Zastępuje poprzednią listę.',
        {
          wydarzenia: z.array(
            z.object({
              id: z.string().min(1).max(1100).describe('Identyfikator wydarzenia z Kalendarza, przepisany dokładnie'),
              tytul: z.string().max(300),
              dzien: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe('Dzień rozpoczęcia, RRRR-MM-DD'),
              godziny: z.string().max(60).describe('Np. 14:00-15:00 albo cały dzień, w strefie czasowej użytkownika'),
              miejsce: z.string().max(300).describe('Pusty tekst, gdy brak'),
              opis: z.string().max(500).describe('Krótko: z kim i o czym. Pusty tekst, gdy brak'),
              zaproszenie: z.boolean().describe('true, gdy to zaproszenie, na które użytkownik jeszcze nie odpowiedział'),
              link: z.string().max(1000).describe('Adres wydarzenia w Kalendarzu Google. Pusty tekst, gdy brak'),
              spotkanie: z.string().max(500).describe('Adres Google Meet. Pusty tekst, gdy brak')
            })
          ).max(60)
        },
        async ({ wydarzenia }) =>
          reply(
            actions.showMeetings(
              wydarzenia.map(({ id, tytul, dzien, godziny, miejsce, opis, zaproszenie, link, spotkanie }) => ({
                id, title: tytul, day: dzien, time: godziny, place: miejsce, about: opis, invite: zaproszenie, link: googleLink(link), meet: googleLink(spotkanie)
              }))
            )
          )
      ),
      tool('oznacz_odpisane', 'Oznacza mail na ekranie jako załatwiony. Użyj po wysłaniu odpowiedzi.', { id: z.string().max(200) }, async ({ id }) => reply(actions.markReplied(id)))
    ]
  })
}

function action(tool: string, calendar: boolean): string {
  if (calendar) {
    if (/^create/.test(tool)) return t`Chce dodać wydarzenie do kalendarza:`
    if (/^update/.test(tool)) return t`Chce zmienić wydarzenie w kalendarzu:`
    if (/^delete/.test(tool)) return t`Chce usunąć wydarzenie z kalendarza:`
    if (/^respond/.test(tool)) return t`Chce odpowiedzieć na zaproszenie:`
  }
  if (/send|reply|forward/.test(tool)) return t`Chce wysłać maila:`
  if (/draft/.test(tool)) return t`Chce zapisać szkic maila:`
  if (/delete|trash|spam/.test(tool)) return t`Chce coś usunąć:`
  return t`Chce coś zmienić na Twoim koncie Google:`
}

/** Co bożek może: czyta bez pytania, a o każdą zmianę prosi, pokazując pełną treść. */
export function judgeOffice(tool: string, input: Record<string, unknown>, server: { name: string; source: string } | undefined, services: Services, desk: Pick<Office, 'mails' | 'meetings'>): 'allow' | { deny: string } | Omit<Ask, 'id'> {
  if (tool === 'ToolSearch') return 'allow'
  if (server?.source === 'sdk' && tool.startsWith(`mcp__${OFFICE}__`)) return 'allow'
  if (!server || !isGoogle(server) || !tool.startsWith(`${toolPrefix(server.name)}__`)) return { deny: 'W biurze działają tylko połączone usługi Google.' }
  if (services.reading.has(tool)) return 'allow'
  const name = tool.slice(toolPrefix(server.name).length + 2)
  const fields = Object.entries(input).map(([key, value]) => {
    const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2)
    return text.length > 60 || text.includes('\n') ? `${key}:\n${text}` : `${key}: ${text}`
  })
  const about = desk.mails?.find((mail) => Object.values(input).includes(mail.id))
  const meeting = desk.meetings?.find((other) => Object.values(input).includes(other.id))
  const context = [
    ...(about ? [`\nDotyczy maila (według bożka): ${about.subject}, od: ${about.from}`] : []),
    ...(meeting ? [`\nDotyczy wydarzenia (według bożka): ${meeting.title}, ${meeting.day}, ${meeting.time}`] : [])
  ]
  return { question: action(name, server.name === NAMES.calendar), detail: [`${server.name.replace('claude.ai ', '')}: ${name}`, ...fields, ...context].join('\n') }
}
