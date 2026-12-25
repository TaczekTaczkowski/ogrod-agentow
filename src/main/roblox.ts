import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { dirname } from 'node:path'
import { z } from 'zod'
import { ROBLOX_REDIRECT, type Account } from '../shared/types.ts'
import { Friendly } from './github.ts'
import { currentLanguage, t } from '../shared/i18n.ts'

/** Oficjalne logowanie Roblox (OAuth 2.0 z PKCE). Hasło zna tylko przeglądarka, a aplikacja nie ma żadnego sekretu. */

const OAUTH = 'https://apis.roblox.com/oauth/v1'
const PATIENCE = 5 * 60_000
const User = z.object({ sub: z.string().regex(/^\d+$/), name: z.string().max(100).nullish(), preferred_username: z.string().max(100).nullish() })
const Tokens = z.object({ access_token: z.string().min(1), refresh_token: z.string().optional() })
const Saved = z.object({ clientId: z.string().regex(/^\d{5,25}$/), user: z.object({ id: z.string(), name: z.string(), username: z.string() }).nullable() })

const page = (words: string) => `<!doctype html><html lang="${currentLanguage()}"><meta charset="utf-8"><title>${t`Ogród agentów`}</title><body style="font:20px sans-serif;margin:15vh auto;max-width:480px;text-align:center"><p>${words}</p></body></html>`
const random = () => randomBytes(32).toString('base64url')

export class Roblox {
  private saved: z.infer<typeof Saved> | null = null
  private cancel: (() => void) | null = null
  private readonly file: string
  private readonly open: (url: string) => Promise<unknown>
  private readonly get: typeof fetch

  constructor(file: string, open: (url: string) => Promise<unknown>, get: typeof fetch = fetch) {
    this.file = file
    this.open = open
    this.get = get
    try {
      this.saved = Saved.parse(JSON.parse(readFileSync(file, 'utf8')))
    } catch {
      // Jeszcze nie połączono
    }
  }

  get clientId(): string {
    return this.saved?.clientId ?? ''
  }

  account(): Account {
    const user = this.saved?.user
    return user ? { connected: true, name: user.name, detail: `@${user.username}` } : { connected: false, name: '', detail: '' }
  }

  /** Zapomina konto. Zgodę można też cofnąć na stronie Roblox. */
  logout(): void {
    this.cancel?.()
    if (this.saved) this.write({ ...this.saved, user: null })
  }

  async login(input: string): Promise<void> {
    const clientId = input.trim()
    if (!/^\d{5,25}$/.test(clientId)) throw new Friendly(t`Client ID to sama długa liczba ze strony Roblox. Nie wklejaj tu sekretu ani hasła.`)
    this.cancel?.()
    const [verifier, state] = [random(), random()]
    const code = await this.waitForCode(state, () => {
      const url = new URL(`${OAUTH}/authorize`)
      url.search = new URLSearchParams({
        client_id: clientId, redirect_uri: ROBLOX_REDIRECT, scope: 'openid profile', response_type: 'code', state,
        code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', prompt: 'select_account consent'
      }).toString()
      return this.open(url.toString())
    })
    const tokens = Tokens.parse(await this.post('token', { grant_type: 'authorization_code', code, code_verifier: verifier, client_id: clientId }))
    const answer = await this.get(`${OAUTH}/userinfo`, { headers: { Authorization: `Bearer ${tokens.access_token}` }, signal: AbortSignal.timeout(20_000) })
    if (!answer.ok) throw new Friendly(t`Roblox nie podał nazwy konta. Spróbuj jeszcze raz.`)
    const user = User.parse(await answer.json())
    // Potrzebna była tylko nazwa konta, więc klucz od razu oddajemy, zamiast trzymać go na dysku.
    if (tokens.refresh_token) await this.post('token/revoke', { token: tokens.refresh_token, client_id: clientId }).catch(() => {})
    const username = user.preferred_username ?? user.sub
    this.write({ clientId, user: { id: user.sub, name: user.name ?? username, username } })
  }

  private async post(path: string, body: Record<string, string>): Promise<unknown> {
    const answer = await this.get(`${OAUTH}/${path}`, { method: 'POST', body: new URLSearchParams(body), signal: AbortSignal.timeout(20_000) })
    if (!answer.ok) throw new Friendly(t`Roblox odrzucił logowanie (${answer.status}). Sprawdź Client ID i adres powrotu na stronie Roblox.`)
    const words = await answer.text()
    return words ? JSON.parse(words) : null
  }

  /** Przeglądarka wraca z kodem na ten komputer. Słuchamy tylko tutaj i tylko do jednej odpowiedzi. */
  private waitForCode(state: string, start: () => Promise<unknown>): Promise<string> {
    return new Promise((resolve, reject) => {
      const back = new URL(ROBLOX_REDIRECT)
      let server: Server | null = null
      const end = (act: () => void) => {
        clearTimeout(timer)
        if (this.cancel === cancel) this.cancel = null
        server?.close()
        server = null
        act()
      }
      const cancel = () => end(() => reject(new Friendly(t`Logowanie przerwane.`)))
      const timer = setTimeout(() => end(() => reject(new Friendly(t`Minęło 5 minut bez logowania. Spróbuj jeszcze raz.`))), PATIENCE)
      this.cancel = cancel
      server = createServer((request, response) => {
        const url = new URL(request.url ?? '/', back)
        const say = (status: number, words: string) => response.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', Connection: 'close' }).end(page(words))
        // Obca strona nie zna stanu, więc nie podstawi swojego kodu.
        if (request.method !== 'GET' || url.pathname !== back.pathname || url.searchParams.get('state') !== state) return void say(404, t`Tu nic nie ma.`)
        const code = url.searchParams.get('code')
        say(200, code ? t`Gotowe! Możesz zamknąć tę kartę i wrócić do ogrodu.` : t`Konto nie zostało połączone. Możesz wrócić do ogrodu.`)
        end(() => (code ? resolve(code) : reject(new Friendly(t`Na stronie Roblox nie wyrażono zgody.`))))
      })
      server.on('error', () => end(() => reject(new Friendly(t`Inny program zajmuje port ${back.port}. Zamknij go i spróbuj jeszcze raz.`))))
      server.listen(Number(back.port), '127.0.0.1', () => void start().catch(() => end(() => reject(new Friendly(t`Nie udało się otworzyć przeglądarki.`)))))
    })
  }

  private write(saved: z.infer<typeof Saved>): void {
    this.saved = saved
    mkdirSync(dirname(this.file), { recursive: true })
    writeFileSync(this.file, JSON.stringify(saved, null, 2))
  }
}
