import { execFile } from 'node:child_process'
import { appendFileSync, closeSync, existsSync, openSync, readdirSync, readFileSync, readSync } from 'node:fs'
import { basename, join, relative } from 'node:path'
import type { Account, PublishPlan } from '../shared/types.ts'
import { Friendly } from './github.ts'
import { SECRET_FILE, SECRET_TEXT } from './git.ts'
import { t } from '../shared/i18n.ts'

/** Publikowanie stron oficjalnym programem Vercela. Logowanie pilnuje on sam, aplikacja nie widzi tokenu. */

const VERSION = '69.8.0'
/** Tego program Vercela sam nie wysyła. */
const SKIPPED = new Set(['.git', '.vercel', 'node_modules', '.next', '.hg', '.svn', '.cache', '__pycache__', 'venv', '.venv'])
const MAX_FILES = 15_000

interface Out {
  code: number
  out: string
  err: string
}

export class Vercel {
  private readonly env: NodeJS.ProcessEnv
  private readonly exe: string
  private readonly tools: string

  /** tools: folder aplikacji, do którego trafia program Vercela po kliknięciu "Połącz". */
  constructor(env: NodeJS.ProcessEnv, tools: string) {
    this.tools = tools
    // Zmienne z innego projektu mogłyby skierować stronę w złe miejsce.
    const rest = Object.fromEntries(Object.entries(env).filter(([name]) => !/^VERCEL_/i.test(name)))
    this.env = { ...rest, VERCEL_TELEMETRY_DISABLED: '1', NO_COLOR: '1' }
    this.exe = join(tools, 'node_modules', '@vercel', `vc-native-win32-${process.arch}`, 'bin', 'vercel.exe')
  }

  private run(cwd: string, args: string[], timeout = 30_000): Promise<Out> {
    return new Promise((resolve) => {
      execFile(this.exe, args, { cwd, env: this.env, windowsHide: true, timeout, maxBuffer: 16 * 1024 * 1024 }, (error, out, err) =>
        resolve({ code: !error ? 0 : typeof error.code === 'number' ? error.code : -1, out, err: err || (error?.message ?? '') })
      )
    })
  }

  async account(): Promise<Account> {
    const none = { connected: false, name: '', detail: '' }
    if (!existsSync(this.exe)) return none
    const { code, out } = await this.run(this.tools, ['whoami', '--json'])
    if (code !== 0) return none
    const info = readJson(out) as { username?: string; team?: { name?: string } | null } | null
    return info?.username ? { connected: true, name: info.username, detail: info.team?.name ?? '' } : none
  }

  /** Komenda do okna terminala. Za pierwszym razem najpierw pobiera program Vercela. */
  loginCommand(): string {
    const login = `"${this.exe}" login`
    return existsSync(this.exe) ? login : `npm install --prefix "${this.tools}" --ignore-scripts --no-audit --no-fund vercel@${VERSION} && ${login}`
  }

  get loginEnv(): NodeJS.ProcessEnv {
    return this.env
  }

  /** Projekt przypisany do folderu, jeśli już tam coś publikowano. */
  private linked(path: string): string | null {
    try {
      const { projectId, projectName } = JSON.parse(readFileSync(join(path, '.vercel', 'project.json'), 'utf8')) as { projectId?: unknown; projectName?: unknown }
      return typeof projectId === 'string' ? (typeof projectName === 'string' ? projectName : basename(path)) : null
    } catch {
      return null
    }
  }

  /** Sprawdza, co i dokąd poleci. Niczego jeszcze nie wysyła ani nie zmienia. */
  async plan(path: string): Promise<PublishPlan> {
    const { connected, name: user, detail } = await this.account()
    if (!connected) throw new Friendly(t`Najpierw połącz Vercela w panelu Konta.`)
    const { files, secrets, leaked } = survey(path)
    if (!files) throw new Friendly(t`Ten ogród jest pusty. Najpierw niech gruszki zbudują stronę.`)
    if (leaked) throw new Friendly(t`W pliku ${leaked} jest coś, co wygląda na klucz albo token, więc niczego nie publikuję. Usuń go z pliku.`)
    const linked = this.linked(path)
    const project = linked ?? projectName(path)
    let exists = !!linked
    if (!linked) {
      const { code, out, err } = await this.run(this.tools, ['project', 'inspect', project, '--json', '--non-interactive'])
      if (code === 0) exists = true
      else if (!/not_found|not found|no project|was not found/i.test(out + err)) throw new Friendly(t`Vercel: ${lastLine(err || out)}`)
    }
    return { project, exists, linked: !!linked, account: [user, detail].filter(Boolean).join(' · '), files, secrets }
  }

  /** Publikuje dokładnie to, co użytkownik widział w oknie zgody. Zwraca adres strony. */
  async publish(path: string, seen: PublishPlan): Promise<string> {
    const now = await this.plan(path)
    if (JSON.stringify({ ...now, files: 0 }) !== JSON.stringify({ ...seen, files: 0 })) throw new Friendly(t`Od pytania coś się zmieniło. Kliknij „Opublikuj” jeszcze raz.`)
    this.hide(path, now.secrets)
    const target = now.linked ? [] : ['--project', now.project, ...(now.exists ? [] : ['--create-if-missing'])]
    const { code, out, err } = await this.run(path, ['deploy', '--prod', '--yes', '--non-interactive', '--json', ...target], 15 * 60_000)
    const answer = readJson(out) as Record<string, unknown> | null
    if (code !== 0) throw new Friendly(t`Vercel nie opublikował strony: ${typeof answer?.['message'] === 'string' ? answer['message'].slice(0, 300) : lastLine(err || out)}`)
    const deployment = (answer?.['deployment'] ?? answer) as Record<string, unknown> | null
    const link = [deployment?.['productionUrl'], deployment?.['url'], /https:\/\/[\w.-]+/.exec(out)?.[0]].find(isSite)
    if (!link) throw new Friendly(t`Vercel skończył, ale nie podał adresu. Zajrzyj na vercel.com.`)
    return link
  }

  /** Vercel nie czyta .gitignore, tylko .vercelignore, więc tajne pliki dopisujemy tam sami. */
  private hide(path: string, secrets: string[]): void {
    if (!secrets.length) return
    const file = join(path, '.vercelignore')
    const old = existsSync(file) ? readFileSync(file, 'utf8') : ''
    const lines = secrets.map(ignoreLine)
    // Ostatnia reguła wygrywa, więc nasze muszą być na końcu.
    if (old.trimEnd().endsWith(lines.join('\n'))) return
    appendFileSync(file, `${old && !old.endsWith('\n') ? '\n' : ''}${lines.join('\n')}\n`)
  }
}

export const isSite = (link: unknown): link is string => typeof link === 'string' && /^https:\/\/[a-z\d-]+(\.[a-z\d-]+)+\/?$/i.test(link)
const ignoreLine = (file: string) => `/${file.replace(/[\\*?[\]!# ]/g, '\\$&')}`

/** Nazwa projektu na Vercelu: małe litery, cyfry i myślniki. */
function projectName(path: string): string {
  const plain = basename(path).toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  return plain.replace(/[^a-z\d]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'ogrod'
}

/** Obrazki, filmy i czcionki bywają ogromne, a kluczy w nich nie ma. */
const MEDIA = /\.(png|jpe?g|gif|webp|avif|ico|mp4|webm|mov|mp3|wav|ogg|woff2?|ttf|otf)$/i

/** Szuka kluczy w pliku dowolnej wielkości, po kawałku. Kawałki nachodzą na siebie, żeby klucz nie zniknął na granicy. */
function leaks(file: string): boolean {
  const piece = Buffer.alloc(1024 * 1024)
  const handle = openSync(file, 'r')
  try {
    let tail = ''
    for (let size = readSync(handle, piece); size > 0; size = readSync(handle, piece)) {
      const text = tail + piece.toString('latin1', 0, size)
      if (SECRET_TEXT.test(text)) return true
      tail = text.slice(-300)
    }
    return false
  } finally {
    closeSync(handle)
  }
}

function survey(root: string): { files: number; secrets: string[]; leaked: string | null } {
  const result = { files: 0, secrets: [] as string[], leaked: null as string | null }
  const walk = (folder: string) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      if (SKIPPED.has(entry.name)) continue
      const full = join(folder, entry.name)
      const name = relative(root, full).replace(/\\/g, '/')
      if (entry.isDirectory()) walk(full)
      else if (SECRET_FILE.test(name)) result.secrets.push(name)
      else if (entry.name !== '.vercelignore') {
        if (++result.files > MAX_FILES) throw new Friendly(t`Ten folder ma za dużo plików, żeby je sprawdzić przed publikacją.`)
        if (!result.leaked && entry.isFile() && !MEDIA.test(name) && leaks(full)) result.leaked = name
      }
    }
  }
  walk(root)
  result.secrets.sort()
  return result
}

function readJson(text: string): unknown {
  try {
    return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))
  } catch {
    return null
  }
}

const lastLine = (text: string) => (text.trim().split('\n').filter((line) => line.trim() && !line.startsWith('Learn More')).at(-1) ?? 'nieznany błąd').slice(0, 300)
