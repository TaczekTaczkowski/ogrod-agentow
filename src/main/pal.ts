import { BrowserWindow, Menu, screen, type WebPreferences } from 'electron'
import type { Layout, Leap, Perch } from '../shared/types'
import { t } from '../shared/i18n.ts'

// Wielokrotność 20, żeby skalowanie ekranu 125% albo 150% nie dawało ułamków piksela.
const [WIDTH, HEIGHT] = [800, 760]

interface PalOptions {
  layout: () => Layout
  setPerch: (perch: Perch | null) => void
  webPreferences: WebPreferences
  load: (window: BrowserWindow) => void
  openApp: () => void
  openOffice: () => void
  openLook: () => void
  lookKey: () => string | null
  hide: () => void
  quit: () => void
}

/** Okienko bożka: przezroczyste, zawsze na wierzchu, w rogu ekranu, przy którym stoi bożek. */
export class Pal {
  window: BrowserWindow | null = null
  /** Na czas skoku, przeciągania i zmiany rozmiaru okno zajmuje cały ekran, a potem wraca w róg. */
  private wide = false
  /** Trwa animacja znikania, potem okno się zamknie. */
  private leaving: NodeJS.Timeout | null = null

  constructor(private readonly options: PalOptions) {}

  show(): void {
    if (this.leaving && this.window) {
      clearTimeout(this.leaving)
      this.leaving = null
      this.window.webContents.send('pal:show', true)
    }
    if (this.window) return
    const window = new BrowserWindow({
      ...this.corner(),
      transparent: true,
      frame: false,
      hasShadow: false,
      resizable: false,
      maximizable: false,
      minimizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      show: false,
      title: 'Bożek',
      webPreferences: this.options.webPreferences
    })
    this.window = window
    // Dopóki kursor nie najedzie na bożka, kliknięcia trafiają do programów pod spodem.
    this.solid(false)
    // Pojawia się bez zabierania klawiatury programowi, w którym ktoś pisze.
    window.once('ready-to-show', () => window.showInactive())
    window.on('closed', () => {
      this.window = null
      this.wide = false
    })
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    window.webContents.on('will-navigate', (event) => event.preventDefault())
    screen.on('display-metrics-changed', this.place)
    screen.on('display-removed', this.place)
    window.on('closed', () => {
      screen.off('display-metrics-changed', this.place)
      screen.off('display-removed', this.place)
    })
    this.options.load(window)
  }

  /** Najpierw znika w chmurce, a dopiero potem zamyka się okno. */
  close(): void {
    if (!this.window || this.leaving) return
    this.leaving = setTimeout(() => this.gone(), 2000)
    this.window.webContents.send('pal:show', false)
  }

  gone(): void {
    if (!this.leaving) return
    clearTimeout(this.leaving)
    this.leaving = null
    this.window?.close()
  }

  solid(on: boolean): void {
    if (on) this.window?.setIgnoreMouseEvents(false)
    else this.window?.setIgnoreMouseEvents(true, { forward: true })
  }

  menu(window: BrowserWindow): void {
    const key = this.options.lookKey()
    Menu.buildFromTemplate([
      { label: t`Spójrz na ekran${key ? ` (${key})` : ''}`, click: this.options.openLook },
      { label: t`DO BIURA`, click: this.options.openOffice },
      { label: t`Otwórz ogród`, click: this.options.openApp },
      {
        label: t`Przenieś bożka`,
        submenu: [
          { label: t`Na dół, po lewej`, click: () => this.options.setPerch({ side: 'left', cloud: false, offset: 0 }) },
          { label: t`Na dół, po prawej`, click: () => this.options.setPerch({ side: 'right', cloud: false, offset: 0 }) },
          { label: t`Na lewą chmurkę`, click: () => this.options.setPerch({ side: 'left', cloud: true, offset: 0 }) },
          { label: t`Na prawą chmurkę`, click: () => this.options.setPerch({ side: 'right', cloud: true, offset: 0 }) },
          { type: 'separator' },
          { label: t`Niech spaceruje po pulpicie`, click: () => this.options.setPerch(null) }
        ]
      },
      { label: t`Schowaj bożka`, click: this.options.hide },
      { type: 'separator' },
      { label: t`Zakończ aplikację`, click: this.options.quit }
    ]).popup({ window })
  }

  /** Skok do punktu na ekranie albo z niego z powrotem. */
  leap(x: number, y: number, scale: number, back: boolean): void {
    if (!this.window) return
    this.wide = true
    this.place()
    const bounds = this.window.getBounds()
    const zoom = this.window.webContents.getZoomFactor()
    const leap: Leap = { right: (bounds.x + bounds.width - x) / zoom, bottom: (bounds.y + bounds.height - y) / zoom, scale, back }
    this.window.webContents.send('pal:leap', leap)
  }

  landed(): void {
    this.stretch(false)
  }

  /** Okno na cały ekran albo z powrotem w rogu. */
  stretch(on: boolean): void {
    this.wide = on
    this.place()
  }

  private corner(): { x: number; y: number; width: number; height: number } {
    const { x, y, width, height } = screen.getPrimaryDisplay().workArea
    if (this.wide) return { x, y, width, height }
    const { perch, chat } = this.options.layout()
    const zoom = this.window && !this.window.isDestroyed() ? this.window.webContents.getZoomFactor() : 1
    const even = (value: number) => Math.ceil(value / 20) * 20
    // Okno sięga tyle, żeby zmieścić bożka, jego spacer i okienko rozmowy.
    const across = (perch?.offset ?? 0) + (perch?.cloud ? 260 : 0) + chat.w + 60
    const w = Math.min(width, Math.max(WIDTH, even(across * zoom)))
    const h = Math.min(height, Math.max(HEIGHT, even((chat.h + (perch?.cloud ? 40 : 200)) * zoom)))
    return { x: perch?.side === 'left' ? x : x + width - w, y: perch?.cloud ? y : y + height - h, width: w, height: h }
  }

  place = (): void => this.window?.setBounds(this.corner())
}
