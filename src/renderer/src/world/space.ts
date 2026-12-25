import { WORLDS, type World } from '../../../shared/types'
import { MINI_H, miniAsh } from './ash'
import { emote } from './jobs'
import { gleam, own, within } from './prop'
import { density, fluid, onSkin, remember, sizeOf } from './skin'
import { blit, box, disc, gradient, fine, fit, INK, layer, pen, line, mix, noise, outlined, RES, SCALE, snap, tint, type Ctx, PX, due, glide, moved, zoomOf } from './pixel'

/** Wspólna pętla rysowania dla ekranów w kosmosie. */
export abstract class Scene {
  protected readonly ctx: Ctx
  protected readonly still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  private frame = 0
  private last = 0
  protected w = 1
  protected h = 1
  private sky: HTMLCanvasElement | null = null
  private readonly unlisten = onSkin(() => {
    this.forget()
    // Paczka mogła zmienić gęstość pikseli.
    this.resize(this.w * SCALE, this.h * SCALE)
  })

  constructor(canvas: HTMLCanvasElement) {
    this.ctx = pen(canvas)
    if (!this.still) this.frame = requestAnimationFrame(this.loop)
  }

  destroy(): void {
    cancelAnimationFrame(this.frame)
    this.unlisten()
  }

  /** Ile pikseli płótna ma piksel gry. Sceny, które liczą wprost w pikselach płótna, zostają przy gęstości paczki. */
  protected zoom(): number {
    return fluid()
  }

  /** Własne niebo z paczki. */
  protected backdrop(): string {
    return 'kosmos/niebo.jpg'
  }

  /** Zmieniła się paczka grafik: scena wyrzuca swoje gotowe obrazki. */
  protected forget(): void {}

  resize(width: number, height: number): void {
    this.w = width / SCALE
    this.h = height / SCALE
    fit(this.ctx, width, height, density(), this.zoom())
    this.sky = null
    this.redraw()
  }

  protected redraw(): void {
    if (this.still) this.paint(20)
  }

  private loop = (time: number): void => {
    this.frame = requestAnimationFrame(this.loop)
    if (!due(time - this.last)) return
    this.last = time
    this.paint(time / 1000)
  }

  private paint(t: number): void {
    this.sky ??= this.paintSky()
    blit(this.ctx, this.sky, 0, 0)
    for (let i = 0; i < this.w * 0.45; i++) {
      const glow = Math.sin(t * (0.5 + noise(i) * 1.6) + i * 2)
      if (glow < -0.2) continue
      const [x, y] = [noise(i + 0.3) * this.w, noise(i + 0.7) * this.h]
      const color = ['#fffaea', '#9be3d8', '#ffb893', '#ffe391'][i % 4]
      const size = i % 9 === 0 ? PX * 2 : PX
      box(this.ctx, color, x, y, size, size)
      if (glow > 0.9 && i % 5 === 0) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) box(this.ctx, color, x + dx * PX, y + dy * PX, PX, PX)
    }
    const fall = (t % 9) - 7.8
    if (fall > 0) {
      const from = noise(Math.floor(t / 9)) * this.w
      for (let i = 0; i < 24; i++) {
        ctxAlpha(this.ctx, 1 - i / 24, () => box(this.ctx, '#ffffff', from + fall * 120 - i * 1.4, 8 + fall * 60 - i * 0.7, 1, PX))
      }
    }
    this.draw(t)
  }

  private paintSky(): HTMLCanvasElement {
    const photo = own(this.backdrop())
    if (photo) {
      const c = layer(this.w, this.h, RES, density())
      cover(c, photo, 0, 0, this.w, this.h)
      return c.canvas
    }
    const c = layer(this.w, this.h, RES, density())
    gradient(c, ['#113240', '#17495a', '#1f6a78'], this.h)
    // Płaskie obłoki, o ton jaśniejsze od nieba
    for (let i = 0; i < 9; i++) {
      const [x, y, r] = [noise(i + 20) * this.w, noise(i + 50) * this.h, 10 + noise(i) * 16]
      const color = y < this.h / 3 ? '#17495a' : y < (this.h * 2) / 3 ? '#1f6a78' : '#2e949b'
      for (const [dx, dy, k] of [[-0.9, 0.12, 0.6], [0, 0, 1], [1, 0.1, 0.7]]) disc(c, color, x + dx * r, y + dy * r, r * k, r * k * 0.34)
    }
    return c.canvas
  }

  protected abstract draw(t: number): void
}

/** Wypełnia prostokąt obrazkiem bez zniekształcania: nadmiar wychodzi poza brzegi po równo. */
export function cover(ctx: Ctx, image: HTMLCanvasElement, x: number, y: number, w: number, h: number): void {
  const k = Math.min(image.width / w, image.height / h)
  ctx.save()
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, (image.width - w * k) / 2, (image.height - h * k) / 2, w * k, h * k, x, y, w, h)
  ctx.restore()
}

export function ctxAlpha(ctx: Ctx, alpha: number, paint: () => void): void {
  ctx.globalAlpha = alpha
  paint()
  ctx.globalAlpha = 1
}

const rgb = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))

/** Obracająca się kula: mapa przewija się pod stałym światłem. */
class Globe {
  readonly radius: number
  private readonly target: Ctx
  private readonly image: ImageData
  private readonly spots: Array<{ o: number; u: number; v: number; shade: number }> = []
  private readonly map: Uint8Array
  private readonly colors: number[][][]
  /** Mapa jest gęstsza od rysunku, żeby brzegi lądów miały piksele tej samej wielkości co reszta. */
  private readonly mapW: number

  constructor(radius: number, palette: string[], seed: number) {
    this.radius = radius
    const size = Math.ceil(radius * 2 * RES)
    this.target = layer(size / RES, size / RES)
    this.image = this.target.createImageData(size, size)
    this.mapW = radius > 25 ? 1024 : 512
    const [MAP_W, MAP_H] = [this.mapW, this.mapW / 2]
    // Gładki szum zamknięty w pierścień, żeby kontynenty nie miały szwu
    this.map = new Uint8Array(MAP_W * MAP_H)
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        const a = (x / MAP_W) * Math.PI * 2
        const v = y / MAP_H
        const land =
          Math.sin(a * 2 + seed + Math.sin(v * 9 + seed) * 1.6) + Math.sin(a * 3 - v * 11 + seed * 2) * 0.8 + Math.sin(a * 7 + v * 23 + seed) * 0.35 + Math.sin(a * 13 - v * 31) * 0.18
        const pole = Math.abs(v - 0.5) > 0.42 + Math.sin(a * 5) * 0.015
        this.map[y * MAP_W + x] = pole ? 4 : land > 1.15 ? 3 : land > 0.45 ? 2 : land > 0.2 ? 1 : 0
      }
    }
    const r = size / 2
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const [nx, ny] = [(x + 0.5 - r) / r, (y + 0.5 - r) / r]
        const d = nx * nx + ny * ny
        if (d > 1) continue
        const nz = Math.sqrt(1 - d)
        const light = nx * -0.5 + ny * -0.55 + nz * 0.67
        // Trzy płaskie tony: cień, baza i światło, z kratką 2x2 na granicy
        const level = light * 2.6 + 0.35 + ((x + y) % 2 - 0.5) * 0.12
        this.spots.push({
          o: (y * size + x) * 4,
          u: (Math.atan2(nx, nz) / (Math.PI * 2)) * MAP_W,
          v: Math.min(MAP_H - 1, Math.floor((Math.asin(ny) / Math.PI + 0.5) * MAP_H)),
          shade: Math.max(0, Math.min(2, Math.floor(level)))
        })
      }
    }
    this.colors = palette.map((color) => [0.42, 0, -0.38].map((k) => rgb(tint(k >= 0 ? color === '#fffaea' ? '#d9cdbb' : mix(color, INK, k) : mix(color, '#fffaea', -k)))))
  }

  draw(ctx: Ctx, x: number, y: number, turn: number): void {
    const MAP_W = this.mapW
    turn *= MAP_W / 256
    const { data } = this.image
    for (const { o, u, v, shade } of this.spots) {
      const at = (((Math.floor(u + turn) % MAP_W) + MAP_W) % MAP_W) + v * MAP_W
      const color = this.colors[this.map[at]][shade]
      data[o] = color[0]
      data[o + 1] = color[1]
      data[o + 2] = color[2]
      data[o + 3] = 255
    }
    this.target.putImageData(this.image, 0, 0)
    blit(ctx, this.target.canvas, x - this.radius, y - this.radius)
  }
}

interface Ball {
  readonly radius: number
  draw(ctx: Ctx, x: number, y: number, turn: number): void
}

/** Planeta z mapą. Zdjęcie z paczki ma gładkie światło i cień nocy, a flat trzy płaskie tony, jak planeta projektów. */
class Orb implements Ball {
  private readonly target: Ctx
  private readonly image: ImageData
  private readonly out: Uint32Array
  private readonly map: Uint8ClampedArray
  private readonly at: Uint32Array
  private readonly u: Uint16Array
  private readonly row: Uint32Array
  private readonly light: Uint16Array
  private readonly edge: Uint8Array
  private readonly wide: number

  constructor(readonly radius: number, map: HTMLCanvasElement, dense: number, flat = false) {
    this.target = layer(radius * 2, radius * 2, RES, Math.min(2, dense))
    const { width: size } = this.target.canvas
    this.wide = map.width
    this.map = map.getContext('2d')!.getImageData(0, 0, map.width, map.height).data
    this.image = this.target.createImageData(size, size)
    this.out = new Uint32Array(this.image.data.buffer)
    const r = size / 2
    const [at, u, row, light, edge]: number[][] = [[], [], [], [], []]
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const [nx, ny] = [(x + 0.5 - r) / (r - 0.5), (y + 0.5 - r) / (r - 0.5)]
        const d = nx * nx + ny * ny
        const cover = Math.min(1, Math.max(0, (1 - Math.sqrt(d)) * r + 0.5))
        if (!cover) continue
        const nz = Math.sqrt(Math.max(0, 1 - d))
        const lit = Math.max(0, nx * -0.55 + ny * -0.5 + nz * 0.67)
        at.push(y * size + x)
        u.push(Math.floor((Math.atan2(nx, nz) / (Math.PI * 2) + 1) * this.wide) % this.wide)
        row.push(Math.min(map.height - 1, Math.floor((Math.asin(Math.max(-1, Math.min(1, ny))) / Math.PI + 0.5) * map.height)) * this.wide)
        // Te same progi i ta sama kratka co w Globe
        const level = (nx * -0.5 + ny * -0.55 + nz * 0.67) * 2.6 + 0.35 + ((x + y) % 2 - 0.5) * 0.12
        light.push(Math.round((flat ? (level < 1 ? 0.6 : level < 2 ? 0.94 : 1.2) : 0.035 + 1.25 * lit ** 0.9) * 256))
        edge.push(Math.round(cover * 255))
      }
    }
    this.at = Uint32Array.from(at)
    this.u = Uint16Array.from(u)
    this.row = Uint32Array.from(row)
    this.light = Uint16Array.from(light)
    this.edge = Uint8Array.from(edge)
  }

  draw(ctx: Ctx, x: number, y: number, turn: number): void {
    const { map, wide, out, at, u, row, light, edge } = this
    const shift = (((Math.floor((turn * wide) / 256) % wide) + wide) % wide) | 0
    for (let i = 0; i < at.length; i++) {
      let column = u[i] + shift
      if (column >= wide) column -= wide
      const o = (row[i] + column) * 4
      const k = light[i]
      const [r, g, b] = [(map[o] * k) >> 8, (map[o + 1] * k) >> 8, (map[o + 2] * k) >> 8]
      out[at[i]] = (edge[i] << 24) | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r)
    }
    this.target.putImageData(this.image, 0, 0)
    blit(ctx, this.target.canvas, x - this.radius, y - this.radius)
  }
}

const sprouts = remember<string, HTMLCanvasElement>()

function sapling(): HTMLCanvasElement {
  const drawn = own('rekwizyty/sadzonka.png')
  if (drawn) return drawn
  const ready = sprouts.get('')
  if (ready) return ready
  const c = layer(24, 24)
  disc(c, '#6b432b', 12, 20, 7, 3)
  line(c, '#2f8f4e', 11.5, 7, 11.5, 19, 1.5)
  disc(c, '#74d17a', 7.5, 9, 4.5, 2.5)
  disc(c, '#53c07a', 16.5, 6.5, 4.5, 2.5)
  const sprout = outlined(c, INK, PX)
  sprouts.set('', sprout)
  return sprout
}

export interface PlanetTree {
  theme: number
  active: boolean
  working: number
  asks: number
}

export interface PlanetSpot {
  /** Miejsce drzewa i podpisu w pikselach ekranu. */
  x: number
  y: number
  labelX: number
  labelY: number
  /** Miejsce korzeni i kierunek, w którym rośnie drzewo. */
  footX: number
  footY: number
  angle: number
}

const planetGeometry = (width: number, height: number) => {
  const [w, h] = [width / SCALE, height / SCALE]
  const radius = Math.max(10, Math.min(w * 0.17, h * 0.27))
  return { cx: w / 2, cy: h * 0.62, radius }
}

/** Drzewa na trzech bokach kwadratowej planety: jedno albo dwa na górze, reszta po równo z lewej i prawej. */
function squareSpots(width: number, height: number, count: number): PlanetSpot[] {
  const { cx, cy, radius } = planetGeometry(width, height)
  const top = count % 2 ? 1 : 2
  const flank = (count - top) / 2
  // W wąskim oknie dwa górne podpisy ustępują tytułowi ekranu
  const aside = top === 2 && width < 1250 ? 0.35 : 0
  return Array.from({ length: count }, (_, i) => {
    const side = i < flank ? -1 : i < flank + top ? 0 : 1
    // Od środka boku, w stronę zgodną z ruchem wskazówek zegara. Boki zostawiają wolny dół na sąsiednie planety.
    const along = side ? ((side < 0 ? flank - 1 - i : i - flank - top) + 0.5) * Math.min(1.7 / flank, 0.9) - 1 : (i - flank - (top - 1) / 2) * 1.1 + aside
    const angle = (side * Math.PI) / 2
    const at = (distance: number) => (side ? [(cx + side * distance) * SCALE, (cy + along * radius) * SCALE] : [(cx + along * radius) * SCALE, (cy - distance) * SCALE])
    const [x, y] = at(radius + 20)
    const [labelX, labelY] = at(radius + MINI_H + 7 + Math.abs(side) * 16)
    const [footX, footY] = at(radius - 1)
    return { x, y, labelX, labelY, footX, footY, angle }
  })
}

/** Rozstawia drzewa wokół planety. Ostatnie miejsce jest na nową sadzonkę. */
export function planetSpots(width: number, height: number, count: number, world: World): PlanetSpot[] {
  if (world === 'blockbench') return squareSpots(width, height, count)
  const { cx, cy, radius } = planetGeometry(width, height)
  const step = Math.min(48, 310 / count)
  return Array.from({ length: count }, (_, i) => {
    const angle = ((i - (count - 1) / 2) * step * Math.PI) / 180
    const at = (distance: number) => [(cx + Math.sin(angle) * distance) * SCALE, (cy - Math.cos(angle) * distance) * SCALE]
    const [x, y] = at(radius + 20)
    const [labelX, labelY] = at(radius + MINI_H + 7 + Math.abs(Math.sin(angle)) * 16)
    const [footX, footY] = at(radius - 1)
    return { x, y, labelX, labelY, footX, footY, angle }
  })
}

/** Planety czekające na orbicie: poprzednia z lewej, następna z prawej. */
export const neighborsOf = (world: World): World[] => [WORLDS.length - 1, 1].map((step) => WORLDS[(WORLDS.indexOf(world) + step) % WORLDS.length])

/** Czekające planety stoją w dolnych rogach, nad strzałkami „Wstecz” i „Dalej”. W pikselach ekranu. */
export function neighborSpot(width: number, height: number, index: number): RepoSpot {
  const r = Math.max(9, Math.min(15, width / SCALE / 18)) * SCALE
  const x = Math.max(r + 48, 100)
  return { x: index ? width - x : x, y: height - r * 1.2 - 72, r }
}

/** Miejsce na orbicie. away: 0 z przodu, 1 i -1 w rogach, 1,5 za planetą na środku. small: 0 duża, 1 mała. */
function orbit(width: number, height: number, away: number): { x: number; y: number; radius: number; small: number } {
  const { cx, cy, radius } = planetGeometry(width, height)
  const corner = neighborSpot(width, height, 1)
  const angle = (away * Math.PI * 2) / 3
  const small = Math.min(1, (1 - Math.cos(angle)) / 1.5)
  const reach = (corner.x / SCALE - cx) / Math.sin((Math.PI * 2) / 3)
  const now = radius + (corner.r / SCALE - radius) * small
  // Duża planeta nie wyjeżdża w locie poza okno
  const room = Math.max(0, cx - now - 6)
  return { x: cx + Math.max(-room, Math.min(room, Math.sin(angle) * reach)), y: cy + (corner.y / SCALE - cy) * small, radius: now, small }
}

let bricks: HTMLCanvasElement | null = null

/** Mapa planety Roblox: ląd i morze z płytek, a wokół równika tor przeszkód z platform. */
function brickMap(): HTMLCanvasElement {
  if (bricks) return bricks
  const map = document.createElement('canvas')
  ;[map.width, map.height] = [1024, 512]
  const c = map.getContext('2d')!
  const size = 32
  const plate = (color: string, x: number, y: number, wide = 1) => {
    const [px, py] = [x * size, y * size]
    c.fillStyle = tint(mix(color, INK, 0.3))
    c.fillRect(px, py, size * wide, size)
    c.fillStyle = tint(color)
    c.fillRect(px, py, size * wide - 3, size - 3)
    for (let i = 0; i < wide; i++) {
      for (const [tone, d, r] of [[mix(color, INK, 0.22), 2, 8], [mix(color, '#fffaea', 0.3), 0, 8]] as const) {
        c.fillStyle = tint(tone)
        c.beginPath()
        c.arc(px + (i + 0.5) * size - 1.5 + d, py + size / 2 - 1.5 + d, r, 0, Math.PI * 2)
        c.fill()
      }
    }
  }
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 32; x++) {
      const [a, v] = [(x / 32) * Math.PI * 2, y / 16]
      const land = Math.sin(a * 2 + Math.sin(v * 9) * 1.2 + 1) + Math.sin(a * 3 - v * 8 + 2) * 0.7
      plate(y < 1 || y > 14 ? '#fffaea' : land > 1.1 ? '#4a9640' : land > 0.35 ? '#76bd4a' : land > 0.1 ? '#e6c48a' : land > -0.8 ? '#57aee0' : '#3a7fb8', x, y)
    }
  }
  // Platformy po trzy wypustki, z przerwą na skok, raz wyżej, raz niżej
  for (let i = 0; i < 8; i++) plate(i % 2 ? '#ffcb47' : '#ef6a50', i * 4, 7 + (i % 2), 3)
  return (bricks = map)
}

/** Świat z klocków widziany z góry. Kropki to miejsca, których jeszcze nie zbudowano. */
const BUILD = [
  '=-sggggGggs-====',
  '-sggtgGGGGgs-===',
  '-sgggGrrrGgs--==',
  'sggGGrwwrGtgs-==',
  'sgtGrrwwrGggs-==',
  'sggGGrrrGggs-===',
  '-sggtGGGgts-====',
  '=-sgg-gggs-===--',
  '==-ss--ss-===-ss',
  '====----====-sgg',
  '=-s-=======-sgtg',
  '-sgs-=====-sgGGg',
  '-sgts-====-sgGr.',
  '-sggs-=====-sg..',
  '=-ss-=======-...',
  '==--=======-....'
]
/** Wysokość, wierzch i bok klocka. */
const BLOCKS: Record<string, [number, string, string]> = {
  '=': [0, '#3a7fb8', '#2c5788'],
  '-': [0, '#57aee0', '#3a7fb8'],
  s: [0.7, '#e6c48a', '#a56c40'],
  g: [1.2, '#76bd4a', '#7d4c2e'],
  t: [2.6, '#2f8f4e', '#2f6b38'],
  G: [2.2, '#a9d65c', '#7d4c2e'],
  r: [3.4, '#a89a88', '#75675a'],
  w: [4.4, '#fffaea', '#a89a88']
}

/** Planeta Blockbench: sześcian w budowie. Rysuje się raz, a ruszają się tylko dolatujące klocki. */
class Cube implements Ball {
  private readonly image: HTMLCanvasElement
  /** Ta sama ściana bez obrysu, do obracanej kostki. W dziurze widać ziemię. */
  private readonly face: HTMLCanvasElement
  private readonly loose: HTMLCanvasElement[]
  private readonly cell: number
  /** Dzieli się na całe piksele gry, więc klocki nie mają szpar. */
  private readonly pad = 8

  constructor(readonly radius: number) {
    const { pad } = this
    const cell = (this.cell = (radius * 2) / BUILD.length)
    const c = layer(radius * 2 + pad * 2, radius * 2 + pad * 2)
    c.translate(pad, pad)
    const kind = (x: number, y: number) => BUILD[y]?.[x] ?? '.'
    const high = (x: number, y: number) => BLOCKS[kind(x, y)]?.[0] ?? 0
    // Na skraju planety klocki nie wystają, żeby jej bok był prosty
    const lift = (x: number, y: number) => (x && y ? high(x, y) : 0) * cell * 0.16
    BUILD.forEach((row, y) =>
      [...row].forEach((name, x) => {
        const [px, py] = [x * cell, y * cell]
        if (name === '.') {
          // Grubość ściany widać tam, gdzie brakuje klocka
          if (kind(x, y - 1) !== '.') box(c, '#5a3422', px, py, cell, cell * 0.4)
          if (kind(x - 1, y) !== '.') box(c, '#5a3422', px, py, cell * 0.4, cell)
          return
        }
        const [, face, side] = BLOCKS[name]
        // Światło z lewej góry, w schodkach co klocek
        const tone = (color: string) => (x + y < 8 ? mix(color, '#fffaea', 0.24) : x + y > 20 ? mix(color, INK, 0.3) : color)
        const up = lift(x, y)
        box(c, tone(side), px - up, py - up, cell + up, cell + up)
        box(c, tone(face), px - up, py - up, cell, cell)
        const [left, above] = [high(x - 1, y) - high(x, y), high(x, y - 1) - high(x, y)]
        const wide = Math.min(0.6, left * 0.22) * cell
        const tall = Math.min(0.6, above * 0.22) * cell
        if (x && left > 0) box(c, tone(mix(face, INK, 0.28)), px - up, py - up, wide, cell)
        if (y && above > 0) box(c, tone(mix(face, INK, 0.28)), px - up, py - up, cell, tall)
        const shine = tone(mix(face, '#fffaea', 0.45))
        if (left < 0) box(c, shine, px - up, py - up, PX, cell)
        if (above < 0) box(c, shine, px - up, py - up, cell, PX)
        // Fale: krótka kreska na co którymś klocku wody
        if (name === '=' && noise(x * 5.3 + y * 17.9) > 0.8) box(c, tone('#57aee0'), px + cell * 0.25, py + cell * 0.5, cell * 0.5, PX)
      })
    )
    this.image = outlined(c, INK, PX * 2)
    const face = layer(radius * 2, radius * 2)
    box(face, '#5a3422', 0, 0, radius * 2, radius * 2)
    blit(face, c.canvas, -pad, -pad)
    this.face = face.canvas
    this.loose = ['g', 'G', 'r', 's'].map((name) => {
      const [, face, side] = BLOCKS[name]
      const b = layer(cell * 1.4 + 3, cell * 1.4 + 3)
      box(b, side, 1.5, 1.5, cell * 1.3, cell * 1.3)
      box(b, face, 1.5, 1.5, cell, cell)
      box(b, mix(face, '#fffaea', 0.45), 1.5, 1.5, cell, PX)
      return outlined(b, INK, PX)
    })
  }

  /** Widok na wprost. ready: 0 klocki dopiero lecą, 1 są na miejscu. */
  draw(ctx: Ctx, x: number, y: number, turn: number, ready = 1): void {
    const { radius, cell, pad } = this
    blit(ctx, this.image, x - radius - pad, y - radius - pad)
    const places = [[14.2, 13.2], [15.6, 14.9], [13.2, 15.3], [16.6, 12.7]]
    const far = (1 - ready) * cell * 3
    ctxAlpha(ctx, ready, () =>
      this.loose.forEach((block, i) => {
        const [bx, by] = [x - radius + places[i][0] * cell, y - radius + places[i][1] * cell]
        blit(ctx, block, bx + far, by + far + Math.sin(turn * 0.25 + i * 1.7) * cell * 0.22)
      })
    )
  }

  /** Sześcian obrócony w bok i pochylony, w bryle. radius: połowa krawędzi. */
  spin(ctx: Ctx, x: number, y: number, radius: number, yaw: number, pitch: number): void {
    const half = Math.ceil(radius * 1.8) + 2
    const c = layer(half * 2, half * 2)
    const [sin, cos, up, flat] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)]
    const turn = ([px, py, pz]: number[]) => {
      const [tx, tz] = [px * cos + pz * sin, pz * cos - px * sin]
      return [tx, py * flat + tz * up, tz * flat - py * up]
    }
    const size = this.face.width
    // Kierunek w prawo i w dół każdej ściany oraz kierunek, w który patrzy
    const sides = [
      [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
      [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
      [[-1, 0, 0], [0, 1, 0], [0, 0, -1]],
      [[0, 0, 1], [0, 1, 0], [-1, 0, 0]],
      [[1, 0, 0], [0, 0, 1], [0, -1, 0]]
    ]
    for (const side of sides) {
      const [right, down, out] = side.map(turn)
      if (out[2] < 0.01) continue
      const k = (radius * 2) / size
      c.save()
      c.translate(half, half)
      c.transform(right[0] * k, right[1] * k, down[0] * k, down[1] * k, (out[0] - right[0] - down[0]) * radius, (out[1] - right[1] - down[1]) * radius)
      c.drawImage(this.face, 0, 0)
      // To samo światło co na kulach: z lewej góry
      const shade = 0.67 - (out[0] * -0.5 + out[1] * -0.55 + out[2] * 0.67)
      c.globalAlpha = Math.min(0.5, Math.abs(shade) * (shade > 0 ? 0.6 : 0.9))
      c.fillStyle = tint(shade > 0 ? INK : '#fffaea')
      c.fillRect(0, 0, size, size)
      c.restore()
    }
    blit(ctx, outlined(c, INK, PX * 2), x - half, y - half)
  }
}

/** Jak szybko układ dojeżdża do wybranej planety. Bez przeskakiwania celu. */
const PULL = 9

export class PlanetScene extends Scene {
  private world: World = 'zwykly'
  /** Każda planeta zabiera swoje drzewa w drogę. */
  private trees: Record<World, PlanetTree[]> = { zwykly: [], roblox: [], blockbench: [] }
  private hovered = -1
  private globes = new Map<string, Ball>()
  /** Obrót układu: numer planety z przodu. Rośnie bez końca, żeby obrót nie wracał naokoło. */
  private at: number | null = null
  private goal = 0
  private speed = 0
  private before = 0
  private calm = 0
  private yaw = 0.6
  private ready = 0

  protected override forget(): void {
    this.globes.clear()
    bricks = null
  }

  /** Planeta projektów ma kontynenty albo mapę z paczki, planeta Roblox klocki, a Blockbench jest sześcianem. */
  private ball(world: World, radius: number, role: 'big' | 'small'): Ball {
    const size = snap(radius, RES)
    const key = `${world}|${role}`
    const ready = this.globes.get(key)
    if (ready?.radius === size) return ready
    const photo = world === 'blockbench' ? null : own(world === 'roblox' ? 'kosmos/planeta-roblox.png' : 'kosmos/planeta.png')
    const map = photo ?? (world === 'roblox' ? brickMap() : null)
    const ball = world === 'blockbench' ? new Cube(size) : map ? new Orb(size, map, this.ctx.dense ?? 1, !photo) : new Globe(size, ['#57aee0', '#8fd6f2', '#76bd4a', '#a9d65c', '#fffaea'], 2.4)
    this.globes.set(key, ball)
    return ball
  }

  update(trees: PlanetTree[], hovered: number, world: World): void {
    const index = WORLDS.indexOf(world)
    if (this.at === null) this.at = this.goal = index
    else {
      // Krótszą drogą, licząc od ostatniego celu, więc kliknięcie w trakcie lotu po prostu zmienia kurs
      const count = WORLDS.length
      const step = (((index - this.goal) % count) + count) % count
      this.goal += step > count / 2 ? step - count : step
    }
    this.world = world
    this.trees[world] = trees
    this.hovered = hovered
    this.redraw()
  }

  /** Sprężyna: rusza z obecnego miejsca i z obecną prędkością. */
  private travel(t: number): number {
    const step = Math.min(0.05, Math.max(0, t - this.before))
    this.before = t
    let at = this.at ?? this.goal
    if (this.still) at = this.goal
    else
      for (let i = 0; i < 4; i++) {
        this.speed += ((this.goal - at) * PULL * PULL - this.speed * PULL * 2) * (step / 4)
        at += this.speed * (step / 4)
      }
    if (Math.abs(this.goal - at) < 0.0005 && Math.abs(this.speed) < 0.01) [at, this.speed] = [this.goal, 0]
    this.calm = at === this.goal ? this.calm + step : 0
    this.at = at
    return step
  }

  protected draw(t: number): void {
    const { w, h } = this
    const [width, height] = [w * SCALE, h * SCALE]
    const step = this.travel(t)
    const count = WORLDS.length
    WORLDS.map((world, i) => {
      const away = ((((i - this.at! + count / 2) % count) + count) % count) - count / 2
      return { world, ...orbit(width, height, away) }
    })
      .sort((a, b) => b.small - a.small)
      .forEach((place) => this.drawPlanet(place, t, step))
    // Duże wersje pozostałych planet powstają w spokojnej chwili, żeby lot nie szarpał
    if (this.calm > 0.8) {
      const { radius } = planetGeometry(width, height)
      const next = WORLDS.find((world) => !this.globes.has(`${world}|big`))
      if (next) this.ball(next, radius, 'big')
    }
  }

  private drawPlanet({ world, x, y, radius, small }: { world: World; x: number; y: number; radius: number; small: number }, t: number, step: number): void {
    const { ctx, w, h } = this
    const { cx, cy, radius: full } = planetGeometry(w * SCALE, h * SCALE)
    const little = neighborSpot(w * SCALE, h * SCALE, 0).r / SCALE
    const map = own('kosmos/planeta.png')
    // Drzewa wyrastają, gdy planeta dojeżdża na przód
    const grown = Math.max(0, 1 - small * 3.2) ** 2
    if (map) gleam(ctx, '120, 170, 190', x, y, radius * 1.32)
    else if (world !== 'blockbench') {
      if (small < 1) disc(ctx, '#2e949b', x, y, radius + 4 * (1 - small))
      disc(ctx, INK, x, y, radius + PX * 2)
    }
    if (grown) this.drawTrees(world, t, { x, y, k: radius / full, grown, cx, cy })
    if (world === 'blockbench') return this.drawCube(x, y, radius, small, t, step)
    const ball = radius < little * 1.2 ? this.ball(world, little, 'small') : this.ball(world, full, 'big')
    moved(ctx, x, y, () => {
      if (small > 0 && small < 1) ctx.scale(radius / ball.radius, radius / ball.radius)
      ball.draw(ctx, 0, 0, t * 5)
      // Chmury nad planetą
      if (map || world !== 'zwykly' || !grown) return
      ctxAlpha(ctx, grown, () => {
        for (let i = 0; i < 7; i++) {
          const at = (((t * 0.045 + noise(i)) % 1) * 2 - 1) * 1.15
          const row = (noise(i + 4) - 0.5) * 1.3
          if (Math.abs(at) > Math.sqrt(Math.max(0, 1 - row * row)) * 0.86) continue
          const wide = Math.sqrt(1 - at * at * 0.8)
          disc(ctx, '#ffffff', at * full, row * full, 6 * wide, 1.5)
          disc(ctx, '#ffffff', at * full + 2, row * full - 1.5, 3.5 * wide, 1.5)
        }
      })
    })
  }

  /** Na orbicie kostka się kręci, a z przodu staje równo ścianą do nas. */
  private drawCube(x: number, y: number, radius: number, small: number, t: number, step: number): void {
    const { ctx } = this
    const quarter = Math.PI / 2
    const front = Math.round(this.yaw / quarter) * quarter
    if (this.still) this.yaw = small ? 0.6 : 0
    else this.yaw += step * 0.4 * small + (front - this.yaw) * Math.min(1, step * 12) * (1 - small) ** 2
    if (small < 0.002 && Math.abs(front - this.yaw) < 0.01) {
      this.ready = this.still ? 1 : Math.min(1, this.ready + step * 3)
      const ball = this.ball('blockbench', radius, 'big') as Cube
      ball.draw(ctx, x, y, t * 5, 1 - (1 - this.ready) ** 3)
      return
    }
    this.ready = 0
    const { radius: full } = planetGeometry(this.w * SCALE, this.h * SCALE)
    const ball = this.ball('blockbench', small > 0.9 ? neighborSpot(this.w * SCALE, this.h * SCALE, 0).r / SCALE : full, small > 0.9 ? 'small' : 'big') as Cube
    ball.spin(ctx, x, y, radius * (1 - 0.2 * small), this.yaw, 0.55 * small)
  }

  private drawTrees(world: World, t: number, at: { x: number; y: number; k: number; grown: number; cx: number; cy: number }): void {
    const { ctx, w, h } = this
    const trees = this.trees[world]
    const mine = world === this.world
    planetSpots(w * SCALE, h * SCALE, trees.length + 1, world).forEach((spot, i) => {
      const tree = trees[i] as PlanetTree | undefined
      const hovered = mine && i === this.hovered
      const lively = hovered || tree?.active
      const lean = spot.angle + Math.sin(t * (lively ? 3 : 1.2) + i) * (lively ? 0.06 : 0.025)
      // Wskazane drzewo podskakuje, zamiast rosnąć, żeby piksele były równe
      const out = hovered ? 2 + Math.abs(Math.sin(t * 5)) * 2 : 0
      const footX = at.x + (spot.footX / SCALE + Math.sin(spot.angle) * out - at.cx) * at.k
      const footY = at.y + (spot.footY / SCALE - Math.cos(spot.angle) * out - at.cy) * at.k
      const [fx, fy] = [glide(ctx, footX) * RES, glide(ctx, footY) * RES]
      const image = tree ? miniAsh(tree.theme) : sapling()
      ctx.save()
      const zoom = zoomOf(ctx)
      ctx.setTransform(zoom, 0, 0, zoom, fx * zoom, fy * zoom)
      ctx.rotate(lean)
      if (at.grown < 1) ctx.scale(at.k * at.grown, at.k * at.grown)
      const size = sizeOf(image)
      const [wide, tall] = size ? [size.w * RES, size.h * RES] : [image.width, image.height]
      ctx.imageSmoothingEnabled = !!size
      ctx.drawImage(image, Math.round(-wide / 2), Math.round(-tall + (tree ? 2 : 4) * RES), wide, tall)
      ctx.restore()
      if (!tree || at.grown < 1) return
      const [ex, ey] = [fx / RES + Math.sin(lean) * 30 + 6, fy / RES - Math.cos(lean) * 30]
      if (tree.asks) fine(ctx, ex, ey - Math.abs(Math.sin(t * 4)) * 2, () => emote(ctx, '!', 0, 0))
      else if (tree.working) fine(ctx, ex, ey - Math.abs(Math.sin(t * 3)), () => emote(ctx, '♪', 0, 0))
    })
  }
}

const REPO_PALETTES = [
  ['#ef6a50', '#ff8f70', '#ffb893', '#ffd9bf', '#fffaea'],
  ['#57aee0', '#8fd6f2', '#76bd4a', '#a9d65c', '#fffaea'],
  ['#ff8f70', '#ffb893', '#ffe391', '#fdf0d0', '#fffaea'],
  ['#f0a52c', '#ffcb47', '#c9761d', '#cc9558', '#fffaea'],
  ['#2e949b', '#56c2bd', '#a9d65c', '#dff0a0', '#fffaea'],
  ['#c94c3a', '#ef6a50', '#f0a52c', '#ffcb47', '#fffaea'],
  ['#8fd6f2', '#cdeffa', '#56c2bd', '#9be3d8', '#fffaea'],
  ['#4a9640', '#76bd4a', '#ffcb47', '#ffe391', '#fffaea']
]
/** Kolor powietrza wokół planet ze zdjęciową mapą. */
const HAZE = ['200, 90, 50', '90, 150, 200', '200, 150, 110', '210, 140, 50', '70, 160, 140', '220, 80, 40', '140, 190, 210', '110, 160, 80']
const REPO_PLACES = [[0.5, 0.31], [0.79, 0.4], [0.2, 0.42], [0.85, 0.66], [0.48, 0.81], [0.16, 0.7], [0.72, 0.8], [0.28, 0.82]]

export interface RepoSpot {
  x: number
  y: number
  r: number
}

/** Miejsca planet w Galaktyce, w pikselach ekranu. Popularniejsze są większe. */
export function repoSpots(width: number, height: number, stars: number[]): RepoSpot[] {
  const fit = Math.min(1, width / 800)
  return stars.map((count, i) => {
    const [fx, fy] = REPO_PLACES[i % REPO_PLACES.length]
    return { x: width * fx, y: height * fy, r: Math.min(15, 6 + Math.log10(Math.max(10, count)) * 1.7) * SCALE * fit }
  })
}

export class GalaxyScene extends Scene {
  private stars: number[] = []
  private chosen = -1
  private globes = new Map<string, Ball>()

  protected override forget(): void {
    this.globes.clear()
  }

  update(stars: number[], chosen: number): void {
    this.stars = stars
    this.chosen = chosen
    this.redraw()
  }

  protected draw(t: number): void {
    const { ctx, w, h } = this
    const [cx, cy, size] = [w * 0.5, h * 0.58, Math.min(w, h * 1.5) * 0.5]
    // Spirala ze zdjęcia leży na boku, więc najpierw się kręci, a dopiero potem spłaszcza
    const spiral = own('kosmos/galaktyka.png')
    if (spiral) {
      ctx.save()
      ctx.translate(cx, cy)
      ctx.scale(1, 0.46)
      ctx.rotate(t * 0.025)
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = 0.72
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(spiral, -size * 1.25, -size * 1.25, size * 2.5, size * 2.5)
      ctx.restore()
    }
    // Spirala z gwiazd
    for (let i = 0; i < (spiral ? 160 : 620); i++) {
      const far = Math.sqrt(noise(i)) * size
      const arm = (i % 3) * ((Math.PI * 2) / 3)
      const angle = arm + far * 0.055 + (noise(i + 0.4) - 0.5) * 0.9 - t * (0.05 + 1.2 / (far + 14))
      const color = far < size * 0.25 ? '#ffe9b8' : ['#56c2bd', '#9be3d8', '#ffb893', '#fffaea'][i % 4]
      box(ctx, color, cx + Math.cos(angle) * far, cy + Math.sin(angle) * far * 0.46, i % 7 ? PX : PX * 2, i % 7 ? PX : PX * 2)
    }
    ctx.globalAlpha = 1
    if (spiral) gleam(ctx, '150, 96, 50', cx, cy, 20 + Math.sin(t) * 0.8, 10)
    else {
      disc(ctx, '#f0a52c', cx, cy, 9, 5.5)
      disc(ctx, '#ffcb47', cx, cy, 7, 4.2)
      disc(ctx, '#fffaea', cx, cy, 4, 2.4)
    }

    repoSpots(w * SCALE, h * SCALE, this.stars).forEach((spot, i) => {
      const [x, y, r] = [snap(spot.x / SCALE, RES), snap(spot.y / SCALE, RES), snap(spot.r / SCALE, RES)]
      const key = `${i % 8}|${r}`
      let globe = this.globes.get(key)
      const map = own(`kosmos/planeta-${(i % 8) + 1}.png`)
      if (!globe) this.globes.set(key, (globe = map ? new Orb(r, map, ctx.dense ?? 1) : new Globe(r, REPO_PALETTES[i % 8], i * 1.9 + 0.7)))
      const on = i === this.chosen
      const ringed = i % 3 === 0
      ctx.save()
      ctx.translate(0, glide(ctx, Math.sin(t * 0.9 + i * 1.7) * 1.2))
      if (ringed) this.drawRing(x, y, r, true)
      if (map) gleam(ctx, on ? '255, 196, 90' : HAZE[i % 8], x, y, r * (on ? 1.75 : 1.35))
      else {
        if (on) disc(ctx, '#ffcb47', x, y, r + PX * 6)
        disc(ctx, INK, x, y, r + PX * 2)
      }
      globe.draw(ctx, x, y, t * (6 + i))
      if (ringed) this.drawRing(x, y, r, false)
      ctx.restore()
    })
  }

  private drawRing(x: number, y: number, r: number, behind: boolean): void {
    const ring = own('kosmos/pierscien.png')
    if (ring) {
      const { ctx } = this
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(0.22)
      within(ctx, -r * 3, behind ? -r * 3 : 0, r * 6, r * 3, () => {
        ctx.scale(1, 0.28)
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(ring, -r * 2.2, -r * 2.2, r * 4.4, r * 4.4)
      })
      ctx.restore()
      return
    }
    for (let a = behind ? Math.PI : 0; a < (behind ? Math.PI * 2 : Math.PI); a += 0.03) {
      for (const [grow, color] of [[1.45, '#ffe391'], [1.6, '#f0a52c'], [1.75, '#ffb893']] as const) {
        box(this.ctx, color, x + Math.cos(a) * r * grow, y + Math.sin(a) * r * grow * 0.3 + Math.cos(a) * r * 0.25, PX * 3, PX * 2)
      }
    }
  }
}
