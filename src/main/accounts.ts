import { execFile, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { Account, Accounts } from '../shared/types'
import { t } from '../shared/i18n.ts'

/** Program dołączony do SDK: to samo logowanie, z którego korzystają gruszki. */
const CLAUDE = join(import.meta.dirname, `../../node_modules/@anthropic-ai/claude-agent-sdk-win32-${process.arch}/claude.exe`)
const GH_DEFAULT = join(process.env['ProgramFiles'] ?? 'C:\\Program Files', 'GitHub CLI', 'gh.exe')

function run(file: string, args: string[], env: NodeJS.ProcessEnv): Promise<{ ok: boolean; out: string }> {
  return new Promise((resolve) => {
    execFile(file, args, { env, windowsHide: true, timeout: 20_000 }, (error, stdout, stderr) => resolve({ ok: !error, out: `${stdout}\n${stderr}` }))
  })
}

/** Zaraz po instalacji gh nie ma go jeszcze w PATH działającej aplikacji, więc zaglądamy też do zwykłego miejsca. */
export const ghPath = () => (existsSync(GH_DEFAULT) ? GH_DEFAULT : 'gh')

async function claudeAccount(env: NodeJS.ProcessEnv): Promise<Account> {
  const { out } = await run(CLAUDE, ['auth', 'status', '--json'], env)
  try {
    const info = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)) as { loggedIn?: boolean; email?: string; subscriptionType?: string }
    if (info.loggedIn) return { connected: true, name: info.email ?? '', detail: info.subscriptionType ? `plan ${info.subscriptionType}` : t`bez planu` }
  } catch {
    // brak odpowiedzi znaczy to samo, co brak logowania
  }
  return { connected: false, name: '', detail: '' }
}

async function githubAccount(env: NodeJS.ProcessEnv): Promise<Account> {
  const { ok, out } = await run(ghPath(), ['auth', 'status', '--active', '--hostname', 'github.com'], env)
  return ok ? { connected: true, name: /account (\S+)/.exec(out)?.[1] ?? '', detail: '' } : { connected: false, name: '', detail: '' }
}

/** Roblox i Vercel mają własne pliki: roblox.ts i vercel.ts. */
type Terminal = Omit<Accounts, 'roblox' | 'vercel'>

export async function readAccounts(env: NodeJS.ProcessEnv): Promise<Terminal> {
  const [claude, github] = await Promise.all([claudeAccount(env), githubAccount(env)])
  return { claude, github }
}

/** Komenda, którą zobaczy użytkownik w oknie terminala. */
export async function loginCommand(id: keyof Terminal, env: NodeJS.ProcessEnv): Promise<string> {
  if (id === 'claude') return `"${CLAUDE}" auth login --claudeai`
  const login = 'auth login --hostname github.com --git-protocol https --web'
  const installed = (await run(ghPath(), ['--version'], env)).ok
  return installed ? `"${ghPath()}" ${login}` : `winget install --id GitHub.cli -e --source winget && "${GH_DEFAULT}" ${login}`
}

/** Otwiera oficjalne logowanie w osobnym oknie. Aplikacja nie widzi haseł ani tokenów. */
export async function connectAccount(id: keyof Terminal, env: NodeJS.ProcessEnv): Promise<void> {
  openTerminal(await loginCommand(id, env), env)
}

export function openTerminal(command: string, env: NodeJS.ProcessEnv): void {
  const child = spawn('cmd.exe', ['/d', '/s', '/c', `"start "Logowanie" cmd.exe /d /s /c "${command} & pause""`], {
    env,
    windowsVerbatimArguments: true,
    windowsHide: true,
    stdio: 'ignore'
  })
  child.on('error', (error) => console.error(error))
}
