import { existsSync, rmSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { getSessionInfo, query } from '@anthropic-ai/claude-agent-sdk'
import { app, BrowserWindow, clipboard, dialog, globalShortcut, ipcMain, Menu, nativeImage, Notification, screen, shell, type IpcMainInvokeEvent, type NativeImage } from 'electron'
import { AGENT_IDS, BLOCKBENCH_PLUGIN, CALENDAR_DAYS, GOD_ID, GOD_MODES, MEETING_WISHES, OFFICE_ID, STUDIO_JOBS, TREE_ID, UPLOADS, WORLDS, isRead, type ActorId, type AgentId, type Area, type Brief, type Layout, type Notice, type OpenTarget, type Perch, type PublishPlan, type Result, type StudioStatus, type World, type Upload } from '../shared/types'
import type { PackSource } from '../shared/packs'
import { connectAccount, openTerminal, readAccounts } from './accounts'
import { Roblox } from './roblox'
import { blockbenchStatus } from './blockbench'
import { photo } from './photo'
import { studioStatus } from './studio'
import type { Incoming } from './uploads'
import { Vercel } from './vercel'
import { planOnlyEnv } from './env'
import { Friendly } from './github'
import { Keeper } from './keeper'
import { Look } from './look'
import { Music } from './music'
import { CONNECTORS_PAGE, googleLink } from './office'
import { Packs } from './packs'
import { Pal } from './pal'
import { currentLanguage, readLanguage, t } from '../shared/i18n'


// Usuwamy klucze także z samej aplikacji, zanim cokolwiek ruszy.
const env = planOnlyEnv(process.env)
for (const name of Object.keys(process.env)) if (!(name in env)) delete process.env[name]

let win: BrowserWindow | null = null
let office: BrowserWindow | null = null
/** Osobne okno rozmowy. */
let talk: BrowserWindow | null = null
/** Gdzie w oknie biura stoi bożek. */
let stand = { x: 0, y: 0, scale: 1 }
/** Biuro wczytało się od nowa, a bożek już w nim jest. */
let landAgain = false
let timer: NodeJS.Timeout | null = null

const icons = new Map<string, NativeImage>()
/** Bez tego Windows mógłby zgubić powiadomienie, zanim ktoś je kliknie. */
const shown = new Set<Notification>()

const APP_ID = 'ogrod.agentow'
const startMenu = (name: string) => join(app.getPath('appData'), 'Microsoft/Windows/Start Menu/Programs', name)

/** Skrót w menu Start: z niego Windows bierze nazwę i ikonę powiadomień. */
function nameNotices(): void {
  const root = join(import.meta.dirname, '../..')
  const file = startMenu('Ogród agentów.lnk')
  const target = process.execPath
  const args = `"${root}"`
  try {
    if (existsSync(file)) {
      const old = shell.readShortcutLink(file)
      if (old.target.toLowerCase() === target.toLowerCase() && old.args === args) return
    }
    shell.writeShortcutLink(file, { target, args, cwd: root, icon: join(root, 'ikona/ogrod.ico'), iconIndex: 0, appUserModelId: APP_ID })
  } catch (error) {
    console.error('Skrót powiadomień:', error)
  }
}

/** Electron dokłada przy powiadomieniu własny skrót, który otwiera puste okno. Usuwamy tylko ten do naszej kopii Electrona. */
function dropSpareShortcut(): void {
  const file = startMenu('Electron.lnk')
  try {
    if (!existsSync(file)) return
    const { target, args } = shell.readShortcutLink(file)
    if (target.toLowerCase() === process.execPath.toLowerCase() && !args) rmSync(file)
  } catch (error) {
    console.error('Skrót powiadomień:', error)
  }
}

/** Miejsce, które ma się otworzyć, gdy okno skończy się ładować. */
let target: OpenTarget | null = null

/** Kiedy powstały pliki aplikacji. */
function buildTime(): number {
  try {
    return statSync(join(import.meta.dirname, '../renderer/index.html')).mtimeMs
  } catch {
    return 0 // właśnie powstaje nowa wersja
  }
}
const startedWith = buildTime()

/** Po aktualizacji stara kopia nie umie wczytać nowych ekranów, więc uruchamia się od nowa. */
function renew(): boolean {
  const now = buildTime()
  if (!app.isReady() || process.env['ELECTRON_RENDERER_URL'] || !now || now === startedWith) return false
  const { gardens, god, bozek } = keeper.getState()
  if (god.status !== 'idle' || bozek.status !== 'idle' || gardens.some((garden) => garden.working > 0)) {
    const choice = dialog.showMessageBoxSync({
      type: 'question',
      title: t`Ogród agentów`,
      message: t`Jest nowa wersja aplikacji, ale ktoś jeszcze pracuje.`,
      detail: t`Uruchomienie nowej wersji przerwie tę pracę.`,
      buttons: [t`Uruchom nową wersję`, t`Poczekaj`],
      defaultId: 1,
      cancelId: 1
    })
    if (choice === 1) return true
  }
  app.relaunch()
  app.quit()
  return true
}

/** Pokazuje aplikację, a w razie potrzeby otwiera ją na nowo. */
function openApp(place: OpenTarget | null): void {
  if (renew()) return
  if (!win || win.isDestroyed()) {
    target = place
    createWindow()
    return
  }
  if (win.isMinimized()) win.restore()
  win.show()
  win.focus()
  if (place) win.webContents.send('notice:open', place)
}

/** Wiadomości przynosi bożek. Gdy jest schowany, a okno nie jest na wierzchu, robi to Windows. */
function showNotice(notice: Notice): void {
  if (win?.isFocused() || (notice.who === OFFICE_ID && office?.isFocused())) return
  const now = keeper.getState()
  if (isRead(notice, now.talk, now.active)) return
  if (notice.kind === 'ask') win?.flashFrame(true)
  if (pal.window || !Notification.isSupported()) return
  const icon = icons.get(notice.who === TREE_ID ? `${notice.who}-${notice.theme}` : notice.who)
  const toast = new Notification({ title: notice.title, body: notice.text, ...(icon && { icon }) })
  shown.add(toast)
  toast.on('show', dropSpareShortcut)
  toast.on('close', () => shown.delete(toast))
  toast.on('failed', (_event, error) => console.error('Powiadomienie:', error))
  toast.on('click', () => {
    shown.delete(toast)
    if (notice.who === OFFICE_ID) openOffice()
    else openApp(notice)
  })
  toast.show()
}

/** Tu leżą projekty: każdy podfolder to jeden ogród. */
const ROOT = resolve(process.env['OGROD_FOLDER'] || 'C:\\CLAUDEGARDEN')

const keeper = new Keeper({
  root: ROOT,
  query,
  env,
  skillbox: join(import.meta.dirname, '../../skillbox'),
  galaxy: join(app.getPath('userData'), 'galaktyka'),
  file: join(app.getPath('userData'), 'ogrod.json'),
  home: app.getPath('home'),
  journal: join(app.getPath('userData'), 'rozmowy.md'),
  memory: join(app.getPath('userData'), 'pamiec'),
  hasSession: async (id) => !!(await getSessionInfo(id)),
  onNotice: showNotice,
  inOffice: () => office?.isFocused() || (!!talk?.isFocused() && keeper.getState().talk?.who === OFFICE_ID),
  // Tekst przychodzi po kawałku, więc ekran odświeżamy najwyżej co 40 ms.
  onChange: () => {
    timer ??= setTimeout(() => {
      timer = null
      const state = keeper.getState()
      for (const window of [win, pal.window, office, talk]) if (window && !window.isDestroyed()) window.webContents.send('garden:state', state)
    }, 40)
  }
})

/** Paczki grafik. Każde otwarte okno od razu zakłada nową. */
const packs = new Packs(join(app.getPath('userData'), 'paczki'), join(import.meta.dirname, '../../paczki'), join(app.getPath('userData'), 'paczka.json'), (pack) => {
  for (const window of [win, pal.window, office, talk, look.window]) if (window && !window.isDestroyed()) window.webContents.send('packs:worn', pack)
})

const ROBLOX_APPS = 'https://create.roblox.com/dashboard/credentials?activeTab=OAuthTab'
const roblox = new Roblox(join(app.getPath('userData'), 'roblox.json'), (url) => shell.openExternal(url))

const vercel = new Vercel(env, join(app.getPath('userData'), 'narzedzia'))

const music = new Music(env, (on) => keeper.setMusic(on))

type Rules = Record<string, (...args: unknown[]) => boolean>
const askedBy = (who: 'god' | 'bozek', askId: unknown) => keeper.getState()[who].asks.some((ask) => ask.id === askId)

/** Okienko bożka: rozmowa z nim i z Gruszko BOGIEM oraz otwieranie okien. */
const PAL_CAN: Rules = {
  'packs:current': () => true,
  'garden:get': () => true,
  'garden:send': (id) => id === GOD_ID || id === OFFICE_ID,
  'garden:stop': (id) => id === GOD_ID || id === OFFICE_ID,
  'garden:new-talk': (id) => id === GOD_ID || id === OFFICE_ID,
  'garden:answer': (askId) => askedBy('god', askId) || askedBy('bozek', askId),
  'god:mode': () => true,
  'pal:solid': () => true,
  'pal:open': () => true,
  'pal:landed': () => true,
  'pal:gone': () => true,
  'pal:wide': () => true,
  'pal:perch': () => true,
  'ui:sizes': () => true,
  'talk:open': (id) => id === GOD_ID || id === OFFICE_ID,
  'office:open': () => true,
  'look:open': () => true
}

/** Okno ze zdjęciem ekranu: tylko obejrzeć, wysłać albo zamknąć. */
const LOOK_CAN: Rules = Object.fromEntries(['garden:get', 'packs:current', 'look:image', 'look:ready', 'look:send', 'look:close'].map((name) => [name, () => true]))

/** Okno biura: tylko bożek i jego poczta. */
const OFFICE_CAN: Rules = {
  'packs:current': () => true,
  'garden:get': () => true,
  'garden:send': (id) => id === OFFICE_ID,
  'garden:stop': (id) => id === OFFICE_ID,
  'garden:new-talk': (id) => id === OFFICE_ID,
  'garden:answer': (askId) => askedBy('bozek', askId),
  'pal:open': () => true,
  'accounts:connect': (id) => id === 'google',
  'ui:sizes': () => true,
  'talk:open': (id) => id === OFFICE_ID,
  ...Object.fromEntries(['ready', 'google', 'mail', 'reply', 'read', 'ignore', 'docs', 'link', 'calendar', 'meeting-add', 'meeting'].map((name) => [`office:${name}`, () => true]))
}

/** Osobne okno rozmowy: pisanie z każdą postacią i odpowiadanie na jej prośby. */
const TALK_CAN: Rules = {
  ...Object.fromEntries(['garden:get', 'packs:current', 'garden:send', 'garden:stop', 'garden:new-talk', 'garden:answer', 'god:mode', 'talk:turn', 'talk:close'].map((name) => [name, () => true])),
  'accounts:connect': (id) => id === 'claude'
}

function handle(channel: string, action: (...args: unknown[]) => unknown): void {
  ipcMain.handle(channel, (event: IpcMainInvokeEvent, ...args: unknown[]) => {
    const from = (window: BrowserWindow | null) => !!window && !window.isDestroyed() && event.senderFrame === window.webContents.mainFrame
    if (!from(win) && !(from(pal.window) && PAL_CAN[channel]?.(...args)) && !(from(office) && OFFICE_CAN[channel]?.(...args)) && !(from(talk) && TALK_CAN[channel]?.(...args)) && !(from(look.window) && LOOK_CAN[channel]?.(...args))) throw new Error('Nieznany nadawca')
    return action(...args)
  })
}

const text = (value: unknown): string => {
  if (typeof value !== 'string') throw new Error('Oczekiwano tekstu')
  return value
}
const agentId = (value: unknown): AgentId => {
  const id = AGENT_IDS.find((known) => known === value)
  if (!id) throw new Error('Nieznana gruszka')
  return id
}

const readWorld = (value: unknown): World => {
  const world = WORLDS.find((known) => known === value)
  if (!world) throw new Error('Nieznana planeta')
  return world
}

const readBrief = (value: unknown): Brief | null => {
  if (value === null || value === undefined) return null
  const { kind, what, who, first } = value as Record<keyof Brief, unknown>
  const line = (part: unknown, most: number) => text(part).trim().slice(0, most)
  const brief = { kind: line(kind, 60), what: line(what, 600), who: line(who, 300), first: line(first, 600) }
  return brief.what ? brief : null
}

const readUploads = (value: unknown): Incoming[] => {
  if (value === undefined) return []
  if (!Array.isArray(value) || !value.every((file) => typeof file?.name === 'string' && file.data instanceof Uint8Array)) throw new Error('Złe załączniki')
  const files = value as Upload[]
  if (files.length > UPLOADS.count || files.some((file) => file.data.length > UPLOADS.size) || files.reduce((sum, file) => sum + file.data.length, 0) > UPLOADS.total) throw new Friendly(t`Za dużo plików naraz. Wyślij je w kilku wiadomościach.`)
  return files.map(({ name, data }) => {
    const bytes = Buffer.from(data)
    return { name, data: bytes, picture: photo(bytes) }
  })
}

const readArea = (value: unknown): Area | null => {
  if (value === null) return null
  const { x, y, w, h } = value as Area
  if (![x, y, w, h].every((part) => typeof part === 'number' && part >= 0 && part <= 1) || x + w > 1.001 || y + h > 1.001) throw new Error('Zły fragment')
  return { x, y, w, h }
}

const actorId = (value: unknown): ActorId => (value === TREE_ID || value === GOD_ID || value === OFFICE_ID ? value : agentId(value))
const repoName = (value: unknown): string => {
  const repo = text(value)
  if (!/^[\w-]+\/[\w.-]+$/.test(repo)) throw new Error('Zła nazwa repozytorium')
  return repo
}

/** Zamienia błąd na zdanie, które można pokazać na ekranie. */
async function attempt<T>(action: () => Promise<T> | T): Promise<Result<T>> {
  try {
    return { ok: true, value: await action() }
  } catch (error) {
    if (!(error instanceof Friendly)) console.error(error)
    return { ok: false, error: error instanceof Friendly ? error.message : t`Coś poszło nie tak. Spróbuj ponownie.` }
  }
}

handle('packs:current', () => packs.current())
handle('packs:list', () => packs.list())
handle('packs:use', (id) => attempt(() => (packs.use(id === null ? null : text(id)), packs.list())))
handle('packs:import', () =>
  attempt(async () => {
    const result = await dialog.showOpenDialog(win!, { title: t`Wybierz folder paczki, czyli ten z plikiem pack.json`, buttonLabel: t`Wczytaj paczkę`, properties: ['openDirectory'] })
    if (!result.canceled && result.filePaths[0]) packs.import(result.filePaths[0])
    return packs.list()
  })
)
handle('packs:export', (source) =>
  attempt(async () => {
    shell.showItemInFolder(join(packs.export(source as PackSource), 'pack.json'))
    return packs.list()
  })
)
handle('packs:remove', (id) => attempt(async () => (await packs.remove(text(id)), packs.list())))
handle('packs:folder', () => packs.open())
handle('accounts:get', async () => {
  const [known, site] = await Promise.all([readAccounts(env), vercel.account()])
  return { ...known, vercel: site, roblox: roblox.account() }
})
handle('roblox:client', () => roblox.clientId)
handle('roblox:login', (id) => attempt(async () => (await roblox.login(text(id)), win?.show(), win?.focus(), null)))
handle('roblox:logout', () => roblox.logout())
handle('roblox:page', () => shell.openExternal(ROBLOX_APPS))
// Dwa okna pytające naraz dostają tę samą odpowiedź.
let asking: Promise<StudioStatus> | null = null
handle('roblox:studio', () => (asking ??= studioStatus().finally(() => (asking = null))))
handle('accounts:connect', (id) => {
  if (id === 'google') return shell.openExternal(CONNECTORS_PAGE)
  if (id === 'vercel') return openTerminal(vercel.loginCommand(), vercel.loginEnv)
  if (id !== 'claude' && id !== 'github') throw new Error('Nieznane konto')
  return connectAccount(id, env)
})
handle('garden:get', () => keeper.getState())
handle('garden:select', (path) => keeper.selectGarden(text(path)))
handle('garden:remove', (path) => keeper.removeGarden(text(path)))
handle('garden:send', (id, message, files) =>
  attempt(() => {
    keeper.send(actorId(id), text(message), readUploads(files))
    return null
  })
)
handle('garden:answer', (askId, answer) => keeper.answer(text(askId), typeof answer === 'number' ? answer : answer === true))
handle('garden:stop', (id) => keeper.stop(actorId(id)))
handle('garden:new-talk', (id) => keeper.newTalk(actorId(id)))
handle('god:mode', (value) => {
  const mode = GOD_MODES.find((known) => known === value)
  if (mode) keeper.setGodMode(mode)
})
// Tylko główne okno: żadna lista uprawnień innych okien tego nie zawiera.
handle('auto:set', (on) => keeper.setAutoAllow(on === true))
// Preload pyta o język, zanim ekran narysuje pierwszy tekst.
ipcMain.on('language:get', (event) => (event.returnValue = currentLanguage()))
handle('language:set', (value) => {
  if (value === currentLanguage()) return
  keeper.setLanguage(readLanguage(value))
  // Wczytany na nowo ekran ma od razu wszystkie teksty w nowym języku. Agenci pracują dalej, bo żyją w tym procesie.
  if (office) landAgain = true
  pal.stretch(false)
  for (const window of [win, pal.window, office, talk]) if (window && !window.isDestroyed()) window.webContents.reload()
})
handle('usage:set', (rules) => keeper.setUsage(rules && typeof rules === 'object' ? rules : {}))
handle('git:read', () => keeper.readGit())
handle('git:commit', (path, message) => attempt(() => keeper.commit(text(path), text(message))))
handle('git:push', (path) => attempt(() => keeper.push(text(path))))
handle('git:open', async (path) => {
  const link = await keeper.repoLink(text(path))
  if (link) await shell.openExternal(link)
})
handle('vercel:plan', (path) => attempt(() => vercel.plan(keeper.calm(text(path)))))
handle('vercel:publish', (path, seen) =>
  attempt(async () => {
    const link = await keeper.hold(text(path), (folder) => vercel.publish(folder, seen as PublishPlan))
    keeper.setSite(text(path), link)
    return link
  })
)
handle('vercel:open', async (path) => {
  const link = keeper.site(text(path))
  if (link) await shell.openExternal(link)
})
handle('look:open', () => openLook())
handle('look:image', () => look.image())
handle('look:ready', () => look.show())
handle('look:close', () => look.close())
handle('look:send', async (value, wish) => {
  const picture = await look.cut(readArea(value))
  keeper.look(picture, value !== null, text(wish))
  look.close()
  // Odpowiedź czeka tam, gdzie stoi bożek, a gdy go nie ma na pulpicie, w osobnym oknie rozmowy.
  if (pal.window && !talk && !office && !keeper.getState().visiting) pal.window.webContents.send('pal:talk')
  else openTalk(OFFICE_ID)
})
handle('office:open', () => openOffice())
handle('office:ready', (x, y, scale) => {
  if (![x, y, scale].every((value) => typeof value === 'number' && Number.isFinite(value)) || !office) return
  const first = !stand.x
  const zoom = evenZoom(office)
  stand = { x: (x as number) * zoom, y: (y as number) * zoom, scale: scale as number }
  if (!first) {
    if (landAgain) office.webContents.send('office:landed')
    landAgain = false
    return
  }
  const go = () => (pal.window ? jump(false) : office?.webContents.send('office:landed'))
  if (office.isVisible()) go()
  else office.once('show', go)
})
handle('pal:gone', () => pal.gone())
handle('pal:landed', () => {
  pal.landed()
  office?.webContents.send('office:landed')
})
handle('office:google', () => keeper.checkGoogle())
handle('office:mail', () => keeper.checkMail())
handle('office:reply', (id, hint) => keeper.replyMail(text(id), text(hint)))
handle('office:read', (id) => keeper.readMail(text(id)))
handle('office:ignore', (id) => keeper.ignoreMail(text(id)))
handle('office:docs', (what) => keeper.findDocs(text(what)))
handle('office:calendar', (value) => {
  const days = CALENDAR_DAYS.find((known) => known === value)
  if (days) keeper.checkCalendar(days)
})
handle('office:meeting-add', (wish) => keeper.addMeeting(text(wish)))
handle('office:meeting', (id, value, hint) => {
  const wish = MEETING_WISHES.find((known) => known === value)
  if (wish) keeper.changeMeeting(text(id), wish, text(hint))
})
handle('office:link', async (value) => {
  const link = googleLink(text(value))
  if (link) await shell.openExternal(link)
})
handle('pal:show', (on) => setHelper(on === true))
handle('pal:wide', (on) => pal.stretch(on === true))
handle('pal:perch', (value) => setPerch(value as Perch))
handle('ui:sizes', (value) => {
  const { chat, side } = (value ?? {}) as Partial<Layout>
  keeper.setLayout({ ...(chat && { chat }), ...(side && { side }) })
})
handle('talk:open', (who, draft) => openTalk(actorId(who), text(draft)))
handle('talk:turn', (who) => {
  const now = keeper.getState().talk
  if (now) keeper.setTalk({ ...now, who: actorId(who) })
})
handle('talk:close', () => talk?.close())
handle('pal:solid', (on) => pal.solid(on === true))
ipcMain.handle('pal:menu', (event) => {
  const from = [win, pal.window].find((window) => window && !window.isDestroyed() && event.senderFrame === window.webContents.mainFrame)
  if (!from) throw new Error('Nieznany nadawca')
  pal.menu(from)
})
handle('pal:open', (value) => {
  const place = value as Partial<Record<keyof OpenTarget, unknown>> | null
  if (!place) return openApp(null)
  const speaker = ([TREE_ID, ...AGENT_IDS] as const).find((id) => id === place.speaker)
  openApp({ garden: typeof place.garden === 'string' ? place.garden : null, ...(speaker && { speaker }) })
})
handle('notice:icons', (value) => {
  // Ekran wysyła obrazki zaraz po starcie, więc jest już gotowy do otwarcia miejsca.
  if (target) win?.webContents.send('notice:open', target)
  target = null
  for (const [name, url] of Object.entries(value as Record<string, unknown>).slice(0, 8)) {
    if (typeof url === 'string' && url.length < 200_000 && url.startsWith('data:image/png;base64,')) icons.set(name, nativeImage.createFromDataURL(url))
  }
})
handle('garden:skill', (id, skill, on) => keeper.setSkill(agentId(id), text(skill), on === true))
handle('garden:plant', () => keeper.plant())
handle('garden:limits', () => keeper.refreshLimits())
handle('galaxy:search', (query) => attempt(() => keeper.searchRepos(text(query))))
handle('galaxy:offers', (repo) => attempt(() => keeper.listOffers(repoName(repo))))
handle('galaxy:add', (repo, path) => attempt(() => keeper.addSkill(repoName(repo), text(path))))
handle('galaxy:remove', (id) =>
  attempt(() => {
    keeper.removeSkill(text(id))
    return null
  })
)
handle('blockbench:status', () => blockbenchStatus())
handle('blockbench:copy', () => clipboard.writeText(BLOCKBENCH_PLUGIN))
handle('roblox:job', (value) =>
  attempt(() => {
    const job = STUDIO_JOBS.find((known) => known === value)
    if (!job) throw new Error('Nieznana praca')
    return keeper.studioJob(job)
  })
)
handle('roblox:backup', (other) =>
  attempt(async () => {
    const garden = keeper.robloxGarden()
    let file = other === true ? null : keeper.placeFile(garden)
    if (!file) {
      const result = await dialog.showOpenDialog(win!, { title: t`Wskaż zapisany plik gry z Roblox Studio`, buttonLabel: t`Zrób kopię`, filters: [{ name: t`Gra Roblox`, extensions: ['rbxl', 'rbxlx'] }], properties: ['openFile'] })
      file = result.canceled ? null : (result.filePaths[0] ?? null)
    }
    return file && keeper.backupGame(garden, file)
  })
)
handle('garden:create', (name, world, brief) =>
  attempt(() => {
    keeper.createGarden(text(name), readWorld(world), readBrief(brief))
    return null
  })
)
handle('garden:add', async (world) => {
  const result = await dialog.showOpenDialog(win!, {
    title: t`Wybierz folder projektu na nowy ogród`,
    ...(existsSync(ROOT) && { defaultPath: ROOT }),
    buttonLabel: t`Załóż ogród`,
    properties: ['openDirectory', 'createDirectory']
  })
  return attempt(() => {
    if (result.canceled || !result.filePaths[0]) return false
    keeper.addGarden(result.filePaths[0], readWorld(world))
    return true
  })
})

const webPreferences = {
  preload: join(import.meta.dirname, '../preload/index.js'),
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: true
}

/** Piksel gry to 1,6 piksela CSS. Przy skali ekranu innej niż 125% powiększenie wyrównuje go do pełnych pikseli. */
function evenZoom(window: BrowserWindow): number {
  const size = 1.6 * screen.getDisplayMatching(window.getBounds()).scaleFactor
  return Math.max(1, Math.round(size)) / size
}

function load(window: BrowserWindow, hash = ''): void {
  const align = () => !window.isDestroyed() && window.webContents.setZoomFactor(evenZoom(window))
  window.webContents.on('did-finish-load', align)
  screen.on('display-metrics-changed', align)
  window.on('moved', align)
  window.once('closed', () => screen.off('display-metrics-changed', align))
  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (!app.isPackaged && devUrl) void window.loadURL(`${devUrl}#${hash}`)
  else void window.loadFile(join(import.meta.dirname, '../renderer/index.html'), { hash })
}

let settling: NodeJS.Timeout | null = null
/** Bożek jest tam, gdzie użytkownik: w biurze, na ekranie aplikacji albo na pulpicie. Chwila zwłoki, żeby nie biegał przy każdym mignięciu okna. */
function settle(delay = 350): void {
  if (settling) clearTimeout(settling)
  settling = setTimeout(() => {
    settling = null
    // Spojrzenie na ekran to chwila: bożek nie przebiega przez nie między oknami.
    if (look.window) return
    const now = keeper.getState()
    const open = now.helper && !office && !!win && !win.isDestroyed() && !win.isMinimized()
    // Zerknięcie do osobnego okna rozmowy nie wygania go z aplikacji.
    keeper.setVisiting(open && (win!.isFocused() || (now.visiting && !!talk?.isFocused())))
  }, delay)
}

function setHelper(on: boolean): void {
  keeper.setHelper(on)
  settle(0)
  if (on) {
    pal.show()
    music.start()
  } else {
    pal.close()
    music.stop()
  }
}

/** Stawia bożka w wybranym miejscu. Bez miejsca: znowu mieszka w rogu i spaceruje. */
function setPerch(perch: Perch | null): void {
  keeper.setLayout({ perch })
  pal.stretch(false)
}

/** Rozmowa w osobnym oknie, które można dowolnie powiększyć i przesunąć. */
function openTalk(who: ActorId, draft = ''): void {
  if (!talk && renew()) return
  if (talk) {
    keeper.setTalk({ who, draft: '', focused: true })
    if (talk.isMinimized()) talk.restore()
    talk.show()
    talk.focus()
    return
  }
  const area = screen.getPrimaryDisplay().workAreaSize
  const current = new BrowserWindow({
    width: Math.min(keeper.talkSize.width, area.width - 40),
    height: Math.min(keeper.talkSize.height, area.height - 60),
    minWidth: 400,
    minHeight: 440,
    useContentSize: true,
    show: false,
    title: t`Rozmowa`,
    icon: join(import.meta.dirname, '../../ikona/ogrod.ico'),
    backgroundColor: '#fffaea',
    webPreferences
  })
  talk = current
  keeper.setTalk({ who, draft, focused: false })
  const look = (focused: boolean) => {
    const now = keeper.getState().talk
    if (now && now.focused !== focused) keeper.setTalk({ ...now, focused })
    settle()
  }
  current.once('ready-to-show', () => current.show())
  current.on('focus', () => look(true))
  current.on('blur', () => look(false))
  current.on('close', () => {
    if (current.isMaximized() || current.isMinimized()) return
    const [width, height] = current.getContentSize()
    keeper.setTalkSize({ width, height })
  })
  current.on('closed', () => {
    talk = null
    keeper.setTalk(null)
    settle()
  })
  current.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  current.webContents.on('will-navigate', (event) => event.preventDefault())
  load(current, 'rozmowa')
}

const pal = new Pal({ layout: () => keeper.getState().layout, setPerch, webPreferences, load: (window) => load(window, 'bozek'), openApp: () => openApp(null), openOffice, hide: () => setHelper(false), quit: () => app.quit(), openLook, lookKey: () => keeper.getState().lookKey })

const look = new Look({ webPreferences, load: (window) => load(window, 'spojrzenie'), pal: () => pal.window, onClose: () => settle() })

function openLook(): void {
  if (!look.window && renew()) return
  look.open()
}

/** Pierwszy wolny skrót. Żaden nie zabiera polskich liter spod prawego Alta. */
function bindLook(): void {
  const free = [['Control+Alt+B', 'Ctrl+Alt+B'], ['Control+Alt+Shift+B', 'Ctrl+Alt+Shift+B'], ['Control+Alt+P', 'Ctrl+Alt+P']].find(([key]) => globalShortcut.register(key, openLook))
  keeper.setLookKey(free?.[1] ?? null)
}

/** Bożek skacze z pulpitu w miejsce, w którym stoi w biurze, albo wraca. */
function jump(back: boolean): void {
  if (!office) return
  const { x, y } = office.getContentBounds()
  pal.leap(x + stand.x, y + stand.y, stand.scale, back)
}

function openOffice(): void {
  if (!office && renew()) return
  if (office) {
    if (office.isMinimized()) office.restore()
    office.show()
    office.focus()
    return
  }
  const area = screen.getPrimaryDisplay().workAreaSize
  const current = new BrowserWindow({
    width: Math.min(1440, area.width - 40),
    height: Math.min(800, area.height - 60),
    minWidth: 720,
    minHeight: 600,
    useContentSize: true,
    show: false,
    title: t`Biuro Bożka`,
    icon: join(import.meta.dirname, '../../ikona/ogrod.ico'),
    backgroundColor: '#3b2a5e',
    webPreferences
  })
  office = current
  stand = { x: 0, y: 0, scale: 1 }
  current.once('ready-to-show', () => current.show())
  current.on('close', () => stand.x && jump(true))
  current.on('closed', () => {
    office = null
    settle(1600) // najpierw doskakuje na pulpit
    keeper.setOffice(false)
  })
  current.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  current.webContents.on('will-navigate', (event) => event.preventDefault())
  keeper.setOffice(true)
  settle(0)
  load(current, 'biuro')
}

function createWindow(): void {
  win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 720,
    minHeight: 600,
    useContentSize: true,
    show: false,
    title: t`Ogród agentów`,
    icon: join(import.meta.dirname, '../../ikona/ogrod.ico'),
    backgroundColor: '#5fb4e6',
    webPreferences
  })
  const current = win

  current.once('ready-to-show', () => current.show())
  // Nowy folder w CLAUDEGARDEN pojawia się na planecie po powrocie do okna.
  current.on('blur', () => settle())
  current.on('minimize', () => settle())
  current.on('focus', () => {
    if (!settling) settle()
    keeper.scanRoot()
    packs.refresh()
    // Po zalogowaniu użytkownik wraca do okna, więc od razu sprawdzamy, czy już można pracować.
    if (keeper.getState().accountProblem) void keeper.refreshLimits()
  })
  current.on('closed', () => {
    win = null
    settle(0)
  })

  // Okno pokazuje tylko naszą aplikację: żadnych nowych okien ani obcych stron.
  current.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  current.webContents.on('will-navigate', (event) => event.preventDefault())

  load(current)
}

// Drugie kliknięcie skrótu pokazuje otwarte okno, zamiast uruchamiać drugi ogród na tych samych plikach.
if (!app.requestSingleInstanceLock()) app.exit()
app.on('second-instance', () => openApp(null))
app.setAppUserModelId(APP_ID)
// Litery bez kolorowych brzegów, bo leżą też na przezroczystych oknach.
app.commandLine.appendSwitch('disable-lcd-text')

void app.whenReady().then(() => {
  Menu.setApplicationMenu(null)
  createWindow()
  nameNotices()
  bindLook()
  if (keeper.getState().helper) {
    pal.show()
    music.start()
  }
  void keeper.refreshLimits()
  // Limity zmieniają się też przez czat i terminal, więc zaglądamy co 10 minut, a gdy ich brak, co minutę.
  let minutes = 0
  setInterval(() => {
    const due = ++minutes % 10 === 0 || keeper.getState().limitsStatus === 'unavailable'
    // W czasie pracy częściej i także w tle, żeby przerwa przyszła w porę.
    const working = minutes % 3 === 0 && keeper.watching
    if (working || (due && win?.isVisible() && !win.isMinimized())) void keeper.refreshLimits()
  }, 60_000)
})

app.on('window-all-closed', () => app.quit())
app.on('before-quit', () => keeper.dispose())
app.on('will-quit', () => music.stop())
