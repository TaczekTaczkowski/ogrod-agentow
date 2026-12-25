import { BrowserWindow, desktopCapturer, screen, type NativeImage, type WebPreferences } from 'electron'
import type { Area } from '../shared/types'
import type { Picture } from './agent'
import { t } from '../shared/i18n.ts'

/** Dłuższy bok zdjęcia. Więcej Claude i tak by zmniejszył albo policzył drożej. */
const LONGEST = 1920
const HEAVY = 3_500_000

interface LookOptions {
  webPreferences: WebPreferences
  load: (window: BrowserWindow) => void
  /** Okno bożka, którego nie ma być na zdjęciu. */
  pal: () => BrowserWindow | null
  onClose: () => void
}

/** Spojrzenie na ekran: zdjęcie leży tylko w pamięci i znika razem z tym oknem. */
export class Look {
  window: BrowserWindow | null = null
  private shot: Promise<NativeImage> | null = null

  constructor(private readonly options: LookOptions) {}

  /** Robi zdjęcie ekranu, na którym jest kursor, i kładzie na nim okno z poleceniem. */
  open(): void {
    if (this.window) return this.close()
    const display = screen.getDisplayNearestPoint(screen.getCursorScreenPoint())
    this.shot = this.capture(display)
    const window = new BrowserWindow({
      ...display.bounds,
      frame: false,
      hasShadow: false,
      roundedCorners: false,
      resizable: false,
      maximizable: false,
      minimizable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      show: false,
      title: t`Spojrzenie bożka`,
      backgroundColor: '#113240',
      webPreferences: this.options.webPreferences
    })
    this.window = window
    window.setAlwaysOnTop(true, 'screen-saver')
    window.on('closed', () => {
      this.window = null
      this.shot = null
      this.options.onClose()
    })
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    window.webContents.on('will-navigate', (event) => event.preventDefault())
    this.shot.catch((error: unknown) => {
      console.error('Zdjęcie ekranu:', error)
      this.close()
    })
    this.options.load(window)
  }

  close(): void {
    this.window?.close()
  }

  /** Okno pokazuje się dopiero z gotowym zdjęciem, więc ekran nie mignie. */
  show(): void {
    this.window?.show()
    this.window?.focus()
  }

  async image(): Promise<Uint8Array> {
    if (!this.shot) throw new Error('Brak zdjęcia')
    return (await this.shot).toPNG()
  }

  /** Wycina zaznaczony fragment i zmniejsza go do rozsądnego rozmiaru. */
  async cut(area: Area | null): Promise<Picture> {
    if (!this.shot) throw new Error('Brak zdjęcia')
    let image = await this.shot
    const { width, height } = image.getSize()
    if (area) {
      const [x, y] = [Math.floor(area.x * width), Math.floor(area.y * height)]
      image = image.crop({ x, y, width: Math.max(1, Math.min(width - x, Math.round(area.w * width))), height: Math.max(1, Math.min(height - y, Math.round(area.h * height))) })
    }
    const size = image.getSize()
    const shrink = LONGEST / Math.max(size.width, size.height)
    if (shrink < 1) image = image.resize({ width: Math.round(size.width * shrink), height: Math.round(size.height * shrink), quality: 'best' })
    const png = image.toPNG()
    return png.length < HEAVY ? { type: 'image/png', data: png.toString('base64') } : { type: 'image/jpeg', data: image.toJPEG(88).toString('base64') }
  }

  private async capture(display: Electron.Display): Promise<NativeImage> {
    const pal = this.options.pal()
    pal?.setContentProtection(true)
    try {
      if (pal) await new Promise((resolve) => setTimeout(resolve, 60))
      const size = { width: Math.round(display.size.width * display.scaleFactor), height: Math.round(display.size.height * display.scaleFactor) }
      const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: size })
      const image = (sources.find((source) => source.display_id === String(display.id)) ?? sources[0])?.thumbnail
      if (!image || image.isEmpty()) throw new Error('Windows nie oddał obrazu ekranu')
      return image
    } finally {
      if (pal && !pal.isDestroyed()) pal.setContentProtection(false)
    }
  }
}
