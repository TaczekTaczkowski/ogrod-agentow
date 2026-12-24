import { AGENT_IDS } from '../../../shared/types'
import { MINI_H, MINI_W, miniAsh } from './ash'
import { cartFrame, drawCart } from './cart'
import { drawHalo, drawHeadphones, drawNotes, ellipse, fruit, smoke } from './idol'
import { emote } from './jobs'
import { drawPear, frameOf, type Pose } from './pear'
import { blit, box, disc, fine, INK, layer, line, noise, PX, RES, SCALE, softShadow, type Ctx } from './pixel'
import { gleam, own, sleek, stamp } from './prop'
import { density } from './skin'
import { cover, ctxAlpha, Scene } from './space'
import { drawSquirrel } from './squirrel'

const GOLD = ['#7d4c2e', '#f0a52c', '#ffcb47', '#ffe391']
const PARTY = ['#ff8f70', '#ffcb47', '#a9d65c', '#8fd6f2', '#ffd9bf']
/** Bożek ma tu tę samą wielkość co na pulpicie. */
export const STAND_SCALE = 1

/** Sekrety biura. Kolejność to kolejność złotych gruszek pod wielkim ekranem. */
export const EGGS = ['zegar', 'okno', 'portret', 'ksiega', 'drzewko', 'lampa', 'poczta', 'kaczka', 'bozek', 'kubek', 'guzik', 'taczka', 'konami'] as const
export type Egg = (typeof EGGS)[number]
interface Rect {
  x: number
  y: number
  w: number
  h: number
}
/** Co powiedzieć po kliknięciu i gdzie, w pikselach ekranu. */
export interface Poke {
  egg: Egg
  text: string
  x: number
  y: number
}

/** Układ biura w pikselach ekranu: duży ekran na ścianie i miejsce bożka za biurkiem. */
export function officeLayout(width: number, height: number) {
  const [w, h] = [width / SCALE, height / SCALE]
  const margin = w >= 200 ? 74 : w >= 150 ? 26 : 16
  const [sw, sy, sh] = [Math.min(230, w - margin), 20, h - 94]
  return {
    screen: { left: ((w - sw) / 2) * SCALE, top: sy * SCALE, width: sw * SCALE, height: sh * SCALE },
    stand: { x: (Math.round(w / 2) - 16) * SCALE, y: (h - 30) * SCALE }
  }
}

export interface OfficeMood {
  working: boolean
  asking: boolean
  talking: boolean
  letters: number
  lit: boolean
  music: boolean
}

type Hour = 'day' | 'dusk' | 'night'
const SKY: Record<Hour, string[]> = {
  day: ['#57aee0', '#8fd6f2', '#cdeffa'],
  dusk: ['#c94c3a', '#ff8f70', '#ffd9bf'],
  night: ['#113240', '#17495a', '#1f6a78']
}

const VIEW: Record<Hour, string> = { day: 'dzien', dusk: 'zmierzch', night: 'noc' }

/** Za oknem jest ta sama pora dnia co u użytkownika. Zimą zmierzcha wcześniej. */
function hourOf(date: Date): Hour {
  const winter = [10, 11, 0, 1].includes(date.getMonth())
  const [rise, dusk, dark] = winter ? [7, 15, 17] : [5, 19, 21]
  const hour = date.getHours()
  return hour < rise || hour >= dark ? 'night' : hour === rise || hour >= dusk ? 'dusk' : 'day'
}
const isXmas = (date: Date) => date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 6)

const DUCK = ['Kwa!', 'Kwa, kwa.', 'Opowiedz mi o swoim błędzie. Umiem słuchać.', 'Kwa? A włączyłeś i wyłączyłeś?', 'Kwa...', 'Ostrzegam. Jeszcze raz i zawołam mamę.']
const PATS = ['Hihi, łaskocze!', 'Pracuję! No dobrze, jeszcze raz.', 'Uważaj na aureolę.', 'Boska obsługa, prawda?']
const EYES = ['WIDZĘ CIĘ.', 'Klikasz, zamiast pracować?', 'Ładny kursor. Sam stworzyłem.']
const GUESTS = ['Patrz, latająca taczka!', 'Ktoś odleciał na balonie!', 'To nie było UFO. Zapomnij.']
const LAST = 2.4

/** Biuro bożka w chmurach: okno, regał, biurko i trzynaście sekretów. */
export class OfficeScene extends Scene {
  mood: OfficeMood = { working: false, asking: false, talking: false, letters: 0, lit: false, music: false }
  /** Znalezione sekrety. */
  found = new Set<Egg>()
  private landed = -1
  private room: HTMLCanvasElement | null = null
  private shelf: HTMLCanvasElement | null = null
  private roomKey = ''
  private spots: Partial<Record<Egg, Rect>> = {}
  private readonly began: Partial<Record<Egg, number>> = {}
  private readonly times: Partial<Record<Egg, number>> = {}
  private dark = false
  private open = false
  private slide = 0
  private guest = 0
  private won = -99
  private hot: Egg | null = null
  private mouse = { x: 0, y: 0 }
  private before = 0

  protected override forget(): void {
    this.roomKey = ''
  }

  land(): void {
    if (this.landed < 0) this.landed = performance.now() / 1000
    this.redraw()
  }

  set(mood: OfficeMood): void {
    this.mood = mood
    this.redraw()
  }

  /** Wszystkie sekrety znalezione: konfetti i korona. */
  win(): void {
    this.won = performance.now() / 1000
    this.redraw()
  }

  /** Mysz nad sceną, w pikselach ekranu. Mówi, czy jest tu coś do kliknięcia. */
  over(x: number, y: number): boolean {
    this.mouse = { x: x / SCALE, y: y / SCALE }
    this.hot = this.at(this.mouse.x, this.mouse.y)
    return this.hot !== null
  }

  private at(x: number, y: number): Egg | null {
    for (const egg of [...EGGS].reverse()) {
      const spot = this.spots[egg]
      if (spot && x >= spot.x && x < spot.x + spot.w && y >= spot.y && y < spot.y + spot.h) return egg
    }
    return null
  }

  click(x: number, y: number): Poke | null {
    const egg = this.at(x / SCALE, y / SCALE)
    return egg && this.poke(egg)
  }

  poke(egg: Egg): Poke {
    const count = (this.times[egg] = (this.times[egg] ?? 0) + 1)
    const now = performance.now() / 1000
    this.began[egg] = now
    const spot = this.spots[egg] ?? { x: this.w / 2 + 40, y: this.h - 58, w: 20, h: 10 }
    let text = ''
    if (egg === 'zegar') text = `Kuku! Jest ${new Date().toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' })}. Idealna pora na gruszkę.`
    else if (egg === 'okno') text = GUESTS[(this.guest = (count - 1) % GUESTS.length)]
    else if (egg === 'portret') text = EYES[(count - 1) % EYES.length]
    else if (egg === 'ksiega') {
      this.open = !this.open
      text = this.open ? 'Tajne przejście! Więc tu wiewiórka chowa oszczędności.' : 'Ciii. Nic tu nie było.'
    } else if (egg === 'drzewko') text = count % 3 ? 'Mini Jesion daje Ci gruszkę.' : 'Podlewaj mnie czasem.'
    else if (egg === 'lampa') {
      this.dark = !this.dark
      text = this.dark ? 'Ciemność. Widzę ciemność. I gwiazdy!' : 'I stała się jasność.'
    } else if (egg === 'poczta') text = 'Poczta lotnicza startuje!'
    else if (egg === 'kaczka') text = count % 7 ? DUCK[(count % 7) - 1] : 'KWAAA!'
    else if (egg === 'bozek') text = count % 5 ? PATS[(count % 5) - 1] : 'Karuzelaaa!'
    else if (egg === 'kubek') text = 'To nie kawa. To sok gruszkowy.'
    else if (egg === 'guzik') text = 'NIE NACISKAĆ znaczy nie naciskać! No trudno. Dyskoteka!'
    else if (egg === 'taczka') text = 'To nie ja zjadłam ten załącznik.'
    else text = 'Grawitacja ma przerwę.'
    this.redraw()
    return { egg, text, x: (spot.x + spot.w / 2) * SCALE, y: spot.y * SCALE }
  }

  /** Ile sekund temu ruszył żart. Bez animacji: nigdy. */
  private age(egg: Egg, t: number): number {
    const since = t - (this.began[egg] ?? -999)
    return this.still || since < 0 ? 999 : since
  }

  private plan() {
    const { w, h } = this
    const { screen } = officeLayout(w * SCALE, h * SCALE)
    const [x, y, sw, sh] = [screen.left, screen.top, screen.width, screen.height].map((value) => value / SCALE)
    const side = x - 5
    const floor = h - 34
    const cx = Math.round(w / 2)
    const half = Math.round(Math.min(72, w / 2 - 30))
    const rich = side >= 26
    const pane = Math.round(Math.min(44, side - 5))
    return {
      x, y, sw, sh, side, floor, cx, half, rich,
      desk: h - 31,
      window: { x: Math.round(side / 2 - pane / 2), y: 48, w: pane, h: floor - 17 - 48 },
      shelf: { x: Math.round(w - side / 2 - pane / 2), y: 48, w: pane, h: floor - 48 },
      tree: Math.round(Math.max(20, cx - half - 25)),
      cart: Math.min(cx + half + 5, w - 38)
    }
  }

  /** Pokój z obrazków paczki, z tymi samymi dziurami na okno i przejście co rysowany. */
  private paintSet(): HTMLCanvasElement | null {
    const [wall, panel, boards] = [own('biuro/sciana.png'), own('biuro/boazeria.png'), own('biuro/podloga.png')]
    if (!wall || !panel || !boards) return null
    const { w, h } = this
    const p = this.plan()
    const c = layer(w, h, RES, density())
    c.imageSmoothingEnabled = true
    c.imageSmoothingQuality = 'high'
    const from = (p.cx % 48) - 48
    // Zakładka zakrywa szwy między kafelkami
    for (let y = 0; y < p.floor; y += 48) for (let x = from; x < w; x += 48) c.drawImage(wall, x, y, 48.15, 48.15)
    for (let x = from; x < w; x += 48) c.drawImage(panel, x, p.floor - 16, 48.15, 16)
    const deep = h - p.floor
    const wide = Math.max(w, deep * 6)
    c.drawImage(boards, p.cx - wide / 2, p.floor, wide, deep)
    // Cień pod sufitem, w rogach i na styku z podłogą
    const shade = (x0: number, y0: number, x1: number, y1: number, alpha: number) => {
      const fade = c.createLinearGradient(x0, y0, x1, y1)
      fade.addColorStop(0, `rgba(3, 4, 5, ${alpha})`)
      fade.addColorStop(1, 'rgba(3, 4, 5, 0)')
      c.fillStyle = fade
      c.fillRect(0, 0, w, h)
    }
    shade(0, 0, 0, h * 0.35, 0.75)
    shade(0, 0, w * 0.16, 0, 0.6)
    shade(w, 0, w * 0.84, 0, 0.6)
    c.fillStyle = 'rgba(3, 4, 5, 0.55)'
    c.fillRect(0, p.floor - 0.4, w, 0.8)
    const rug = (p.half + 24) / 80
    stamp(c, 'biuro/dywan.png', p.cx, h - 9, { px: 80, py: 12, kx: rug, ky: 0.85 })
    if (p.rich) {
      const { x, y, w: pw, h: ph } = p.window
      const r = pw / 2
      c.save()
      c.globalCompositeOperation = 'destination-out'
      c.fillStyle = '#000000'
      c.beginPath()
      c.moveTo(x, y + ph)
      c.lineTo(x, y + r)
      c.ellipse(x + r, y + r, r, r, 0, Math.PI, Math.PI * 2)
      c.lineTo(x + pw, y + ph)
      c.fill()
      c.restore()
      // Otwór na obrazku okna: 44 na 104 jednostki, od punktu 10, 8
      if (!stamp(c, 'biuro/okno.png', x, y, { px: 10, py: 8, kx: pw / 44, ky: ph / 104 })) {
        c.strokeStyle = '#1c120c'
        c.lineWidth = 2
        c.strokeRect(x, y, pw, ph)
      }
      const s = p.shelf
      box(c, INK, s.x - 2, s.y - 3, s.w + 4, s.h + 3)
      c.clearRect(s.x, s.y, s.w, s.h)
      this.shelf = this.shelfImage(s.w, s.h)
    }
    const { x, y, sw, sh } = p
    for (const dx of [0.3, 0.7]) line(c, INK, x + sw * dx - 0.5, 0, x + sw * dx - 0.5, y - 3, 1)
    if (!this.nine(c, x - 5, y - 5, sw + 10, sh + 10)) for (const [color, grow] of [[INK, 4.4], [GOLD[1], 2.4], [INK, 0.8]] as const) box(c, color, x - grow, y - grow, sw + grow * 2, sh + grow * 2)
    return c.canvas
  }

  /** Rama z czterech rogów i powtarzanych boków, żeby pasowała do każdego okna. */
  private nine(c: Ctx, x: number, y: number, w: number, h: number): boolean {
    const image = own('biuro/rama.png')
    if (!image) return false
    const k = image.width / 40
    c.fillStyle = '#050506'
    c.fillRect(x + 4, y + 4, w - 8, h - 8)
    const part = (sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw = sw, dh = sh) => c.drawImage(image, sx * k, sy * k, sw * k, sh * k, dx, dy, dw, dh)
    const [across, down] = [Math.max(1, Math.round((w - 20) / 20)), Math.max(1, Math.round((h - 20) / 20))]
    for (let i = 0; i < across; i++) {
      const step = (w - 20) / across
      part(10, 0, 20, 10, x + 10 + i * step, y, step + 0.1)
      part(10, 30, 20, 10, x + 10 + i * step, y + h - 10, step + 0.1)
    }
    for (let i = 0; i < down; i++) {
      const step = (h - 20) / down
      part(0, 10, 10, 20, x, y + 10 + i * step, 10, step + 0.1)
      part(30, 10, 10, 20, x + w - 10, y + 10 + i * step, 10, step + 0.1)
    }
    for (const [sx, dx] of [[0, x], [30, x + w - 10]]) for (const [sy, dy] of [[0, y], [30, y + h - 10]]) part(sx, sy, 10, 10, dx, dy)
    return true
  }

  /** Regał z obrazka. Gdy ściana jest wyższa, powtarzają się dolne półki, bo złota księga jest tylko jedna. */
  private shelfImage(w: number, h: number): HTMLCanvasElement {
    const image = own('biuro/regal.png')
    if (!image) return this.paintShelf(w, h)
    const c = layer(w, h, RES, density())
    c.imageSmoothingEnabled = true
    c.imageSmoothingQuality = 'high'
    const k = w / 44
    const px = image.width / 44
    for (let y = 0; y < h; ) {
      const [top, tall] = y ? [35, 84] : [0, 119]
      c.drawImage(image, 0, top * px, image.width, tall * px, 0, y, w, tall * k + 0.1)
      y += tall * k
    }
    return c.canvas
  }

  private paintRoom(): void {
    this.room = this.paintSet()
    if (this.room) return
    const { w, h } = this
    const p = this.plan()
    const c = layer(w, h)
    // Ściana w turkusie, żeby żółty bożek dobrze się od niej odcinał
    box(c, '#2e949b', 0, 0, w, h)
    for (let y = 6; y < p.floor; y += 14) {
      for (let x = (y / 14) % 2 < 1 ? 4 : 13; x < w; x += 18) {
        disc(c, '#1f6a78', x, y + 1.6, 3, 2.4)
        disc(c, '#1f6a78', x, y - 0.6, 2, 2)
        box(c, '#1f6a78', x + PX, y - 3.4, PX, 1.2)
        box(c, '#1f6a78', x + 0.8, y - 3.8, 1.6, 0.8)
        box(c, '#56c2bd', x - 1.6, y + 0.8, PX, 1.2)
      }
    }
    // Gzyms i boazeria
    box(c, INK, 0, 0, w, 3.6)
    box(c, GOLD[1], 0, 0, w, 3.2)
    box(c, GOLD[3], 0, 1.2, w, PX)
    const low = p.floor - 15
    box(c, INK, 0, low, w, 15)
    box(c, '#7d4c2e', 0, low + 2.4, w, 12.6)
    for (let x = p.cx % 16; x < w; x += 16) {
      box(c, '#5a3422', x + 1.6, low + 4, 12.8, 9)
      box(c, '#a56c40', x + 2, low + 4.4, 12, 8.2)
      box(c, '#cc9558', x + 2, low + 4.4, 12, PX)
    }
    box(c, GOLD[2], 0, low + PX, w, 1.6)
    box(c, GOLD[3], 0, low + PX, w, PX)
    // Szachownica w perspektywie
    const deep = h - p.floor
    let row = 0
    let edge = 4
    for (let dy = 0; dy < deep; dy += PX) {
      if (dy >= edge) {
        row++
        edge += 4 + row * 2.4
      }
      const tile = 15 * (1 + dy / 26)
      for (let k = Math.floor(-p.cx / tile) - 1; k * tile < w; k++) box(c, (k + row) % 2 ? '#e6c48a' : '#cc9558', p.cx + k * tile, p.floor + dy, tile, PX)
    }
    box(c, INK, 0, p.floor - PX, w, PX * 2)
    // Dywan z frędzlami
    const rug = p.half + 22
    for (let a = 0; a < 6.28; a += 0.09) box(c, GOLD[3], p.cx + Math.cos(a) * (rug + 2.5) - 0.4, h - 9 + Math.sin(a) * 9.4 - 0.4, 0.8, 0.8)
    for (const [color, grow] of [[INK, 0], ['#c94c3a', -0.8], [GOLD[2], -4], ['#ef6a50', -5.6]] as const) ellipse(c, color, p.cx, h - 9, rug + grow, 8.6 + grow * 0.45)

    if (p.rich) {
      // Okno: rama, a w środku dziura na żywe niebo
      const { x, y, w: pw, h: ph } = p.window
      const r = pw / 2
      const arch = (color: string | null, grow: number) => {
        for (let dy = -grow; dy < ph + grow; dy += PX) {
          const bend = dy < r ? Math.sqrt(Math.max(0, (r + grow) ** 2 - (r - dy) ** 2)) : r + grow
          if (color) box(c, color, x + r - bend, y + dy, bend * 2, PX)
          else {
            const [left, wide] = [Math.round((x + r - bend) / PX) * PX, Math.round((bend * 2) / PX) * PX]
            c.clearRect(left, Math.round((y + dy) / PX) * PX, wide, PX)
          }
        }
      }
      arch(INK, 3)
      arch('#a56c40', 2.6)
      arch(GOLD[2], 1)
      arch(INK, 0.4)
      arch(null, 0)
      for (const at of [0.33, 0.67]) box(c, INK, x, y + ph * at, pw, 1.6)
      for (const at of [0.33, 0.67]) box(c, '#cc9558', x, y + ph * at + PX, pw, 0.8)
      box(c, INK, x + r - 0.8, y, 1.6, ph)
      box(c, '#cc9558', x + r - 0.4, y, 0.8, ph)
      box(c, INK, x - 4, y + ph, pw + 8, 4)
      box(c, '#e6c48a', x - 3.6, y + ph + PX, pw + 7.2, 2.8)
      box(c, '#fffaea', x - 3.6, y + ph + PX, pw + 7.2, PX)
      // Zasłony spięte złotym sznurem
      for (const s of [-1, 1]) {
        for (let dy = -4; dy < ph - 2; dy += PX) {
          const pinch = ph * 0.6
          const wide = 2.5 + 7 * Math.abs(dy - pinch) ** 1.3 / pinch ** 1.3
          const from = s < 0 ? x - 4 : x + pw + 4 - wide
          box(c, INK, from - PX, y + dy, wide + PX * 2, PX)
          box(c, '#ef6a50', from, y + dy, wide, PX)
          for (let f = 1.2; f < wide; f += 2.4) box(c, '#c94c3a', from + f, y + dy, 0.8, PX)
        }
        box(c, GOLD[2], s < 0 ? x - 4.4 : x + pw + 0.8, y + ph * 0.6 - 0.8, 3.6, 1.6)
      }
      box(c, INK, x - 7, y - 6, pw + 14, 2.4)
      box(c, GOLD[2], x - 6.6, y - 5.6, pw + 13.2, 1.6)
      for (const s of [x - 7, x + pw + 7]) {
        disc(c, INK, s, y - 4.8, 2.2)
        disc(c, GOLD[2], s, y - 4.8, 1.7)
      }
      // Wnęka, w której stoi regał
      const s = p.shelf
      box(c, INK, s.x - 2, s.y - 3, s.w + 4, s.h + 3)
      box(c, '#7d4c2e', s.x - 1.6, s.y - 2.6, s.w + 3.2, s.h + 2.6)
      box(c, GOLD[2], s.x - 3, s.y - 4, s.w + 6, 2)
      box(c, GOLD[3], s.x - 3, s.y - 4, s.w + 6, PX)
      c.clearRect(s.x, s.y, s.w, s.h)
      this.shelf = this.paintShelf(s.w, s.h)
      this.paintPortrait(c, Math.round(w - p.side / 2))
    }
    // Rama wielkiego ekranu
    const { x, y, sw, sh } = p
    for (const dx of [0.3, 0.7]) box(c, INK, x + sw * dx - 1.5, 3, 3, y - 3)
    for (const [color, grow] of [[INK, 4.4], ['#a56c40', 4], ['#cc9558', 3.2], [GOLD[1], 2.4], [GOLD[2], 1.6], [INK, 0.8]] as const) box(c, color, x - grow, y - grow, sw + grow * 2, sh + grow * 2)
    for (const [ox, oy] of [[x - 2, y - 2], [x + sw + 2, y - 2], [x - 2, y + sh + 2], [x + sw + 2, y + sh + 2]]) {
      disc(c, INK, ox, oy, 4)
      disc(c, GOLD[2], ox, oy, 3.2)
      disc(c, '#76bd4a', ox, oy, 1.8)
      box(c, '#dff0a0', ox - 1, oy - 1, 0.8, 0.8)
    }
    this.room = c.canvas
  }

  private paintPortrait(c: Ctx, x: number): void {
    for (const [color, grow] of [[INK, 0], [GOLD[1], -0.4], [GOLD[3], -1.2], [INK, -2], ['#8f3029', -2.4]] as const) box(c, color, x - 11 - grow, 18 - grow, 22 + grow * 2, 25 + grow * 2)
    for (let i = 0; i < 12; i++) line(c, '#c94c3a', x + Math.cos(i * 0.524) * 5, 31 + Math.sin(i * 0.524) * 5, x + Math.cos(i * 0.524) * 8, 31 + Math.sin(i * 0.524) * 8.6, 0.8)
    for (const [color, grow] of [[INK, 0.6], [GOLD[2], 0]] as const) {
      disc(c, color, x, 34, 5.6 + grow, 5 + grow)
      disc(c, color, x, 28.4, 3.4 + grow, 4.4 + grow)
    }
    disc(c, GOLD[3], x - 2, 32.5, 1.6, 2.4)
    for (let i = 0; i < 4; i += PX) box(c, '#fffaea', x - 5 + i * 0.7, 36 + i * 0.7, 9.6 - i, PX)
    box(c, '#5a3422', x - 0.4, 22, 0.8, 2)
    disc(c, '#76bd4a', x + 2, 22.4, 1.8, 0.9)
  }

  /** Regał z książkami. Złota księga otwiera przejście. */
  private paintShelf(w: number, h: number): HTMLCanvasElement {
    const c = layer(w, h)
    box(c, '#5a3422', 0, 0, w, h)
    const step = 16
    const colors = ['#c94c3a', '#3a7fb8', '#4a9640', '#f0a52c', '#ff8f70', '#2c5788', '#56c2bd', '#fdf0d0', '#8f3029', '#2f6b38']
    for (let i = 0; i * step < h; i++) {
      const base = i * step + step - 2
      box(c, '#3a2117', 0, i * step, w, 1.2)
      let x = 1.2
      let n = i * 31
      while (x < w - 3) {
        n++
        const gap = w - 1 - x
        if (noise(n) > 0.86 && gap > 9) {
          this.trinket(c, x + 4.5, base, Math.floor(noise(n + 3) * 4))
          x += 9.6
          continue
        }
        const wide = Math.min(gap, 2 + Math.floor(noise(n + 5) * 4) * 0.8)
        const tall = 8.4 + Math.floor(noise(n + 9) * 6) * 0.8
        const color = colors[Math.floor(noise(n + 11) * colors.length)]
        box(c, INK, x, base - tall, wide, tall)
        box(c, color, x + PX, base - tall + PX, wide - PX, tall - PX)
        box(c, GOLD[3], x + PX, base - tall + 2, wide - PX, PX)
        box(c, GOLD[3], x + PX, base - 2.4, wide - PX, PX)
        x += wide
      }
      box(c, '#a56c40', 0, base, w, 2)
      box(c, '#cc9558', 0, base, w, PX)
    }
    // Złota księga na drugiej półce
    const [bx, by] = [Math.round(w * 0.6), step * 2 - 2]
    box(c, INK, bx, by - 12.8, 5.6, 12.8)
    box(c, GOLD[2], bx + PX, by - 12.4, 4.8, 12.4)
    box(c, GOLD[3], bx + PX, by - 12.4, 0.8, 12.4)
    disc(c, '#c94c3a', bx + 2.8, by - 5.4, 1.3, 1.2)
    disc(c, '#c94c3a', bx + 2.8, by - 7, 0.8, 1.2)
    return c.canvas
  }

  private trinket(c: Ctx, x: number, y: number, kind: number): void {
    if (kind === 0) {
      // Globus
      box(c, GOLD[1], x - 2, y - 1.2, 4, 1.2)
      disc(c, INK, x, y - 5.4, 3.8)
      disc(c, '#57aee0', x, y - 5.4, 3.3)
      disc(c, '#76bd4a', x - 1, y - 6, 1.4, 1.8)
    } else if (kind === 1) {
      // Puchar
      box(c, INK, x - 2.4, y - 1.6, 4.8, 1.6)
      box(c, GOLD[1], x - 0.8, y - 4, 1.6, 2.8)
      disc(c, INK, x, y - 6.8, 3.6, 3)
      disc(c, GOLD[2], x, y - 6.8, 3, 2.5)
      box(c, GOLD[3], x - 2, y - 8.4, 0.8, 2.4)
    } else if (kind === 2) {
      // Słoik z chmurą
      box(c, INK, x - 3.2, y - 8.4, 6.4, 8.4)
      box(c, '#cdeffa', x - 2.8, y - 7.2, 5.6, 6.8)
      disc(c, '#fffaea', x, y - 2.8, 2.2, 1.4)
      box(c, '#c94c3a', x - 2.8, y - 8, 5.6, 1.2)
    } else {
      // Kaktus
      box(c, '#ef6a50', x - 2.4, y - 3.2, 4.8, 3.2)
      disc(c, INK, x, y - 6, 2.6, 3.6)
      disc(c, '#76bd4a', x, y - 6, 2.1, 3.1)
      box(c, '#ffb893', x - 0.8, y - 9.6, 1.6, 1.2)
    }
  }

  protected draw(t: number): void {
    const { ctx, w, h, mood } = this
    const p = this.plan()
    const key = `${w}x${h}`
    if (this.roomKey !== key) {
      this.roomKey = key
      this.paintRoom()
    }
    const step = Math.min(0.1, Math.max(0, t - this.before))
    this.before = t
    const date = new Date()
    const xmas = isXmas(date)
    this.spots = {}
    // Stan nieważkości narasta i mija
    const free = this.age('konami', t)
    const float = free < 11 ? Math.min(1, free / 1.5, (11 - free) / 1.5) : 0
    const lift = (seed: number, reach = 12) => (float ? -float * (reach * (0.6 + noise(seed) * 0.6) + Math.sin(t * 1.3 + seed) * 3) : 0)

    if (p.rich) {
      this.outside(t, p.window, hourOf(date), xmas)
      this.slide = this.still ? Number(this.open) : Math.min(1, Math.max(0, this.slide + (this.open ? step : -step) / 1.1))
      if (this.slide > 0) this.treasure(t, p.shelf)
      const shake = this.slide > 0 && this.slide < 1 ? Math.round(Math.sin(t * 40)) * PX : 0
      blit(ctx, this.shelf!, p.shelf.x + shake, p.shelf.y + this.slide * (p.shelf.h - 6))
      Object.assign(this.spots, {
        okno: p.window,
        ksiega: this.open ? p.shelf : { x: p.shelf.x + p.shelf.w * 0.6 - 1, y: p.shelf.y + 16, w: 8, h: 15 },
        portret: { x: w - p.side / 2 - 11, y: 18, w: 22, h: 25 }
      })
    }
    // Pokój ma dziury na okno i przejście, więc to, co w nich, rysuje się wcześniej
    blit(ctx, this.room!, 0, 0)
    if (this.slide >= 1) box(ctx, '#5a3422', p.shelf.x, p.floor - 1.2, p.shelf.w, 1.2)

    const disco = this.age('guzik', t)
    const party = disco < 10
    if (party) this.disco(t, p, disco)
    if (p.rich) {
      this.clock(t, Math.round(p.side / 2), date)
      this.stare(t, Math.round(w - p.side / 2))
    }
    this.medals(t, p)
    if (xmas) this.lights(t, p)

    this.chair(p.cx - 16)
    if (p.half >= 50) this.tree(t, p.tree, xmas, lift(1))
    this.mail(t, p, lift(2))
    this.pear(t, p.cx - 16, h - 30, xmas, party, lift(3, 9))
    this.desk(t, p, lift)

    // Podczas pracy listy lecą z taczki do komputera i na wielki ekran
    if (mood.working && !this.still) {
      for (let i = 0; i < 5; i++) {
        const at = (t * 0.32 + i / 5) % 1
        const from = [p.cart + 14, h - 32]
        const to = i % 2 ? [p.cx + 24, p.desk - 10] : [p.cx + (noise(i) - 0.5) * 90, h - 78]
        letter(ctx, from[0] + (to[0] - from[0]) * at, from[1] + (to[1] - from[1]) * at - Math.sin(at * Math.PI) * 22)
      }
    }
    this.planes(t, p)
    const quack = (this.times.kaczka ?? 0) % 7 === 0 ? this.age('kaczka', t) : 999
    if (quack < 6) duck(ctx, -30 + (quack / 6) * (w + 60), h - 2 - Math.abs(Math.sin(t * 7)) * 3, 5)
    if (this.dark) this.night(t, p)
    this.confetti(t)
    this.shine(t)
  }

  /** Niebo za oknem: pora dnia, morze chmur, śnieg i przelotni goście. */
  private outside(t: number, at: Rect, hour: Hour, snow: boolean): void {
    const { ctx } = this
    const { x, y, w, h } = at
    const view = own(`biuro/widok-${VIEW[hour]}.jpg`)
    if (view) cover(ctx, view, x, y, w, h)
    else SKY[hour].forEach((color, i) => box(ctx, color, x, y + (h * i) / 3, w, h / 3 + 1))
    const [sx, sy] = [x + w * 0.68, y + h * 0.2]
    if (view) {
      // Słońce i księżyc są na zdjęciu
    } else if (hour === 'night') {
      for (let i = 0; i < 16; i++) if (Math.sin(t * (0.6 + noise(i)) + i) > -0.4) box(ctx, i % 3 ? '#fffaea' : '#ffe391', x + noise(i + 2) * w, y + noise(i + 6) * h * 0.7, PX, PX)
      disc(ctx, '#ffe391', sx, sy, 4.4)
      disc(ctx, SKY.night[0], sx - 2, sy - 1.2, 3.8)
    } else {
      disc(ctx, hour === 'day' ? '#ffe391' : '#ffcb47', sx, sy + (hour === 'dusk' ? h * 0.3 : 0), 5)
    }
    const since = this.age('okno', t)
    const tease = t % 53
    if (since < 4.5) this.visitor(t, at, since / 4.5, this.guest)
    else if (tease < 4.5 && !this.still) this.visitor(t, at, tease / 4.5, Math.floor(t / 53) % 3)
    const [light, shade] = hour === 'night' ? ['#2e949b', '#1f6a78'] : hour === 'dusk' ? ['#ffe391', '#ffb893'] : ['#fffaea', '#cdeffa']
    if (!view) for (const [color, up, speed] of [[shade, 9, 1.2], [light, 5, 2]] as const) {
      for (let i = 0; i < 7; i++) {
        const cx = x - 8 + ((i * 9 + t * speed + noise(i + up) * 5) % (w + 18))
        disc(ctx, color, cx, y + h - up * 0.6 + noise(i) * 2, 7, up * 0.75)
      }
      box(ctx, color, x, y + h - up * 0.6 + 2, w, up)
    }
    if (snow) for (let i = 0; i < 18; i++) box(ctx, '#fffaea', x + ((noise(i) * w + Math.sin(t + i) * 3 + w) % w), y + ((noise(i + 4) * h + t * (5 + noise(i) * 5)) % h), i % 3 ? PX : 0.8, i % 3 ? PX : 0.8)
  }

  private visitor(t: number, at: Rect, p: number, kind: number): void {
    const { ctx } = this
    const x = at.x - 22 + (at.w + 44) * p
    const y = at.y + at.h * 0.52 + Math.sin(t * 2.4) * 3
    if (kind === 0) {
      for (const s of [-1, 1]) disc(ctx, '#fffaea', x + s * 5, y - 5 + Math.sin(t * 14) * 2 * s, 5, 2.4)
      fine(ctx, x - cartFrame('klapsa').mid * 0.8, y - 12, () => drawCart(ctx, 'klapsa', 0, 0, t * 20, 0))
    } else if (kind === 1) {
      if (!stamp(ctx, 'biuro/balonik.png', x, y - 2, { px: 8, py: 34 })) {
        disc(ctx, INK, x, y - 22, 7.4, 8.2)
        disc(ctx, '#ef6a50', x, y - 22, 6.8, 7.6)
        disc(ctx, '#ffb893', x - 2.4, y - 25, 1.8, 2.4)
        line(ctx, INK, x, y - 14, x, y - 2, PX)
      }
      const guest = AGENT_IDS[(this.times.okno ?? 0) % AGENT_IDS.length]
      fine(ctx, x, y + 14 + frameOf(guest).crest * 0.8, () => drawPear(ctx, guest, -22, -39, { hands: 'up', eyes: 'happy', mouth: 'open', left: Math.sin(t * 5) * 2, right: -Math.sin(t * 5) * 2 }))
    } else {
      ctxAlpha(ctx, 0.5, () => { for (let i = 0; i < 16; i += PX) box(ctx, '#dff0a0', x - 2 - i * 0.35, y + i, 4 + i * 0.7, PX) })
      const saucer = stamp(ctx, 'biuro/ufo.png', x, y, { px: 13, py: 11 })
      if (!saucer) {
      disc(ctx, INK, x, y - 4, 5, 5)
      disc(ctx, '#d8f6ee', x, y - 4, 4.4, 4.4)
      disc(ctx, '#76bd4a', x, y - 3.4, 1.8, 2.2)
      disc(ctx, INK, x, y, 11, 3.4)
      disc(ctx, '#d9cdbb', x, y - 0.4, 10.4, 2.6)
      for (let i = -2; i <= 2; i++) box(ctx, PARTY[(i + 2 + Math.floor(t * 6)) % 5], x + i * 3.6 - 0.6, y, 1.2, 1.2)
      }
      fine(ctx, x, y + 14 - Math.min(6, p * 12), () => fruit(ctx, 0, 0, 0))
    }
  }

  /** Skarbiec wiewiórki za regałem. */
  private treasure(t: number, at: Rect): void {
    const { ctx } = this
    const { x, y, w, h } = at
    const base = y + h - 2
    const mid = x + w / 2
    const vault = own('biuro/skarbiec.png')
    if (vault) {
      // Skarb leży na dole, a wyższa ściana dostaje więcej cegieł
      const [k, one] = [w / 44, vault.width / 44]
      ctx.save()
      ctx.beginPath()
      ctx.rect(x, y, w, h)
      ctx.clip()
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      for (let up = y + h - 120 * k; up > y; up -= 39 * k) ctx.drawImage(vault, 0, 6.5 * one, vault.width, 39 * one, x, up - 39 * k, w, 39 * k + 0.1)
      ctx.drawImage(vault, x, y + h - 120 * k, w, 120 * k)
      ctx.restore()
      gleam(ctx, '255, 170, 60', mid, y + h - 104 * k, 12 + Math.sin(t * 9))
      fine(ctx, mid, base - 19 * k, () => drawSquirrel(ctx, 0, 0, Math.sin(t * 0.7) > 0 ? 1 : -1, Math.sin(t * 9) > 0 ? 'sitB' : 'sitA'))
      for (let i = 0; i < 5; i++) if (Math.sin(t * 3 + i * 1.9) > 0.7) spark(ctx, x + 3 + noise(i + 3) * (w - 6), base - noise(i + 8) * 16)
      return
    }
    box(ctx, INK, x, y, w, h)
    for (let i = 0; i * 7 < h; i++) for (let k = 0; k * 11 < w + 11; k++) box(ctx, '#5a3422', x + Math.max(0, k * 11 - (i % 2) * 5), y + i * 7 + 0.8, Math.min(10, w - Math.max(0, k * 11 - (i % 2) * 5)), 6)
    disc(ctx, '#f0a52c', mid, y + 14 + Math.sin(t * 9) * 0.4, 3, 4)
    disc(ctx, '#ffe391', mid, y + 15, 1.6, 2.4)
    box(ctx, '#cc9558', mid - 1.2, y + 18, 2.4, 7)
    // Złote gruszki na półkach
    for (const dy of [0.42, 0.6]) {
      const shelf = Math.round(y + h * dy)
      if (shelf < y + 34 || shelf > base - 44) continue
      box(ctx, '#a56c40', x + 2, shelf, w - 4, 1.6)
      box(ctx, '#cc9558', x + 2, shelf, w - 4, PX)
      for (const dx of [-7, 0, 7]) fine(ctx, mid + dx, shelf - 4, () => fruit(ctx, 0, 0, 0))
    }
    for (let i = 0; i < 170; i++) {
      const up = noise(i + 40) ** 1.5 * 26
      const reach = (w / 2 - 1.6) * (1 - up / 32)
      const cx = mid + (noise(i) * 2 - 1) * reach
      disc(ctx, '#c9761d', cx, base - up, 1.6, 1.2)
      disc(ctx, i % 4 ? '#ffcb47' : '#ffe391', cx, base - up - PX, 1.4, 0.9)
    }
    for (const [dx, up, color] of [[-9, 9, '#ef6a50'], [8, 7, '#57aee0'], [-3, 16, '#76bd4a'], [5, 15, '#ef6a50']] as const) disc(ctx, color, mid + dx, base - up, 1.6)
    fine(ctx, mid, base - 21, () => drawSquirrel(ctx, 0, 0, Math.sin(t * 0.7) > 0 ? 1 : -1, Math.sin(t * 9) > 0 ? 'sitB' : 'sitA'))
    for (let i = 0; i < 5; i++) if (Math.sin(t * 3 + i * 1.9) > 0.7) spark(ctx, x + 3 + noise(i + 3) * (w - 6), base - noise(i + 8) * 16)
  }

  /** Zegar z kukułką pokazuje prawdziwą godzinę. */
  private clock(t: number, x: number, date: Date): void {
    const { ctx } = this
    this.spots.zegar = { x: x - 11, y: 16, w: 22, h: 27 }
    const swing = this.still ? 0 : Math.sin(t * 3.1) * 3
    const box_ = !!own('biuro/zegar.png')
    line(ctx, INK, x - 0.4, 38, x + swing, 42, 0.8)
    disc(ctx, INK, x + swing, 42.4, 1.8)
    disc(ctx, GOLD[2], x + swing, 42.4, 1.3)
    if (box_) stamp(ctx, 'biuro/zegar.png', x, 14, { px: 12 })
    else {
    box(ctx, INK, x - 9, 23, 18, 16)
    box(ctx, '#a56c40', x - 8.6, 23.4, 17.2, 15.2)
    for (let i = 0; i < 8; i += PX) {
      box(ctx, INK, x - 1.6 - i * 1.25, 16 + i, 3.2 + i * 2.5, PX)
      if (i > 0.8) box(ctx, i > 6.8 ? '#1f4a33' : '#4a9640', x - 0.8 - i * 1.25, 16 + i, 1.6 + i * 2.5, PX)
    }
    disc(ctx, INK, x, 31.4, 6.6)
    disc(ctx, '#fffaea', x, 31.4, 5.9)
    for (let i = 0; i < 12; i += 3) box(ctx, INK, x + Math.cos(i * 0.5236) * 5 - 0.4, 31.4 + Math.sin(i * 0.5236) * 5 - 0.4, 0.8, 0.8)
    }
    const minute = (date.getMinutes() / 60) * Math.PI * 2 - Math.PI / 2
    const hour = (((date.getHours() % 12) + date.getMinutes() / 60) / 12) * Math.PI * 2 - Math.PI / 2
    line(ctx, INK, x - 0.4, 31, x + Math.cos(hour) * 2.8 - 0.4, 31 + Math.sin(hour) * 2.8, 0.8)
    line(ctx, '#c94c3a', x - 0.2, 31.2, x + Math.cos(minute) * 4.4 - 0.2, 31.2 + Math.sin(minute) * 4.4, PX)
    // Kukułka wyskakuje po kliknięciu i o pełnej godzinie
    const calls = this.age('zegar', t)
    const full = date.getMinutes() === 0 && date.getSeconds() < 8
    if (calls < LAST || full) {
      const out = Math.abs(Math.sin((full ? t : calls) * 4)) * 5
      if (stamp(ctx, 'biuro/kruk.png', x + out * 1.6, 20.4, { px: 5, py: 4.4 })) return
      box(ctx, INK, x - 2.4, 19, 4.8, 4)
      box(ctx, '#cc9558', x, 21, out + 1, 0.8)
      disc(ctx, INK, x + out, 20.4, 2.6)
      disc(ctx, '#8fd6f2', x + out, 20.4, 2.1)
      box(ctx, '#f0a52c', x + out + 1.8, 20.2, 1.8, 0.8)
      box(ctx, INK, x + out + 0.4, 19.4, 0.8, 0.8)
    }
  }

  /** Oczy z portretu wodzą za myszą. */
  private stare(t: number, x: number): void {
    const { ctx, mouse } = this
    const wink = this.age('portret', t) < 0.9
    const far = Math.max(1, Math.hypot(mouse.x - x, mouse.y - 32))
    if (own('biuro/portret.png') && own('biuro/portret-oczy.png')) {
      // Płótno ma wycięte oczodoły: za nimi ktoś stoi i patrzy
      ctx.fillStyle = '#080404'
      ctx.fillRect(x - 5, 28, 10, 5)
      if (!wink) stamp(ctx, 'biuro/portret-oczy.png', x + ((mouse.x - x) / far) * 0.7, 16.5 + ((mouse.y - 31) / far) * 0.6, { px: 12 })
      stamp(ctx, 'biuro/portret.png', x, 16.5, { px: 12 })
      return
    }
    for (const s of [-1, 1]) {
      if (wink && s > 0) {
        box(ctx, INK, x + 1, 32, 2.8, 0.8)
        continue
      }
      disc(ctx, '#fffaea', x + s * 2.4, 32, 1.7, 1.8)
      box(ctx, INK, x + s * 2.4 - 0.6 + ((mouse.x - x) / far) * 0.9, 31.4 + ((mouse.y - 32) / far) * 1, 1.2, 1.2)
    }
    // Spokojne, przymknięte powieki
    for (const s of [-1, 1]) {
      box(ctx, GOLD[2], x + s * 2.4 - 2, 29.8, 4, 1.4)
      box(ctx, INK, x + s * 2.4 - 1.8, 31.2, 3.6, PX)
    }
    box(ctx, INK, x - 1.2, 35, 2.4, PX)
    box(ctx, INK, x + 1.2, 34.6, PX, PX)
  }

  /** Złote gruszki pod ekranem: po jednej za każdy sekret. */
  private medals(t: number, p: ReturnType<OfficeScene['plan']>): void {
    const { ctx } = this
    const y = p.y + p.sh + 7.6
    const gap = Math.min(9, (p.sw - 16) / EGGS.length)
    // Drewniana półka, żeby gruszki nie ginęły na tapecie
    const wide = (gap * EGGS.length) / 2 + 2
    const table = own('biuro/biurko.png')
    if (table) {
      ctx.imageSmoothingEnabled = true
      ctx.drawImage(table, 0, 0, table.width, table.height * (5 / 32), p.cx - wide - 1, y - 3.8, wide * 2 + 2, 8.4)
    } else {
    box(ctx, INK, p.cx - wide - PX, y - 3.6, wide * 2 + 0.8, 8)
    box(ctx, '#7d4c2e', p.cx - wide, y - 3.2, wide * 2, 7.2)
    box(ctx, '#5a3422', p.cx - wide, y - 3.2, wide * 2, 0.8)
    box(ctx, '#cc9558', p.cx - wide, y + 3.2, wide * 2, 0.8)
    }
    EGGS.forEach((egg, i) => {
      const x = Math.round((p.cx + (i - (EGGS.length - 1) / 2) * gap) / PX) * PX
      const has = this.found.has(egg)
      if (stamp(ctx, `biuro/medal${has ? '' : '-pusty'}.png`, x, y, { px: 3, py: 4 })) {
        if (has && Math.sin(t * 1.4 + i * 1.7) > 0.96) spark(ctx, x + 1.6, y - 2.4)
        return
      }
      disc(ctx, INK, x, y + 0.8, 2.4, 2.2)
      disc(ctx, INK, x, y - 1.2, 1.6, 1.8)
      disc(ctx, has ? GOLD[2] : '#a56c40', x, y + 0.8, 1.8, 1.6)
      disc(ctx, has ? GOLD[2] : '#a56c40', x, y - 1.2, 1, 1.4)
      if (has) box(ctx, '#fffaea', x - 1, y, PX, 0.8)
      if (has && Math.sin(t * 1.4 + i * 1.7) > 0.96) spark(ctx, x + 1.6, y - 2.4)
    })
  }

  /** Od grudnia do Trzech Króli wokół ekranu świecą lampki. */
  private lights(t: number, p: ReturnType<OfficeScene['plan']>): void {
    const { ctx } = this
    const { x, y, sw, sh } = p
    const bulbs: Array<[number, number]> = []
    for (let i = 0; i <= Math.floor(sw / 11); i++) bulbs.push([x + (i * sw) / Math.floor(sw / 11), y - 2 + Math.sin(i * 1.6) * 1.2])
    for (let i = 1; i < sh / 11; i++) for (const s of [x - 2, x + sw + 2]) bulbs.push([s + Math.sin(i * 1.6), y + i * 11])
    bulbs.forEach(([bx, by], i) => {
      const on = this.still || (i + Math.floor(t * 1.5)) % 3 > 0
      box(ctx, '#1f4a33', bx - 0.4, by - 1.6, 0.8, 1.2)
      if (sleek(ctx) && on) gleam(ctx, ['255, 110, 70', '255, 210, 110', '150, 220, 90', '110, 190, 240'][i % 4], bx, by + 0.6, 5)
      if (!sleek(ctx)) disc(ctx, INK, bx, by + 0.6, 1.7, 1.9)
      disc(ctx, on ? ['#ff8f70', '#ffe391', '#a9d65c', '#8fd6f2'][i % 4] : ['#8f3029', '#c9761d', '#2f6b38', '#3a7fb8'][i % 4], bx, by + 0.6, 1.2, 1.4)
    })
  }

  private disco(t: number, p: ReturnType<OfficeScene['plan']>, age: number): void {
    const { ctx, w, h } = this
    for (let i = 0; i < 12; i++) {
      const at = t * 0.9 + i * 0.52
      ctxAlpha(ctx, sleek(ctx) ? 0.16 : 0.5, () => ellipse(ctx, PARTY[(i + Math.floor(t * 2)) % 5], w / 2 + Math.cos(at) * w * (0.2 + noise(i) * 0.3), i % 2 ? h - 20 + Math.sin(at * 1.3) * 12 : h * 0.4 + Math.sin(at * 1.3) * h * 0.35, 8, i % 2 ? 3 : 7))
    }
    const drop = Math.min(1, age * 1.5, (10 - age) * 1.5)
    const [bx, by] = [p.cx + 46, p.y + p.sh + 1 + drop * 14]
    line(ctx, INK, bx, p.y + p.sh + 4, bx, by - 6, 0.8)
    if (stamp(ctx, 'biuro/kula.png', bx, by, { px: 8, py: 8 })) return
    disc(ctx, INK, bx, by, 7)
    disc(ctx, '#d9cdbb', bx, by, 6.4)
    for (let dy = -5; dy <= 5; dy += 2.4) for (let dx = -5; dx <= 5; dx += 2.4) if (dx * dx + dy * dy < 34) box(ctx, ['#fffaea', '#8fd6f2', '#ffb893', '#ffe391', '#a89a88'][Math.floor(noise(dx * 3 + dy * 7 + Math.floor(t * 6)) * 5)], bx + dx - 0.8, by + dy - 0.8, 2, 2)
  }

  private chair(x: number): void {
    const { ctx, h } = this
    const top = h - 58
    if (stamp(ctx, 'biuro/krzeslo.png', x, top - 1, { px: 16 })) return
    for (const [color, grow] of [[INK, 0.8], [GOLD[2], 0], ['#8f3029', -1.6], ['#c94c3a', -2.4]] as const) {
      disc(ctx, color, x, top + 12, 14 + grow, 12 + grow)
      box(ctx, color, x - 14 - grow, top + 12, 28 + grow * 2, 18)
    }
    for (const [dx, dy] of [[-6, 9], [6, 9], [0, 5], [-8, 18], [8, 18]]) disc(ctx, GOLD[2], x + dx, top + dy, 0.8)
    for (const s of [-1, 1]) {
      disc(ctx, INK, x + s * 13, top + 5, 2.6)
      disc(ctx, GOLD[2], x + s * 13, top + 5, 2)
    }
  }

  private tree(t: number, x: number, xmas: boolean, up: number): void {
    const { ctx, h } = this
    const age = this.age('drzewko', t)
    const sway = age < 1 ? Math.sin(age * 26) * 1.6 * (1 - age) : 0
    const top = h - 19 - MINI_H + Math.sin(t) * 0.3 + up
    this.spots.drzewko = { x: x - 17, y: h - 19 - MINI_H, w: 34, h: MINI_H + 12 }
    blit(ctx, miniAsh(0), x - MINI_W / 2 + sway, top)
    if (xmas) {
      for (let i = 0; i < 9; i++) {
        const on = (i + Math.floor(t * 2)) % 3 > 0
        disc(ctx, INK, x - 15 + i * 3.8 + sway, top + 13 + Math.sin(i * 1.3) * 6, 1.4)
        disc(ctx, on ? PARTY[i % 5] : '#c9761d', x - 15 + i * 3.8 + sway, top + 13 + Math.sin(i * 1.3) * 6, 0.9)
      }
    }
    if (!stamp(ctx, 'biuro/doniczka.png', x, h - 23 + up, { px: 12 })) for (let dy = 0; dy < 12; dy += PX) {
      box(ctx, INK, x - 11 + dy * 0.35, h - 22 + dy + up, 22 - dy * 0.7, PX)
      box(ctx, dy < 2.6 ? GOLD[2] : dy > 6 && dy < 7.4 ? '#fffaea' : '#3a7fb8', x - 10.2 + dy * 0.35, h - 22 + dy + up, 20.4 - dy * 0.7, PX)
    }
    if (xmas) {
      for (const [dx, wide, tall, color, bow] of [[13, 10, 8, '#76bd4a', '#c94c3a'], [21, 7, 5.6, '#ff8f70', '#fffaea']] as const) {
        const [gx, gy] = [x + dx, h - 6 - tall]
        if (stamp(ctx, 'biuro/prezent.png', gx + wide / 2, h - 5.6, { px: 7, py: 13.4, kx: wide / 12 })) continue
        box(ctx, INK, gx - PX, gy - PX, wide + PX * 2, tall + PX * 2)
        box(ctx, color, gx, gy, wide, tall)
        box(ctx, bow, gx + wide / 2 - 0.8, gy, 1.6, tall)
        disc(ctx, bow, gx + wide / 2 - 1.6, gy - 1, 1.6, 1)
        disc(ctx, bow, gx + wide / 2 + 1.6, gy - 1, 1.6, 1)
      }
    }
    if (age < 1.6) {
      const fall = Math.min(1, age / 0.7)
      const bounce = age > 0.7 ? Math.abs(Math.sin((age - 0.7) * 7)) * 5 * (1.6 - age) : 0
      fine(ctx, x + 14 + age * 5, top + 22 + fall * fall * 36 - bounce, () => fruit(ctx, 0, 0, this.times.drzewko ?? 0))
    }
  }

  /** Taczka z listami, w której mieszka wiewiórka. */
  private mail(t: number, p: ReturnType<OfficeScene['plan']>, up: number): void {
    const { ctx, h, mood } = this
    const roll = mood.working && !this.still ? Math.sin(t * 1.6) * 4 : 0
    const age = this.age('taczka', t)
    this.spots.taczka = { x: p.cart, y: h - 40, w: 36, h: 32 }
    if (age < LAST + 0.6) {
      const out = Math.min(1, age * 5, (LAST + 0.6 - age) * 4)
      fine(ctx, p.cart + 15 + roll, h - 26 - out * 13 + up, () => drawSquirrel(ctx, 0, 0, -1, Math.sin(t * 9) > 0 ? 'sitB' : 'sitA'))
    }
    fine(ctx, p.cart + roll, h - 37 + up, () => drawCart(ctx, 'bozek', 0, 0, roll, mood.working && Math.sin(t * 13) > 0 ? -0.5 : 0))
  }

  private pear(t: number, x: number, foot: number, xmas: boolean, party: boolean, up: number): void {
    const { ctx, mood } = this
    if (this.landed < 0 && !this.still) return
    this.spots.bozek = { x: x - 12, y: foot - 34, w: 24, h: 33 }
    const age = this.still ? 9 : t - this.landed
    const pat = this.age('bozek', t)
    const spin = pat < 1.8 && (this.times.bozek ?? 0) % 5 === 0
    const sip = this.age('kubek', t) < LAST
    const bounce = age < 0.3 ? Math.sin((age / 0.3) * Math.PI) * 8 : age < 0.5 ? Math.sin(((age - 0.3) / 0.2) * Math.PI) * 3 : 0
    const dance = party || (!mood.working && !mood.asking && (mood.music || t % 19 > 15) && !this.still)
    const high = bounce + (dance ? Math.abs(Math.sin(t * 8)) * 3 : pat < 0.5 ? Math.sin((pat / 0.5) * Math.PI) * 4 : 0)
    const startled = this.age('guzik', t) < 0.8 || this.age('kaczka', t) < 0.4
    const pose: Pose = {
      bob: mood.working ? (Math.sin(t * 15) > 0 ? 0.5 : 0) : Math.sin(t * 2) * 0.5,
      eyes: mood.asking || age < 0.5 || startled ? 'wide' : dance || pat < 1.6 || sip ? 'happy' : t % 4.1 < 0.14 && !this.still ? 'closed' : 'open',
      look: mood.working ? 1 : t % 8 < 1.4 ? -1 : t % 8 < 2.8 ? 1 : 0,
      mouth: (mood.talking && Math.sin(t * 16) > 0) || dance || spin ? 'open' : 'smile',
      flip: spin && Math.floor(pat * 12) % 2 === 1
    }
    if (dance) x += Math.sin(t * 4) * 4
    // Punkt zero to stopy bożka
    fine(ctx, x, foot + up, () => {
      drawPear(ctx, 'bozek', -22, -39 - high, pose)
      const top = -high + (pose.bob ?? 0)
      if (mood.music) {
        drawHeadphones(ctx, 0, top - 39)
        if (!this.still) drawNotes(ctx, 0, top - 24, t)
      }
      if (this.found.size === EGGS.length) crown(ctx, 0, top - 30)
      else if (xmas) hat(ctx, 0, top - 30)
      drawHalo(ctx, 0, -42.5 + top + Math.sin(t * 1.7) * 0.6, t * (mood.working ? 5 : 1.6))
      smoke(ctx, 0, -14, age / 0.6, 1.1)
      if (mood.asking) emote(ctx, '!', 13, -36 - Math.abs(Math.sin(t * 4)) * 2)
      else if (pat < 1.6 || sip) emote(ctx, '♥', 13, -35 - Math.min(5, (pat < 1.6 ? pat : 0) * 4))
      else if (dance) emote(ctx, '♪', 13, -35)
    })
  }

  private desk(t: number, p: ReturnType<OfficeScene['plan']>, lift: (seed: number, reach?: number) => number): void {
    const { ctx, mood } = this
    const { cx, half, desk: y } = p
    const carved = own('biuro/biurko.png')
    if (carved) {
      softShadow(ctx, cx, y + 30, half * 1.12, 3.4)
      stamp(ctx, 'biuro/biurko.png', cx, y - 1, { px: 72, kx: half / 72, ky: 1 })
    } else {
    // Skrzynia biurka: boki z szufladami, środek z herbem
    box(ctx, INK, cx - half + 2.4, y + 3, half * 2 - 4.8, 24)
    box(ctx, '#7d4c2e', cx - half + 3.2, y + 4, half * 2 - 6.4, 22)
    box(ctx, GOLD[1], cx - half + 3.2, y + 24.4, half * 2 - 6.4, 1.6)
    for (const s of [-1, 1]) {
      const dx = s < 0 ? cx - half + 6 : cx + half - 28
      for (const dy of [6, 15]) {
        box(ctx, INK, dx, y + dy, 22, 8)
        box(ctx, '#cc9558', dx + 0.4, y + dy + 0.4, 21.2, 7.2)
        box(ctx, '#e6c48a', dx + 0.4, y + dy + 0.4, 21.2, PX)
        box(ctx, '#a56c40', dx + 0.4, y + dy + 6.8, 21.2, 0.8)
        disc(ctx, INK, dx + 11, y + dy + 4, 1.8)
        disc(ctx, GOLD[2], dx + 11, y + dy + 4, 1.3)
      }
    }
    const inner = half - 31
    if (inner > 9) {
      box(ctx, INK, cx - inner, y + 5.6, inner * 2, 18)
      box(ctx, '#2f6b38', cx - inner + 0.4, y + 6, inner * 2 - 0.8, 17.2)
      for (let i = -inner + 2; i < inner - 1; i += 4) box(ctx, '#4a9640', cx + i, y + 6, 1.6, 17.2)
    }
    for (const [color, r] of [[INK, 8.2], [GOLD[2], 7.6], [GOLD[1], 6.4], ['#c94c3a', 5.8]] as const) disc(ctx, color, cx, y + 14.6, r)
    disc(ctx, GOLD[3], cx, y + 16.2, 3, 2.7)
    disc(ctx, GOLD[3], cx, y + 13.2, 1.8, 2.2)
    // Blat
    box(ctx, INK, cx - half, y - 0.6, half * 2, 5)
    box(ctx, '#cc9558', cx - half + PX, y - 0.2, half * 2 - 0.8, 4.2)
    box(ctx, '#f6deb0', cx - half + PX, y - 0.2, half * 2 - 0.8, 0.8)
    box(ctx, GOLD[2], cx - half + PX, y + 3.2, half * 2 - 0.8, 0.8)

    }
    // Komputer: widać jego plecy ze świecącą gruszką
    const [mx, my] = [cx + 8, y - 21]
    if (stamp(ctx, 'biuro/monitor.png', mx - 1, y - 23)) gleam(ctx, '255, 130, 40', mx + 15, my + 7.5, mood.working ? 11 + Math.sin(t * 9) * 2 : 7)
    else {
    box(ctx, INK, mx + 10, y - 5, 10, 4.5)
    box(ctx, '#d9cdbb', mx + 11, y - 5, 8, 3.5)
    box(ctx, INK, mx + 6, y - 2.4, 18, 2.4)
    box(ctx, '#d9cdbb', mx + 6.4, y - 2, 17.2, PX)
    box(ctx, INK, mx, my, 30, 17)
    box(ctx, '#ffd9bf', mx + 0.8, my + 0.8, 28.4, 15.4)
    box(ctx, '#fffaea', mx + 0.8, my + 0.8, 28.4, 0.8)
    box(ctx, '#ffb893', mx + 0.8, my + 14, 28.4, 2.2)
    const glow = mood.working && Math.sin(t * 9) > 0 ? '#ffcb47' : '#f0a52c'
    disc(ctx, glow, mx + 15, my + 9.5, 3.4, 3)
    disc(ctx, glow, mx + 15, my + 6.5, 2, 2.4)
    // Karteczka z hasłem
    if (half > 50) {
      box(ctx, GOLD[3], mx + 22, my + 9, 6, 6)
      for (const dy of [10.6, 12.2]) box(ctx, '#a56c40', mx + 22.8, my + dy, 4, PX)
    }
    }
    // Klawiatura
    if (!stamp(ctx, 'biuro/klawiatura.png', cx - 20, y - 3 + (mood.working && Math.sin(t * 40) > 0 ? 0.2 : 0))) box(ctx, INK, cx - 19, y - 2.6, 24, 3)
    if (!own('biuro/klawiatura.png')) for (let i = 0; i < 11; i++) {
      const down = mood.working && Math.floor(t * 14) % 11 === i
      box(ctx, down ? GOLD[2] : '#fdf0d0', cx - 18 + i * 2, y - (down ? 1.6 : 2), 1.6, 1.6)
    }
    // Lampka
    const lx = cx - half + 9
    this.spots.lampa = { x: lx - 9, y: y - 22, w: 18, h: 22 }
    const lamp = stamp(ctx, 'biuro/lampka.png', lx, y - 23.4, { px: 10 })
    if (lamp) {
      if (!this.dark) {
        gleam(ctx, '255, 190, 100', lx, y - 12, 26 + Math.sin(t * 7) * 0.4, 20)
        gleam(ctx, '255, 220, 150', lx, y - 13, 7, 4)
      }
    } else {
    if (!this.dark) ctxAlpha(ctx, 0.25, () => { for (let dy = 0; dy < 12; dy += PX) box(ctx, '#ffe391', lx - 7 - dy * 0.5, y - 13 + dy, 14 + dy, PX) })
    box(ctx, INK, lx - 5, y - 2.4, 10, 2.4)
    box(ctx, GOLD[1], lx - 4.4, y - 2, 8.8, 1.4)
    line(ctx, GOLD[1], lx - 0.6, y - 14, lx - 0.6, y - 2, 1.4)
    for (let dy = 0; dy < 7; dy += PX) {
      box(ctx, INK, lx - 4 - dy * 0.6, y - 20 + dy, 8 + dy * 1.2, PX)
      box(ctx, dy < 1 ? '#a9d65c' : dy > 5.6 && !this.dark ? '#ffe391' : '#4a9640', lx - 3.4 - dy * 0.6, y - 20 + dy, 6.8 + dy * 1.2, PX)
    }
    line(ctx, GOLD[2], lx + 5, y - 13, lx + 5, y - 9, PX)
    }
    // Stos listów rośnie razem ze skrzynką
    const pile = Math.max(1, Math.min(7, mood.letters))
    const px = cx - half + 25
    this.spots.poczta = { x: px - 7, y: y - 5 - pile * 2.4, w: 15, h: 5 + pile * 2.4 }
    for (let i = 0; i < pile; i++) letter(ctx, px + (i % 2) * 1.4, y - 3 - i * 2.4 + lift(20 + i))
    // Kubek
    const ux = cx + half - (half > 56 ? 22 : 12)
    const uy = y + lift(5)
    this.spots.kubek = { x: ux - 1, y: y - 12, w: 11, h: 12 }
    if (!stamp(ctx, 'biuro/kubek.png', ux - 1, uy - 11.6)) {
    box(ctx, INK, ux - 0.4, uy - 8, 8, 8)
    box(ctx, INK, ux + 7, uy - 6.4, 3.2, 4.8)
    box(ctx, '#e6c48a', ux + 7.6, uy - 5.2, 1.2, 2.4)
    box(ctx, '#57aee0', ux, uy - 7.6, 7.2, 7.2)
    box(ctx, '#cdeffa', ux, uy - 7.6, 0.8, 7.2)
    disc(ctx, '#ffe391', ux + 3.8, uy - 3.4, 1.4, 1.2)
    disc(ctx, '#ffe391', ux + 3.8, uy - 4.8, 0.8, 1)
    }
    if (sleek(ctx)) for (let i = 0; i < 3; i++) gleam(ctx, '150, 150, 150', ux + 4 + Math.sin(t * 2.5 + i) * 1.5, uy - 12 - i * 3, 2.4, 3)
    else for (let i = 0; i < 3; i++) box(ctx, '#fffaea', ux + 3 + Math.sin(t * 2.5 + i) * 1.5, uy - 11 - i * 3, 0.8, 2)
    if (half <= 56) return
    // Gumowa kaczuszka i guzik, którego nie wolno naciskać
    const hop = this.age('kaczka', t)
    // W wąskim oknie kaczuszka siada przed klawiaturą
    const dx = half > 66 ? cx - half + 38 : cx + 2
    this.spots.kaczka = { x: dx - 5, y: y - 10, w: 11, h: 10 }
    duck(ctx, dx, y - 0.4 + lift(6) - (hop < 0.5 ? Math.sin((hop / 0.5) * Math.PI) * 5 : 0), 1)
    const gx = cx + half - 7
    const pressed = this.age('guzik', t) < 0.5
    this.spots.guzik = { x: gx - 6, y: y - 9, w: 12, h: 9 }
    if (stamp(ctx, 'biuro/guzik.png', gx, y + 0.3, { px: 7, py: 9.9, ky: pressed ? 0.8 : 1, kx: 1 })) return
    disc(ctx, INK, gx, y - 3.6, 4.4, pressed ? 2.4 : 4.4)
    disc(ctx, '#c94c3a', gx, y - 3.6, 3.8, pressed ? 1.8 : 3.8)
    if (!pressed) box(ctx, '#ffb893', gx - 2, y - 6.4, 1.6, 0.8)
    box(ctx, INK, gx - 6, y - 3.6, 12, 3.6)
    for (let i = 0; i < 7; i++) box(ctx, i % 2 ? INK : GOLD[2], gx - 5.6 + i * 1.6, y - 3.2, 1.6, 2.8)
  }

  /** Papierowe samoloty ze stosu poczty robią pętlę i lądują w taczce. */
  private planes(t: number, p: ReturnType<OfficeScene['plan']>): void {
    const age = this.age('poczta', t)
    if (age > 4) return
    for (let i = 0; i < 4; i++) {
      const at = (age - i * 0.35) / 2.6
      if (at <= 0 || at >= 1) continue
      const spot = (k: number) => {
        const loop = Math.max(0, Math.min(1, (k - 0.35) / 0.3)) * Math.PI * 2
        return [p.cx - p.half + 25 + (p.cart + 10 - p.cx + p.half) * k + Math.sin(loop) * 12, p.desk - 8 - Math.sin(k * Math.PI) * 30 - (1 - Math.cos(loop)) * 8 + i * 2]
      }
      const [[x, y], [nx]] = [spot(at), spot(at + 0.01)]
      const s = nx < x ? -1 : 1
      if (sleek(this.ctx)) {
        // Papierowy samolot: dwa skrzydła, jedno w cieniu
        for (const [color, tip] of [['#6d6454', 2.6], ['#b8a88a', -2.2]] as const) {
          this.ctx.fillStyle = color
          this.ctx.beginPath()
          this.ctx.moveTo(x + s * 5, y)
          this.ctx.lineTo(x - s * 4.5, y + tip)
          this.ctx.lineTo(x - s * 3, y + 0.4)
          this.ctx.fill()
        }
        continue
      }
      for (let k = 0; k < 7; k += PX) {
        box(this.ctx, INK, x + s * (3.5 - k) - 0.4, y - k * 0.35 - PX, 0.8, k * 0.6 + 0.8)
        box(this.ctx, k % 2 > 1 ? '#cdeffa' : '#fffaea', x + s * (3.5 - k), y - k * 0.35, PX, k * 0.5 + PX)
      }
    }
  }

  /** Zgaszona lampa: na ścianach świeci gwiazdozbiór Gruszki. */
  private night(t: number, p: ReturnType<OfficeScene['plan']>): void {
    const { ctx, w, h } = this
    ctxAlpha(ctx, 0.5, () => box(ctx, '#113240', 0, 0, w, h))
    const shape = [[0, -9], [3, -5], [4, 0], [7, 5], [5, 10], [0, 12], [-5, 10], [-7, 5], [-4, 0], [-3, -5], [0, -9]]
    const spots = p.rich ? [[p.cx + 58, h - 50], [p.cx - 48, h - 58]] : [[p.cx + 40, h - 52]]
    for (const [ox, oy] of spots) {
      for (let i = 0; i < shape.length - 1; i++) {
        const [[ax, ay], [bx, by]] = [shape[i], shape[i + 1]]
        line(ctx, '#56c2bd', ox + ax, oy + ay, ox + bx, oy + by, PX)
        disc(ctx, Math.sin(t * 2 + i) > 0 ? '#fffaea' : '#ffe391', ox + ax, oy + ay, 0.9)
      }
    }
    const [mx, my] = [p.cx + 23, p.desk - 11.5]
    if (sleek(ctx)) gleam(ctx, '255, 130, 40', mx, my - 1.5, 13)
    else {
      disc(ctx, '#ffe391', mx, my, 3.4, 3)
      disc(ctx, '#ffe391', mx, my - 3, 2, 2.4)
    }
    if (this.landed >= 0 || this.still) fine(ctx, p.cx - 16, h - 30, () => drawHalo(ctx, 0, -42.5 + Math.sin(t * 1.7) * 0.6, t * 1.6))
    for (let i = 0; i < 9; i++) {
      const [x, y] = [p.cx + Math.sin(t * 0.3 + i * 2.1) * w * 0.4, h - 34 + Math.sin(t * 0.7 + i) * 20]
      if (Math.sin(t * 2 + i * 1.7) > 0) box(ctx, '#dff0a0', x, y, 0.8, 0.8)
    }
  }

  private confetti(t: number): void {
    const age = t - this.won
    if (this.still || age < 0 || age > 7) return
    for (let i = 0; i < 90; i++) {
      const y = -10 + (age - noise(i + 2) * 2) * (28 + noise(i) * 26)
      if (y > 0) box(this.ctx, PARTY[i % 5], noise(i + 7) * this.w + Math.sin(t * 3 + i) * 4, y, Math.sin(t * 8 + i) > 0 ? 1.6 : 0.8, 1.2)
    }
  }

  /** Iskra na przedmiocie pod myszą. */
  private shine(t: number): void {
    const spot = this.hot && this.spots[this.hot]
    if (spot) for (const [dx, dy, wait] of [[0.15, 0.1, 0], [0.85, 0.2, 1.4], [0.8, 0.85, 2.8]]) if (this.still || Math.sin(t * 5 + wait) > 0) spark(this.ctx, spot.x + spot.w * dx, spot.y + spot.h * dy)
  }
}

function spark(ctx: Ctx, x: number, y: number): void {
  box(ctx, '#fffaea', x - 1.2, y, 2.8, PX)
  box(ctx, '#fffaea', x, y - 1.2, PX, 2.8)
}

/** Gumowa kaczuszka. x: środek, y: ziemia. */
function duck(ctx: Ctx, x: number, y: number, s: number): void {
  if (stamp(ctx, 'biuro/kaczka.png', x, y, { px: 6, py: 11.6, kx: s })) return
  const edge = s > 2 ? 1 : 0.5
  for (const [color, grow] of [[INK, edge], [GOLD[2], 0]] as const) {
    disc(ctx, color, x - 0.6 * s, y - 2.6 * s, 3.8 * s + grow, 2.4 * s + grow)
    disc(ctx, color, x - 3.8 * s, y - 4 * s, 1.2 * s + grow, 1.2 * s + grow)
    disc(ctx, color, x + 1.6 * s, y - 6.2 * s, 2.2 * s + grow, 2.1 * s + grow)
  }
  disc(ctx, GOLD[1], x - 1.2 * s, y - 2.4 * s, 1.8 * s, 1 * s)
  disc(ctx, GOLD[3], x + 1 * s, y - 7.2 * s, 0.8 * s, 0.6 * s)
  box(ctx, INK, x + 3.4 * s, y - 6.4 * s, 2.2 * s, 1.4 * s)
  box(ctx, '#ef6a50', x + 3.4 * s, y - 6.2 * s, 1.9 * s, 0.9 * s)
  box(ctx, INK, x + 2.2 * s, y - 7 * s, 0.9 * s, 0.9 * s)
}

/** Czapka Mikołaja. x: środek, y: górna krawędź futerka. */
export function hat(ctx: Ctx, x: number, y: number): void {
  if (stamp(ctx, 'biuro/czapka.png', x, y + 3.5, { px: 8, py: 15, kx: 0.95 })) return
  for (const [color, grow] of [[INK, 0.5], ['#c94c3a', 0]] as const) for (let i = 0; i < 9; i += 0.5) box(ctx, color, x - 5.5 + i * 0.75 - grow, y - i - grow, 11 - i * 1.05 + grow * 2, 0.5 + grow * 2)
  box(ctx, INK, x - 7, y - 0.5, 14, 4)
  box(ctx, '#fffaea', x - 6.5, y, 13, 3)
  disc(ctx, INK, x + 3.5, y - 9.5, 2.5)
  disc(ctx, '#fffaea', x + 3.5, y - 9.5, 2)
}

function crown(ctx: Ctx, x: number, y: number): void {
  if (stamp(ctx, 'biuro/korona.png', x, y + 3.5, { px: 8, py: 11 })) return
  box(ctx, INK, x - 6.5, y - 1.5, 13, 5)
  for (const dx of [-5, 0, 5]) {
    for (let i = 0; i < 5; i += 0.5) box(ctx, INK, x + dx - 2.5 + i * 0.4, y - 1 - i, 5 - i * 0.8, 0.5)
    for (let i = 0; i < 3.5; i += 0.5) box(ctx, GOLD[2], x + dx - 1.5 + i * 0.4, y - 1 - i, 3 - i * 0.8, 0.5)
    disc(ctx, '#ef6a50', x + dx, y - 5.5, 1)
  }
  box(ctx, GOLD[2], x - 6, y - 1, 12, 4)
  box(ctx, GOLD[3], x - 6, y - 1, 12, 0.5)
  for (const [dx, color] of [[-4, '#57aee0'], [0, '#c94c3a'], [4, '#57aee0']] as const) box(ctx, color, x + dx - 1, y + 0.5, 2, 1.5)
}

function letter(ctx: Ctx, x: number, y: number): void {
  if (stamp(ctx, 'biuro/list.png', x, y, { px: 7, py: 4.6, kx: 0.95 })) return
  box(ctx, INK, x - 6, y - 4, 12, 7.5)
  box(ctx, '#fffaea', x - 5.6, y - 3.6, 11.2, 6.7)
  for (let i = 0; i < 5.5; i += PX) for (const side of [-1, 1]) box(ctx, '#cc9558', x + side * (5.5 - i) - (side > 0 ? 0.5 : 0), y - 3.5 + i * 0.6, PX, PX)
  disc(ctx, '#c94c3a', x, y, 1.2)
}
