import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { query } from '@anthropic-ai/claude-agent-sdk'
import { app, BrowserWindow, dialog, ipcMain, Menu, type IpcMainInvokeEvent } from 'electron'
import { AGENT_IDS, TREE_ID, type AgentId, type Result, type SpeakerId } from '../shared/types'
import { connectAccount, readAccounts } from './accounts'
import { planOnlyEnv } from './env'
import { Friendly } from './github'
import { Keeper } from './keeper'

// Usuwamy klucze także z samej aplikacji, zanim cokolwiek ruszy.
const env = planOnlyEnv(process.env)
for (const name of Object.keys(process.env)) if (!(name in env)) delete process.env[name]

let win: BrowserWindow | null = null
let timer: NodeJS.Timeout | null = null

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
  // Tekst przychodzi po kawałku, więc ekran odświeżamy najwyżej co 40 ms.
  onChange: () => {
    timer ??= setTimeout(() => {
      timer = null
      if (win && !win.isDestroyed()) win.webContents.send('garden:state', keeper.getState())
    }, 40)
  }
})

function handle(channel: string, action: (...args: unknown[]) => unknown): void {
  ipcMain.handle(channel, (event: IpcMainInvokeEvent, ...args: unknown[]) => {
    if (!win || event.senderFrame !== win.webContents.mainFrame) throw new Error('Nieznany nadawca')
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

const speakerId = (value: unknown): SpeakerId => (value === TREE_ID ? TREE_ID : agentId(value))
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
    return { ok: false, error: error instanceof Friendly ? error.message : 'Coś poszło nie tak. Spróbuj ponownie.' }
  }
}

handle('accounts:get', () => readAccounts(env))
handle('accounts:connect', (id) => {
  if (id !== 'claude' && id !== 'github') throw new Error('Nieznane konto')
  return connectAccount(id, env)
})
handle('garden:get', () => keeper.getState())
handle('garden:select', (path) => keeper.selectGarden(text(path)))
handle('garden:remove', (path) => keeper.removeGarden(text(path)))
handle('garden:send', (id, message) => keeper.send(speakerId(id), text(message)))
handle('garden:answer', (askId, allow) => keeper.answer(text(askId), allow === true))
handle('garden:stop', (id) => keeper.stop(speakerId(id)))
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
handle('garden:create', (name) =>
  attempt(() => {
    keeper.createGarden(text(name))
    return null
  })
)
handle('garden:add', async () => {
  const result = await dialog.showOpenDialog(win!, {
    title: 'Wybierz folder projektu na nowy ogród',
    ...(existsSync(ROOT) && { defaultPath: ROOT }),
    buttonLabel: 'Załóż ogród',
    properties: ['openDirectory', 'createDirectory']
  })
  if (result.canceled || !result.filePaths[0]) return false
  keeper.addGarden(result.filePaths[0])
  return true
})

function createWindow(): void {
  win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 720,
    minHeight: 600,
    useContentSize: true,
    show: false,
    title: 'Ogród agentów',
    icon: join(import.meta.dirname, '../../ikona/ogrod.ico'),
    backgroundColor: '#5fb4e6',
    webPreferences: {
      preload: join(import.meta.dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })
  const current = win

  current.once('ready-to-show', () => current.show())
  // Nowy folder w CLAUDEGARDEN pojawia się na planecie po powrocie do okna.
  current.on('focus', () => keeper.scanRoot())
  current.on('closed', () => (win = null))

  // Okno pokazuje tylko naszą aplikację: żadnych nowych okien ani obcych stron.
  current.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  current.webContents.on('will-navigate', (event) => event.preventDefault())

  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (!app.isPackaged && devUrl) void current.loadURL(devUrl)
  else void current.loadFile(join(import.meta.dirname, '../renderer/index.html'))
}

// Drugie kliknięcie skrótu pokazuje otwarte okno, zamiast uruchamiać drugi ogród na tych samych plikach.
if (!app.requestSingleInstanceLock()) app.exit()
app.on('second-instance', () => {
  if (win?.isMinimized()) win.restore()
  win?.focus()
})
app.setAppUserModelId('ogrod.agentow')

void app.whenReady().then(() => {
  Menu.setApplicationMenu(null)
  createWindow()
  void keeper.refreshLimits()
  // Limity zmieniają się też przez czat i terminal, więc zaglądamy co 10 minut, a gdy ich brak, co minutę.
  let minutes = 0
  setInterval(() => {
    const due = ++minutes % 10 === 0 || keeper.getState().limitsStatus === 'unavailable'
    if (due && win?.isVisible() && !win.isMinimized()) void keeper.refreshLimits()
  }, 60_000)
})

app.on('window-all-closed', () => app.quit())
app.on('before-quit', () => keeper.dispose())
