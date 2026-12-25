import { execFile } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import type { GitInfo } from '../shared/types.ts'
import { ghPath } from './accounts.ts'
import { Friendly } from './github.ts'
import { t } from '../shared/i18n.ts'

/** Hooki i fsmonitor to komendy zapisane w repozytorium. Aplikacja nie uruchamia ich po cichu. */
const QUIET = ['-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', '-c', 'core.quotePath=false']
export const SECRET_FILE = /(^|\/)(\.env(\.(?!example$|sample$)[^/]*)?|id_(rsa|ed25519|ecdsa)|credentials\.json|[^/]+\.(pem|pfx|p12|key))$/i
export const SECRET_TEXT =
  /gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|sk-(?:ant|proj|svcacct|admin)-[\w-]{20,}|AIza[\w-]{35}|GOCSPX-[\w-]{20,}|[sr]k_live_\w{16,}|xox[abprs]-[\w-]{10,}|npm_[A-Za-z0-9]{36}|(?:AKIA|ASIA)[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----/
/** Podpis commitów, dopóki GitHub nie jest połączony. Ogólny adres z ustawień Gita bywa prywatny, więc go nie używamy. */
const NO_EMAIL = 'ogrod@localhost'

interface Out {
  ok: boolean
  out: string
  err: string
}

/** Commity i GitHub dla ogrodów. Nigdy nie nadpisuje historii na serwerze. */
export class Git {
  private readonly env: NodeJS.ProcessEnv

  constructor(env: NodeJS.ProcessEnv) {
    this.env = { ...env, GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C' }
  }

  private exec(file: string, cwd: string, args: string[]): Promise<Out> {
    return new Promise((resolve) => {
      execFile(file, args, { cwd, env: this.env, windowsHide: true, timeout: 120_000, maxBuffer: 32 * 1024 * 1024 }, (error, out, err) =>
        resolve({ ok: !error, out, err: err || (error?.message ?? '') })
      )
    })
  }

  private git(cwd: string, ...args: string[]): Promise<Out> {
    return this.exec('git', cwd, [...QUIET, ...args])
  }

  private async must(cwd: string, ...args: string[]): Promise<string> {
    const { ok, out, err } = await this.git(cwd, ...args)
    if (!ok) throw new Friendly(t`Git: ${lastLine(err)}`)
    return out
  }

  isRepo(path: string): boolean {
    return existsSync(join(path, '.git'))
  }

  /** Zmienione pliki, które jeszcze nie są w żadnym commicie. */
  async changes(path: string): Promise<string[]> {
    if (!this.isRepo(path)) return []
    const parts = (await this.must(path, 'status', '--porcelain', '-z', '-uall')).split('\0')
    const files: string[] = []
    for (let i = 0; i < parts.length; i++) {
      if (parts[i].length < 4) continue
      files.push(parts[i].slice(3))
      if (/^[RC]/.test(parts[i])) i++ // po zmianie nazwy następna jest stara nazwa
    }
    return files
  }

  async info(path: string): Promise<GitInfo> {
    const empty: GitInfo = { path, name: basename(path) || path, repo: false, branch: '', changes: 0, ahead: 0, remote: null, link: null, commits: [], error: null }
    if (!existsSync(path)) return { ...empty, error: t`Nie widzę tego folderu.` }
    if (!this.isRepo(path)) return empty
    try {
      const [changes, branch, remote, upstream, log] = await Promise.all([
        this.changes(path),
        this.git(path, 'symbolic-ref', '--short', '-q', 'HEAD'),
        this.git(path, 'remote', 'get-url', 'origin'),
        this.git(path, 'rev-list', '--count', '@{upstream}..HEAD'),
        this.git(path, 'log', '-n', '30', '--format=%h%x1f%an%x1f%cI%x1f%s%x1e')
      ])
      const ahead = upstream.ok ? upstream : await this.git(path, 'rev-list', '--count', 'HEAD')
      const slug = remote.ok ? /github\.com[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(remote.out.trim())?.[1] : undefined
      return {
        ...empty,
        repo: true,
        branch: branch.out.trim(),
        changes: changes.length,
        ahead: Number(ahead.out.trim()) || 0,
        // Adres może mieć w sobie hasło, więc na ekran trafia tylko nazwa.
        remote: remote.ok ? (slug ?? t`inny serwer`) : null,
        link: slug ? `https://github.com/${slug}` : null,
        commits: log.ok
          ? log.out.split('\x1e').map((row) => row.trim().split('\x1f')).filter((row) => row.length === 4).map(([id, author, at, text]) => ({ id, author, at, text }))
          : []
      }
    } catch (error) {
      return { ...empty, repo: true, error: error instanceof Friendly ? error.message : t`Nie udało się odczytać repozytorium.` }
    }
  }

  async diff(path: string, file?: string): Promise<string> {
    if (!this.isRepo(path)) return 'Ten ogród nie ma jeszcze repozytorium. Przeczytaj pliki.'
    const since = (await this.git(path, 'rev-parse', '--verify', '-q', 'HEAD')).ok ? ['HEAD'] : ['--cached']
    const out = await this.must(path, 'diff', '--no-ext-diff', '--no-textconv', ...since, '--', ...(file ? [`:(literal)${file}`] : []))
    const fresh = (await this.must(path, 'ls-files', '--others', '--exclude-standard')).trim()
    const text = `${out || 'Brak zmian w znanych plikach.'}${fresh ? `\n\nNowe pliki (przeczytaj je osobno):\n${fresh}` : ''}`
    return text.length > 40_000 ? `${text.slice(0, 40_000)}\n\n[ucięte: zmian jest więcej, pytaj o pojedyncze pliki]` : text
  }

  /** Zapisuje wszystkie zmiany jako jeden commit. Pliki i treści wyglądające na sekrety zatrzymują zapis. */
  async commit(path: string, message: string): Promise<string> {
    const text = message.trim()
    if (!text) throw new Friendly(t`Commit potrzebuje opisu.`)
    const first = !this.isRepo(path)
    if (first) {
      await this.must(path, 'init', '-b', 'main')
      if (!existsSync(join(path, '.gitignore'))) writeFileSync(join(path, '.gitignore'), 'node_modules\ndist\nout\n.env*\n*.pem\n*.key\n*.log\n')
    }
    const email = (await this.git(path, 'config', '--local', 'user.email')).out.trim()
    if (!email || email === NO_EMAIL) await this.setAuthor(path)
    const files = await this.changes(path)
    if (!files.length) throw new Friendly(t`Nie ma czego zapisać: wszystko jest już w commitach.`)
    if (files.some((file) => /(^|\/)node_modules\//.test(file))) throw new Friendly(t`Folder node_modules nie powinien trafić do commita. Dodaj go do .gitignore.`)
    await this.must(path, 'add', '-A')
    const [names, content] = await Promise.all([
      this.git(path, 'diff', '--cached', '--name-only', '-z', '--diff-filter=d'),
      this.git(path, 'diff', '--cached', '-U0', '--no-ext-diff', '--no-textconv')
    ])
    const secret = names.out.split('\0').find((file) => SECRET_FILE.test(file))
    const leaked = SECRET_TEXT.test(content.out)
    if (!names.ok || !content.ok || secret || leaked) {
      await this.git(path, 'reset', '-q')
      if (secret) throw new Friendly(t`Plik ${secret} wygląda na tajny, więc nic nie zapisałem. Dodaj go do .gitignore.`)
      if (leaked) throw new Friendly(t`W zmianach jest coś, co wygląda na klucz albo token, więc nic nie zapisałem. Usuń go z plików.`)
      throw new Friendly(t`Zmian jest za dużo, żeby je sprawdzić. Dodaj zbędne pliki do .gitignore.`)
    }
    await this.must(path, 'commit', '-m', text)
    const id = (await this.must(path, 'rev-parse', '--short', 'HEAD')).trim()
    return t`Zapisano commit ${id}: ${text.split('\n')[0]} (plików: ${files.length})`
  }

  /** Adres "noreply" z GitHuba, żeby prywatny e-mail nie trafił do historii. */
  private async setAuthor(path: string): Promise<void> {
    const { ok, out } = await this.exec(ghPath(), path, ['api', 'user', '--jq', '[.id, .login] | @tsv'])
    const [id, login] = out.trim().split('\t')
    if (ok && login) {
      await this.must(path, 'config', 'user.name', login)
      await this.must(path, 'config', 'user.email', `${id}+${login}@users.noreply.github.com`)
    } else {
      await this.must(path, 'config', 'user.name', 'Ogrodnik')
      await this.must(path, 'config', 'user.email', NO_EMAIL)
    }
  }

  repoName(path: string): string {
    const plain = basename(path).replace(/ł/g, 'l').replace(/Ł/g, 'L').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    return plain.replace(/[^\w.-]+/g, '-').replace(/^[-.]+|[-.]+$/g, '') || 'ogrod'
  }

  /** Zdania do okna zgody: dokąd i co poleci. */
  async describePush(path: string): Promise<string> {
    const info = await this.info(path)
    const where = info.remote ? t`Repozytorium: ${info.remote}, gałąź ${info.branch}` : t`Nowe prywatne repozytorium na Twoim GitHubie: ${this.repoName(path)}`
    const list = info.commits.slice(0, info.ahead).map((commit) => `${commit.id} ${commit.text}`)
    return t`${where}\nCommity do wysłania: ${info.ahead}\n${list.join('\n')}`
  }

  async push(path: string): Promise<string> {
    const info = await this.info(path)
    if (!info.commits.length) throw new Friendly(t`Najpierw zrób commit, żeby było co wysłać.`)
    if (!info.branch) throw new Friendly(t`To repozytorium nie jest teraz na żadnej gałęzi.`)
    if (info.remote) {
      const helper = `!'${ghPath().replace(/\\/g, '/')}' auth git-credential`
      const login = ['-c', 'credential.https://github.com.helper=', '-c', `credential.https://github.com.helper=${helper}`]
      const { ok, err } = await this.exec('git', path, [...QUIET, ...login, 'push', '-u', 'origin', `HEAD:refs/heads/${info.branch}`])
      if (!ok) throw new Friendly(/rejected|fetch first|non-fast-forward/.test(err) ? t`Na GitHubie są zmiany, których tu nie ma. Trzeba je najpierw pobrać i połączyć.` : t`Nie udało się wysłać: ${lastLine(err)}`)
      return t`Wysłano na GitHuba: ${info.remote}`
    }
    const name = this.repoName(path)
    const { ok, err } = await this.exec(ghPath(), path, ['repo', 'create', name, '--private', '--source', '.', '--remote', 'origin'])
    if (!ok) throw new Friendly(/ENOENT|auth login/.test(err) ? t`Najpierw połącz GitHuba w panelu Konta.` : t`GitHub: ${lastLine(err)}`)
    return this.push(path)
  }
}

const lastLine = (text: string) => (text.trim().split('\n').filter((line) => !line.startsWith('hint:')).at(-1) ?? t`nieznany błąd`).replace(/\/\/[^@\s/]+@/g, '//').slice(0, 300)
