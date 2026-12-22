import { MINI_H, MINI_W, miniAsh } from './ash'
import { emote } from './jobs'
import { blit, box, disc, gradient, INK, layer, line, mix, noise, outlined, RES, SCALE, snap, type Ctx } from './pixel'

const FPS = 24

/** Wspólna pętla rysowania dla ekranów w kosmosie. */
abstract class Scene {
  protected readonly ctx: Ctx
  private readonly canvas: HTMLCanvasElement
  private readonly still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  private frame = 0
  private last = 0
  protected w = 1
  protected h = 1
  private sky: HTMLCanvasElement | null = null

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')!
    if (!this.still) this.frame = requestAnimationFrame(this.loop)
  }

  destroy(): void {
    cancelAnimationFrame(this.frame)
  }

  resize(width: number, height: number): void {
    this.w = width / SCALE
    this.h = height / SCALE
    this.canvas.width = Math.ceil(this.w * RES)
    this.canvas.height = Math.ceil(this.h * RES)
    this.ctx.imageSmoothingEnabled = false
    this.ctx.setTransform(RES, 0, 0, RES, 0, 0)
    this.sky = null
    this.redraw()
  }

  protected redraw(): void {
    if (this.still) this.paint(20)
  }

  private loop = (time: number): void => {
    this.frame = requestAnimationFrame(this.loop)
    if (time - this.last < 1000 / FPS - 4) return
    this.last = time
    this.paint(time / 1000)
  }

  private paint(t: number): void {
    this.sky ??= this.paintSky()
    blit(this.ctx, this.sky, 0, 0)
    for (let i = 0; i < this.w * 0.7; i++) {
      const glow = Math.sin(t * (0.5 + noise(i) * 1.6) + i * 2)
      if (glow < -0.2) continue
      const [x, y] = [noise(i + 0.3) * this.w, noise(i + 0.7) * this.h]
      const color = ['#ffffff', '#bfe4ff', '#ffd9f2', '#fff0b8'][i % 4]
      const size = i % 9 === 0 ? 1 : 0.5
      box(this.ctx, color, x, y, size, size)
      if (glow > 0.9 && i % 5 === 0) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) box(this.ctx, color, x + dx, y + dy, 0.5, 0.5)
    }
    const fall = (t % 9) - 7.8
    if (fall > 0) {
      const from = noise(Math.floor(t / 9)) * this.w
      for (let i = 0; i < 24; i++) {
        ctxAlpha(this.ctx, 1 - i / 24, () => box(this.ctx, '#ffffff', from + fall * 120 - i * 1.4, 8 + fall * 60 - i * 0.7, 1, 0.5))
      }
    }
    this.draw(t)
  }

  private paintSky(): HTMLCanvasElement {
    const c = layer(this.w, this.h)
    gradient(c, ['#0b0d2b', '#1c1650', '#3a1f6b', '#16204f'], this.h, 22)
    // Mgławice
    for (let i = 0; i < 26; i++) {
      const color = ['#7a3fb0', '#2f6fb5', '#c0508f', '#2f9a9a'][i % 4]
      ctxAlpha(c, 0.07, () => disc(c, color, noise(i + 20) * this.w, noise(i + 50) * this.h, 14 + noise(i) * 34, 8 + noise(i + 5) * 18))
    }
    return c.canvas
  }

  protected abstract draw(t: number): void
}

function ctxAlpha(ctx: Ctx, alpha: number, paint: () => void): void {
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
  private static readonly MAP_W = 256
  private static readonly MAP_H = 128

  constructor(radius: number, palette: string[], seed: number) {
    this.radius = radius
    const size = Math.ceil(radius * 2 * RES)
    this.target = layer(size / RES, size / RES)
    this.image = this.target.createImageData(size, size)
    const { MAP_W, MAP_H } = Globe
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
    const dither = [0, 2, 3, 1]
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const [nx, ny] = [(x + 0.5 - r) / r, (y + 0.5 - r) / r]
        const d = nx * nx + ny * ny
        if (d > 1) continue
        const nz = Math.sqrt(1 - d)
        const light = nx * -0.5 + ny * -0.55 + nz * 0.67
        const level = light * 5 + 0.4 + (dither[(y % 2) * 2 + (x % 2)] - 1.5) * 0.18
        this.spots.push({
          o: (y * size + x) * 4,
          u: (Math.atan2(nx, nz) / (Math.PI * 2)) * MAP_W,
          v: Math.min(MAP_H - 1, Math.floor((Math.asin(ny) / Math.PI + 0.5) * MAP_H)),
          shade: Math.max(0, Math.min(5, Math.floor(level)))
        })
      }
    }
    this.colors = palette.map((color) => [0.62, 0.45, 0.28, 0.12, 0, -0.16].map((k) => rgb(k >= 0 ? mix(color, '#15123f', k) : mix(color, '#ffffff', -k))))
  }

  draw(ctx: Ctx, x: number, y: number, turn: number): void {
    const { MAP_W } = Globe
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

let sprout: HTMLCanvasElement | null = null

function sapling(): HTMLCanvasElement {
  if (sprout) return sprout
  const c = layer(24, 24)
  disc(c, '#6b432b', 12, 20, 7, 3)
  line(c, '#2f8f4e', 11.5, 7, 11.5, 19, 1.5)
  disc(c, '#74d17a', 7.5, 9, 4.5, 2.5)
  disc(c, '#53c07a', 16.5, 6.5, 4.5, 2.5)
  sprout = outlined(c, INK, 0.5)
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

export class PlanetScene extends Scene {
  private trees: PlanetTree[] = []
  private hovered = -1
  private globe: Globe | null = null

  update(trees: PlanetTree[], hovered: number): void {
    this.trees = trees
    this.hovered = hovered
    this.redraw()
  }

  protected draw(t: number): void {
    const { ctx, w, h } = this
    const { cx, cy, radius } = planetGeometry(w * SCALE, h * SCALE)
    if (this.globe?.radius !== snap(radius)) this.globe = new Globe(snap(radius), ['#3a8fd0', '#56b5e6', '#58b868', '#8fd977', '#f4fbff'], 2.4)
    // Atmosfera
    for (let i = 4; i > 0; i--) ctxAlpha(ctx, 0.06, () => disc(ctx, '#8fe0ff', cx, cy, radius + i * 3))
    // Tęczowy most Bifrost za planetą
    const bridge = ['#ff7a8f', '#ffb45f', '#ffe77a', '#7fe08f', '#6fc3ff', '#b08cff']
    ctxAlpha(ctx, 0.5, () => {
      bridge.forEach((color, i) => {
        for (let a = 0.12; a < 1.25; a += 0.012) {
          const r = radius * 2.1 - i * 1.6
          if (noise(Math.floor(a * 60) + i + Math.floor(t * 3)) > 0.12) box(ctx, color, cx + radius * 0.7 + Math.cos(a) * r - radius * 0.2, cy + radius * 1.2 - Math.sin(a) * r, 1.5, 1.5)
        }
      })
    })
    this.drawMoon(t, cx, cy, radius, false)

    const spots = planetSpots(w * SCALE, h * SCALE, this.trees.length + 1)
    spots.forEach((spot, i) => {
      const tree = this.trees[i]
      const lively = i === this.hovered || tree?.active
      ctx.save()
      ctx.translate(snap(cx + Math.sin(spot.angle) * (radius - 1)), snap(cy - Math.cos(spot.angle) * (radius - 1)))
      ctx.rotate(spot.angle + Math.sin(t * (lively ? 3 : 1.2) + i) * (lively ? 0.06 : 0.025))
      if (lively) for (let ring = 3; ring > 0; ring--) ctxAlpha(ctx, 0.09, () => disc(ctx, '#fff0a0', 0, -26, 16 + ring * 4 + Math.sin(t * 2)))
      if (tree) {
        const size = i === this.hovered ? 1.12 : 1
        const image = miniAsh(tree.theme)
        ctx.drawImage(image, (-MINI_W / 2) * size, -(MINI_H - 2) * size, MINI_W * size, MINI_H * size)
        if (tree.asks) emote(ctx, '!', 9, -30 - Math.abs(Math.sin(t * 4)) * 2)
        else if (tree.working) emote(ctx, '♪', 9, -30 - Math.abs(Math.sin(t * 3)))
      } else {
        // Sadzonka: tu wyrośnie nowy ogród
        const image = sapling()
        ctx.drawImage(image, -12, -20, 24, 24)
        ctxAlpha(ctx, 0.5 + Math.sin(t * 3) * 0.3, () => disc(ctx, '#fff6b0', 0, -18, 1.5))
      }
      ctx.restore()
    })
    this.globe.draw(ctx, cx, cy, t * 5)
    // Chmury nad planetą
    for (let i = 0; i < 7; i++) {
      const at = (((t * 0.045 + noise(i)) % 1) * 2 - 1) * 1.15
      const row = (noise(i + 4) - 0.5) * 1.3
      const edge = Math.sqrt(Math.max(0, 1 - row * row))
      if (Math.abs(at) > edge * 0.86) continue
      ctxAlpha(ctx, 0.75, () => {
        const [x, y] = [cx + at * radius, cy + row * radius]
        disc(ctx, '#ffffff', x, y, 6 * Math.sqrt(1 - at * at * 0.8), 1.5)
        disc(ctx, '#ffffff', x + 2, y - 1.5, 3.5 * Math.sqrt(1 - at * at * 0.8), 1.5)
      })
    }
    this.drawMoon(t, cx, cy, radius, true)
  }

  private drawMoon(t: number, cx: number, cy: number, radius: number, front: boolean): void {
    const a = t * 0.25
    if (Math.sin(a) > 0 !== front) return
    const [x, y] = [cx + Math.cos(a) * radius * 1.9, cy + Math.sin(a) * radius * 0.45 + radius * 0.3]
    disc(this.ctx, '#5f5a86', x + 0.5, y + 0.5, 7)
    disc(this.ctx, '#d9d3ef', x - 0.5, y - 0.5, 6.5)
    for (const [dx, dy, r] of [[-2, -1, 1.5], [2, 2, 1], [1.5, -3, 1]]) disc(this.ctx, '#b3aad2', x + dx, y + dy, r)
  }
}

const REPO_PALETTES = [
  ['#c9567f', '#e07a9a', '#ffb07a', '#ffd79a', '#fff2dc'],
  ['#3a7fd0', '#5aa9e6', '#7fe0c0', '#c8ffd8', '#ffffff'],
  ['#7a55c9', '#9a78e0', '#d79aff', '#ffd0ff', '#fff0ff'],
  ['#d98a3a', '#eba75a', '#ffd76a', '#fff0a8', '#fffbe0'],
  ['#2f9a86', '#4fbfa0', '#a8e67a', '#e0ffa0', '#f8ffe8'],
  ['#b84a4a', '#d96a5a', '#f0a070', '#ffd0a0', '#fff0e0'],
  ['#4a5fb8', '#6a80d9', '#9ab8ff', '#d0e4ff', '#ffffff'],
  ['#5c8f3a', '#7fb44f', '#c9d96a', '#f0f0a0', '#ffffe8']
]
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
  private globes = new Map<string, Globe>()

  update(stars: number[], chosen: number): void {
    this.stars = stars
    this.chosen = chosen
    this.redraw()
  }

  protected draw(t: number): void {
    const { ctx, w, h } = this
    const [cx, cy, size] = [w * 0.5, h * 0.58, Math.min(w, h * 1.5) * 0.5]
    for (let i = 5; i > 0; i--) ctxAlpha(ctx, 0.06, () => disc(ctx, '#ffd9a0', cx, cy, i * 6, i * 3))
    // Spirala z gwiazd
    for (let i = 0; i < 1500; i++) {
      const far = Math.sqrt(noise(i)) * size
      const arm = (i % 3) * ((Math.PI * 2) / 3)
      const angle = arm + far * 0.055 + (noise(i + 0.4) - 0.5) * 0.9 - t * (0.05 + 1.2 / (far + 14))
      const color = far < size * 0.25 ? '#ffe9b8' : ['#8fc8ff', '#d79aff', '#ff9ccf', '#ffffff'][i % 4]
      ctx.globalAlpha = 0.35 + noise(i + 0.9) * 0.6
      box(ctx, color, cx + Math.cos(angle) * far, cy + Math.sin(angle) * far * 0.46, i % 7 ? 0.5 : 1, i % 7 ? 0.5 : 1)
    }
    ctx.globalAlpha = 1
    disc(ctx, '#fff6d8', cx, cy, 5, 3.5)

    repoSpots(w * SCALE, h * SCALE, this.stars).forEach((spot, i) => {
      const [x, y, r] = [spot.x / SCALE, spot.y / SCALE + Math.sin(t * 0.9 + i * 1.7) * 1.2, snap(spot.r / SCALE)]
      const key = `${i % 8}|${r}`
      let globe = this.globes.get(key)
      if (!globe) this.globes.set(key, (globe = new Globe(r, REPO_PALETTES[i % 8], i * 1.9 + 0.7)))
      const on = i === this.chosen
      for (let ring = 3; ring > 0; ring--) ctxAlpha(ctx, on ? 0.16 : 0.05, () => disc(ctx, on ? '#fff0a0' : REPO_PALETTES[i % 8][1], x, y, r + ring * 2))
      const ringed = i % 3 === 0
      if (ringed) this.drawRing(x, y, r, true)
      globe.draw(ctx, x, y, t * (6 + i))
      if (ringed) this.drawRing(x, y, r, false)
    })
  }

  private drawRing(x: number, y: number, r: number, behind: boolean): void {
    for (let a = behind ? Math.PI : 0; a < (behind ? Math.PI * 2 : Math.PI); a += 0.03) {
      for (const [grow, color] of [[1.45, '#ffe2b0'], [1.6, '#d9a0c8'], [1.75, '#9fb8ff']] as const) {
        box(this.ctx, color, x + Math.cos(a) * r * grow, y + Math.sin(a) * r * grow * 0.3 + Math.cos(a) * r * 0.25, 1, 0.5)
      }
    }
  }
}
