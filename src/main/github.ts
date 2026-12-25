import type { Offer, Repo } from '../shared/types'
import { t } from '../shared/i18n.ts'

/** Najpopularniejsze repozytoria ze skillami. Reszta przez wyszukiwarkę. */
const POPULAR = [
  'obra/superpowers', 'anthropics/skills', 'Leonxlnx/taste-skill', 'pbakaus/impeccable', 'addyosmani/agent-skills',
  'coreyhaines31/marketingskills', 'obsidianmd/obsidian-skills', 'vercel-labs/agent-skills'
]
const MAX_SKILLS = 80
const MAX_FILES = 80
const MAX_FILE = 512 * 1024
const MAX_TOTAL = 2 * 1024 * 1024
const SCRIPT = /\.(sh|bash|ps1|bat|cmd|exe|py|js|mjs|cjs|ts|rb|pl)$/i

/** Błąd, którego treść można pokazać użytkownikowi. */
export class Friendly extends Error {}

interface Blob {
  path: string
  mode: string
  type: string
  size?: number
}

interface Tree {
  sha: string
  blobs: Blob[]
}

const trees = new Map<string, Promise<Tree>>()

async function get(url: string, accept = 'application/vnd.github+json'): Promise<Response> {
  let response: Response
  try {
    response = await fetch(url, {
      headers: { accept, 'user-agent': 'agent-garden' },
      signal: AbortSignal.timeout(20_000)
    })
  } catch {
    throw new Friendly(t`Nie mogę połączyć się z GitHubem. Sprawdź internet.`)
  }
  if (response.status === 403 || response.status === 429) {
    throw new Friendly(t`GitHub prosi o przerwę, bo było za dużo pytań. Spróbuj za kilkanaście minut.`)
  }
  if (response.status === 404) throw new Friendly(t`Nie ma takiego publicznego repozytorium.`)
  if (!response.ok) throw new Friendly(t`GitHub odpowiedział błędem ${response.status}.`)
  return response
}

/** Rozpoznaje "właściciel/nazwa" i link do GitHuba. */
export function parseRepo(input: string): string | null {
  const match = /^(?:https?:\/\/)?(?:www\.)?(?:github\.com\/)?([\w-]+)\/([\w.-]+?)(?:\.git)?(?:[/?#].*)?$/.exec(input.trim())
  return match && !/^\.+$/.test(match[2]) ? `${match[1]}/${match[2]}` : null
}

export async function searchRepos(query: string): Promise<Repo[]> {
  const text = query.trim().slice(0, 100)
  const repo = parseRepo(text)
  const q = !text ? POPULAR.map((name) => `repo:${name}`).join(' ') : repo ? `repo:${repo}` : `${text} skills in:name,description,topics`
  const response = await get(`https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=stars&per_page=8`).catch((error) => {
    throw error instanceof Friendly && error.message.includes('422') ? new Friendly(t`Nie ma takiego publicznego repozytorium.`) : error
  })
  const data = (await response.json()) as {
    items: Array<{ full_name: string; description: string | null; stargazers_count: number; license: { spdx_id: string } | null }>
  }
  return data.items.map((item) => ({
    name: item.full_name,
    about: (item.description ?? '').slice(0, 200),
    stars: item.stargazers_count,
    license: item.license && item.license.spdx_id !== 'NOASSERTION' ? item.license.spdx_id : null
  }))
}

function loadTree(repo: string): Promise<Tree> {
  let tree = trees.get(repo)
  if (!tree) {
    tree = (async () => {
      // Wersja zostaje przypięta, więc pobierasz dokładnie to, co widać na liście.
      const sha = (await (await get(`https://api.github.com/repos/${repo}/commits/HEAD`, 'application/vnd.github.sha')).text()).trim()
      if (!/^[0-9a-f]{40}$/.test(sha)) throw new Friendly(t`GitHub zwrócił coś dziwnego. Spróbuj ponownie.`)
      const data = (await (await get(`https://api.github.com/repos/${repo}/git/trees/${sha}?recursive=1`)).json()) as { tree: Blob[] }
      return { sha, blobs: data.tree.filter((entry) => entry.type === 'blob') }
    })()
    trees.set(repo, tree)
    tree.catch(() => trees.delete(repo))
  }
  return tree
}

async function raw(repo: string, sha: string, path: string): Promise<Uint8Array> {
  const response = await get(`https://raw.githubusercontent.com/${repo}/${sha}/${path.split('/').map(encodeURIComponent).join('/')}`, '*/*')
  const bytes = new Uint8Array(await response.arrayBuffer())
  if (bytes.length > MAX_FILE) throw new Friendly(t`Plik w tym skillu jest za duży.`)
  return bytes
}

/** Wykonuje zadania po kilka naraz. */
async function pooled<T, R>(items: T[], limit: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = []
  let next = 0
  const run = async () => {
    while (next < items.length) {
      const index = next++
      results[index] = await work(items[index])
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run))
  return results
}

const folderOf = (path: string) => path.slice(0, Math.max(0, path.lastIndexOf('/')))
const filesIn = (tree: Tree, folder: string) =>
  tree.blobs.filter((blob) => blob.path.startsWith(`${folder}/`) && blob.mode !== '120000')

/** Czyta nazwę i opis z nagłówka SKILL.md. */
export function readHeader(text: string): { name: string; about: string; body: string } {
  const match = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[^\n]*\n?/.exec(text)
  const lines = match ? match[1].split(/\r?\n/) : []
  const field = (key: string): string => {
    const at = lines.findIndex((line) => line.startsWith(`${key}:`))
    if (at < 0) return ''
    let value = lines[at].slice(key.length + 1).trim()
    const more: string[] = []
    for (let i = at + 1; i < lines.length && /^(\s|$)/.test(lines[i]); i++) more.push(lines[i].trim())
    if (/^[|>][+-]?\d*$/.test(value)) value = ''
    value = [value, ...more].filter(Boolean).join(' ')
    if (/^".*"$/.test(value)) return value.slice(1, -1).replace(/\\(["\\])/g, '$1')
    return /^'.*'$/.test(value) ? value.slice(1, -1).replaceAll("''", "'") : value
  }
  return { name: field('name'), about: field('description'), body: match ? text.slice(match[0].length) : text }
}

/**
 * Zostawia z nagłówka tylko nazwę i opis. Znikają haki i ciche zezwolenia, które mogłyby
 * uruchamiać coś bez pytania. Rozbraja też komendy wykonywane przy wczytywaniu.
 */
export function disarm(text: string, name: string): string {
  const { about, body } = readHeader(text)
  const safeBody = body.replace(/!(?=`)/g, '! ').replace(/^(\s*(?:```+|~~~+))\s*!/gm, '$1')
  return `---\nname: ${JSON.stringify(name)}\ndescription: ${JSON.stringify(about.slice(0, 1000))}\n---\n${safeBody}`
}

export async function listOffers(repo: string, installed: (repo: string, path: string) => string | null): Promise<Offer[]> {
  const tree = await loadTree(repo)
  const seen = new Set<string>()
  const found = tree.blobs
    .filter((blob) => /(^|\/)SKILL\.md$/.test(blob.path) && blob.path.includes('/') && blob.mode !== '120000')
    // Kopie w ukrytych folderach idą na koniec i odpadają jako powtórki. Skill wewnątrz innego skilla to jego część.
    .sort((a, b) => Number(/(^|\/)\./.test(a.path)) - Number(/(^|\/)\./.test(b.path)) || a.path.length - b.path.length)
    .filter(({ path }) => {
      const folder = folderOf(path)
      const name = folder.slice(folder.lastIndexOf('/') + 1)
      const nested = [...seen].some((other) => folder.startsWith(`${other}/`))
      if (nested || [...seen].some((other) => other.endsWith(`/${name}`) || other === name)) return false
      seen.add(folder)
      return true
    })
    .slice(0, MAX_SKILLS)
  if (!found.length) throw new Friendly(t`W tym repozytorium nie ma skilli (plików SKILL.md).`)
  const offers = await pooled(found, 8, async (blob): Promise<Offer> => {
    const folder = folderOf(blob.path)
    const header = readHeader(new TextDecoder().decode(await raw(repo, tree.sha, blob.path)))
    const files = filesIn(tree, folder)
    return {
      repo,
      path: folder,
      name: header.name || folder.slice(folder.lastIndexOf('/') + 1),
      about: header.about.slice(0, 400),
      files: files.length,
      scripts: files.filter((file) => SCRIPT.test(file.path)).length,
      installed: installed(repo, folder)
    }
  })
  return offers.sort((a, b) => a.name.localeCompare(b.name))
}

export interface Download {
  name: string
  about: string
  sha: string
  files: Array<{ path: string; bytes: Uint8Array }>
}

/** Pobiera cały folder skilla do pamięci. Na dysk trafia dopiero komplet sprawdzonych plików. */
export async function downloadSkill(repo: string, folder: string, id: string): Promise<Download> {
  const tree = await loadTree(repo)
  const files = filesIn(tree, folder)
  const main = files.find((file) => file.path === `${folder}/SKILL.md`)
  if (!main) throw new Friendly(t`Ten skill zniknął z repozytorium.`)
  const total = files.reduce((sum, file) => sum + (file.size ?? 0), 0)
  if (files.length > MAX_FILES || total > MAX_TOTAL) {
    throw new Friendly(t`Ten skill jest za duży: ${files.length} plików, ${(total / 1024 / 1024).toFixed(1)} MB. Największy dozwolony ma 80 plików i 2 MB.`)
  }
  const header = readHeader(new TextDecoder().decode(await raw(repo, tree.sha, main.path)))
  const loaded = await pooled(files, 8, async (file) => {
    const path = file.path.slice(folder.length + 1)
    // Tylko zwykłe nazwy: żadnego wychodzenia z folderu ani specjalnych nazw Windows.
    const safe = path.split('/').every((part) => /^[\w@+()[\]][\w .@+()[\]-]*$/.test(part) && !/[. ]$/.test(part) && !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(part))
    if (!safe) return null
    const bytes = await raw(repo, tree.sha, file.path)
    if (!/(^|\/)SKILL\.md$/i.test(path)) return { path, bytes }
    const own = path.split('/').at(-2) ?? id
    return { path, bytes: new TextEncoder().encode(disarm(new TextDecoder().decode(bytes), own)) }
  })
  return { name: header.name || id, about: header.about, sha: tree.sha, files: loaded.filter((file) => file !== null) }
}
