import type { World } from '../../../shared/types'
import { MINI_H, miniAsh } from './ash'
import { emote } from './jobs'
import { gleam, own, sleek, stamp, within } from './prop'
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

/** Planeta ze zdjęciową mapą z paczki, z gładkim światłem i cieniem nocy. */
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

  constructor(readonly radius: number, map: HTMLCanvasElement, dense: number) {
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
        light.push(Math.round((0.035 + 1.25 * lit ** 0.9) * 256))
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
  angle: number
}

const planetGeometry = (width: number, height: number) => {
  const [w, h] = [width / SCALE, height / SCALE]
  const radius = Math.max(10, Math.min(w * 0.17, h * 0.27))
  return { cx: w / 2, cy: h * 0.62, radius }
}

/** Rozstawia drzewa wokół planety. Ostatnie miejsce jest na nową sadzonkę. */
export function planetSpots(width: number, height: number, count: number): PlanetSpot[] {
  const { cx, cy, radius } = planetGeometry(width, height)
  const step = Math.min(48, 310 / count)
  return Array.from({ length: count }, (_, i) => {
    const angle = ((i - (count - 1) / 2) * step * Math.PI) / 180
    const at = (distance: number) => [(cx + Math.sin(angle) * distance) * SCALE, (cy - Math.cos(angle) * distance) * SCALE]
    const [x, y] = at(radius + 20)
    const [labelX, labelY] = at(radius + MINI_H + 7 + Math.abs(Math.sin(angle)) * 16)
    return { x, y, labelX, labelY, angle }
  })
}

/** Druga planeta, mniejsza, w lewym dolnym rogu. W pikselach ekranu. */
export function neighborSpot(width: number, height: number): RepoSpot {
  const r = Math.max(9, Math.min(15, width / SCALE / 18)) * SCALE
  return { x: Math.max(r + 48, 100), y: height - r - 84, r }
}

let bricks: HTMLCanvasElement | null = null

/** Mapa planety Roblox: równe klocki z wypustkami. */
function brickMap(): HTMLCanvasElement {
  if (bricks) return bricks
  const map = document.createElement('canvas')
  ;[map.width, map.height] = [1024, 512]
  const c = map.getContext('2d')!
  const size = 32
  const cell = (x: number, y: number, color: string) => {
    c.fillStyle = mix(color, '#000000', 0.3)
    c.fillRect(x, y, size, size)
    c.fillStyle = color
    c.fillRect(x, y, size - 3, size - 3)
    for (const [tone, d] of [[mix(color, '#000000', 0.25), 1.5], [mix(color, '#ffffff', 0.28), -1]] as const) {
      c.fillStyle = tone
      c.beginPath()
      c.arc(x + size / 2 - 1 + d, y + size / 2 - 1 + d, 8.5, 0, Math.PI * 2)
      c.fill()
    }
  }
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 32; x++) {
      const [a, v] = [(x / 32) * Math.PI * 2, y / 16]
      const land = Math.sin(a * 2 + Math.sin(v * 9) * 1.6 + 1) + Math.sin(a * 3 - v * 11 + 2) * 0.8
      const luck = noise(x * 7.3 + y * 31.7)
      const color = y < 1 || y > 14 ? '#f3f1ea' : land > 0.35 ? (luck > 0.86 ? '#ffcb47' : luck > 0.74 ? '#ef6a50' : luck > 0.4 ? '#76bd4a' : '#4a9640') : luck > 0.5 ? '#3f8fd0' : '#57aee0'
      cell(x * size, y * size, tint(color))
    }
  }
  return (bricks = map)
}

export class PlanetScene extends Scene {
  private world: World = 'zwykly'
  private trees: PlanetTree[] = []
  private hovered = -1
  private globes = new Map<World, Ball>()

  protected override forget(): void {
    this.globes.clear()
    bricks = null
  }

  /** Planeta projektów ma kontynenty albo mapę z paczki, a planeta Roblox klocki. */
  private ball(world: World, radius: number): Ball {
    const size = snap(radius, RES)
    const ready = this.globes.get(world)
    if (ready?.radius === size) return ready
    const map = own(world === 'roblox' ? 'kosmos/planeta-roblox.png' : 'kosmos/planeta.png') ?? (world === 'roblox' ? brickMap() : null)
    const ball = map ? new Orb(size, map, this.ctx.dense ?? 1) : new Globe(size, ['#57aee0', '#8fd6f2', '#76bd4a', '#a9d65c', '#fffaea'], 2.4)
    this.globes.set(world, ball)
    return ball
  }

  update(trees: PlanetTree[], hovered: number, world: World): void {
    if (world !== this.world) this.globes.clear()
    this.world = world
    this.trees = trees
    this.hovered = hovered
    this.redraw()
  }

  protected draw(t: number): void {
    const { ctx, w, h } = this
    const { cx, cy, radius } = planetGeometry(w * SCALE, h * SCALE)
    const map = own('kosmos/planeta.png')
    const globe = this.ball(this.world, radius)
    const next = neighborSpot(w * SCALE, h * SCALE)
    const [nx, ny, nr] = [next.x / SCALE, next.y / SCALE, next.r / SCALE]
    if (map) gleam(ctx, '120, 170, 190', nx, ny, nr * 1.32)
    else disc(ctx, INK, nx, ny, nr + PX * 2)
    this.ball(this.world === 'roblox' ? 'zwykly' : 'roblox', nr).draw(ctx, nx, ny, t * 5)
    // Obrys i pierścień powietrza
    if (map) gleam(ctx, '120, 170, 190', cx, cy, radius * 1.32)
    else {
      disc(ctx, '#2e949b', cx, cy, radius + 4)
      disc(ctx, INK, cx, cy, radius + PX * 2)
    }
    // Tęczowy most Bifrost za planetą
    const bridge = ['#ef6a50', '#f0a52c', '#ffcb47', '#76bd4a', '#56c2bd', '#57aee0']
    if (sleek(ctx)) this.bifrost(cx + radius * 0.5, cy + radius * 1.2, radius * 2.1, bridge)
    else ctxAlpha(ctx, 1, () => {
      bridge.forEach((color, i) => {
        for (let a = 0.12; a < 1.25; a += 0.008) {
          const r = radius * 2.1 - i * 1.6
          box(ctx, color, cx + radius * 0.7 + Math.cos(a) * r - radius * 0.2, cy + radius * 1.2 - Math.sin(a) * r, 1.6, 1.6)
        }
      })
    })
    this.drawMoon(t, cx, cy, radius, false)

    const spots = planetSpots(w * SCALE, h * SCALE, this.trees.length + 1)
    spots.forEach((spot, i) => {
      const tree = this.trees[i]
      const lively = i === this.hovered || tree?.active
      const lean = spot.angle + Math.sin(t * (lively ? 3 : 1.2) + i) * (lively ? 0.06 : 0.025)
      // Wskazane drzewo podskakuje, zamiast rosnąć, żeby piksele były równe
      const out = radius - 1 + (i === this.hovered ? 2 + Math.abs(Math.sin(t * 5)) * 2 : 0)
      const [fx, fy] = [glide(ctx, cx + Math.sin(spot.angle) * out) * RES, glide(ctx, cy - Math.cos(spot.angle) * out) * RES]
      const image = tree ? miniAsh(tree.theme) : sapling()
      ctx.save()
      const zoom = zoomOf(ctx)
      ctx.setTransform(zoom, 0, 0, zoom, fx * zoom, fy * zoom)
      ctx.rotate(lean)
      const size = sizeOf(image)
      const [wide, tall] = size ? [size.w * RES, size.h * RES] : [image.width, image.height]
      ctx.imageSmoothingEnabled = !!size
      ctx.drawImage(image, Math.round(-wide / 2), Math.round(-tall + (tree ? 2 : 4) * RES), wide, tall)
      ctx.restore()
      if (!tree) return
      const [ex, ey] = [fx / RES + Math.sin(lean) * 30 + 6, fy / RES - Math.cos(lean) * 30]
      if (tree.asks) fine(ctx, ex, ey - Math.abs(Math.sin(t * 4)) * 2, () => emote(ctx, '!', 0, 0))
      else if (tree.working) fine(ctx, ex, ey - Math.abs(Math.sin(t * 3)), () => emote(ctx, '♪', 0, 0))
    })
    globe.draw(ctx, cx, cy, t * 5)
    // Chmury nad planetą
    if (!map && this.world === 'zwykly') for (let i = 0; i < 7; i++) {
      const at = (((t * 0.045 + noise(i)) % 1) * 2 - 1) * 1.15
      const row = (noise(i + 4) - 0.5) * 1.3
      const edge = Math.sqrt(Math.max(0, 1 - row * row))
      if (Math.abs(at) > edge * 0.86) continue
      ctxAlpha(ctx, 1, () => {
        const [x, y] = [cx + at * radius, cy + row * radius]
        disc(ctx, '#ffffff', x, y, 6 * Math.sqrt(1 - at * at * 0.8), 1.5)
        disc(ctx, '#ffffff', x + 2, y - 1.5, 3.5 * Math.sqrt(1 - at * at * 0.8), 1.5)
      })
    }
    this.drawMoon(t, cx, cy, radius, true)
  }

  /** Tęcza na gęstym płótnie: półprzezroczyste łuki, które bledną ku końcom. */
  private bifrost(x: number, y: number, r: number, colors: string[]): void {
    const { ctx } = this
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.lineWidth = 2.6
    colors.forEach((color, i) => {
      const [red, green, blue] = rgb(tint(color))
      const fade = ctx.createLinearGradient(x + r * 0.99, y - r * 0.12, x + r * 0.32, y - r * 0.95)
      for (const [at, alpha] of [[0, 0], [0.35, 0.34], [0.7, 0.3], [1, 0]]) fade.addColorStop(at, `rgba(${red}, ${green}, ${blue}, ${alpha})`)
      ctx.strokeStyle = fade
      ctx.beginPath()
      ctx.arc(x, y, r - i * 1.6, -1.25, -0.12)
      ctx.stroke()
    })
    ctx.restore()
  }

  private drawMoon(t: number, cx: number, cy: number, radius: number, front: boolean): void {
    const a = t * 0.25
    if (Math.sin(a) > 0 !== front) return
    const [x, y] = [cx + Math.cos(a) * radius * 1.9, cy + Math.sin(a) * radius * 0.45 + radius * 0.3]
    if (stamp(this.ctx, 'kosmos/ksiezyc.png', x, y, { px: 8, py: 8 })) return
    moved(this.ctx, x, y, () => {
      disc(this.ctx, '#a56c40', 0.5, 0.5, 7)
      disc(this.ctx, '#fdf0d0', -0.5, -0.5, 6.5)
      for (const [dx, dy, r] of [[-2, -1, 1.5], [2, 2, 1], [1.5, -3, 1]]) disc(this.ctx, '#e6c48a', dx, dy, r)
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
