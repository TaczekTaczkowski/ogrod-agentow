import { foliage } from './ash'
import { dryLeaf, sleek } from './prop'
import { art, blit, box, disc, gradient, INK, layer, line, mix, moved, noise, outlined, RES, snap, type Ctx, PX } from './pixel'

interface Theme {
  sky: string[]
  orb: string
  halo: string
  mountains: [string, string]
  snow: string
  hills: [string, string]
  grass: [string, string, string]
  path: [string, string, string]
  blossom: [string, string, string]
  castle: [string, string]
  roof: string
  cloud: [string, string]
  crystal: [string, string]
  /** Ile gwiazd i świetlików, 0-1. */
  dark: number
  winter?: boolean
}

/** Zimowa noc na Wigilię. Nie należy do wyglądów, które dostają ogrody. */
export const WINTER = 3

export const THEMES: Theme[] = [
  {
    sky: ['#8fd6f2', '#cdeffa', '#fdf0d0', '#ffd9bf'], orb: '#ffe391', halo: '#fffaea',
    mountains: ['#9be3d8', '#56c2bd'], snow: '#fffaea', hills: ['#dff0a0', '#a9d65c'],
    grass: ['#76bd4a', '#4a9640', '#a9d65c'], path: ['#f6deb0', '#e6c48a', '#fdf0d0'],
    blossom: ['#ffb893', '#ff8f70', '#ffd9bf'], castle: ['#fdf0d0', '#e6c48a'], roof: '#c94c3a',
    cloud: ['#fffaea', '#fdf0d0'], crystal: ['#7fe3f5', '#d8fbff'], dark: 0.15
  },
  {
    sky: ['#ef6a50', '#ff8f70', '#ffb893', '#ffe391'], orb: '#fffaea', halo: '#ffe391',
    mountains: ['#c94c3a', '#8f3029'], snow: '#ffd9bf', hills: ['#4a9640', '#2f6b38'],
    grass: ['#76bd4a', '#4a9640', '#a9d65c'], path: ['#e6c48a', '#cc9558', '#f6deb0'],
    blossom: ['#a9d65c', '#76bd4a', '#dff0a0'], castle: ['#ffd9bf', '#ffb893'], roof: '#8f3029',
    cloud: ['#ffe391', '#ffd9bf'], crystal: ['#9be3d8', '#d8f6ee'], dark: 0.3
  },
  {
    sky: ['#113240', '#17495a', '#1f6a78', '#2e949b'], orb: '#fdf0d0', halo: '#ffe391',
    mountains: ['#1f6a78', '#17495a'], snow: '#9be3d8', hills: ['#2f6b38', '#1f4a33'],
    grass: ['#2f6b38', '#1f4a33', '#4a9640'], path: ['#cc9558', '#a56c40', '#e6c48a'],
    blossom: ['#ff8f70', '#ef6a50', '#ffb893'], castle: ['#57aee0', '#3a7fb8'], roof: '#c94c3a',
    cloud: ['#2e949b', '#1f6a78'], crystal: ['#69f0d8', '#d9fff7'], dark: 1
  },
  {
    sky: ['#113240', '#17495a', '#2c5788', '#3a7fb8'], orb: '#fdf0d0', halo: '#fffaea',
    mountains: ['#57aee0', '#3a7fb8'], snow: '#fffaea', hills: ['#8fd6f2', '#57aee0'],
    grass: ['#cdeffa', '#8fd6f2', '#fffaea'], path: ['#d9cdbb', '#a89a88', '#fdf0d0'],
    blossom: ['#fffaea', '#cdeffa', '#fffaea'], castle: ['#57aee0', '#3a7fb8'], roof: '#fffaea',
    cloud: ['#3a7fb8', '#2c5788'], crystal: ['#69f0d8', '#d9fff7'], dark: 1, winter: true
  }
]

const HORIZON = 112

/** Ożywione tło: niebo, zamek, latające wyspy i łąka. Rośnie razem z oknem. */
export class Backdrop {
  private readonly back: Ctx
  private readonly front: Ctx
  private readonly theme: Theme
  private readonly clouds: HTMLCanvasElement[]
  private readonly islands: HTMLCanvasElement[]
  private readonly w: number
  private readonly h: number

  constructor(width: number, height: number, themeIndex: number) {
    this.w = width
    this.h = height
    this.theme = THEMES[themeIndex] ?? THEMES[0]
    this.back = layer(width, height)
    this.front = layer(width, height)
    this.clouds = [0, 1, 2].map((i) => this.makeCloud(i))
    this.islands = [this.makeIsland(24), this.makeIsland(15)]
    this.paintBack()
    this.paintFront()
  }

  private get horizon(): number {
    return this.h - HORIZON
  }

  drawBehind(ctx: Ctx, t: number): void {
    const { w, horizon, theme } = this
    const cx = w / 2
    blit(ctx, this.back.canvas, 0, 0)

    // Mrugające gwiazdy
    for (let i = 0; i < w * 0.35 * theme.dark; i++) {
      const glow = Math.sin(t * (0.6 + noise(i) * 1.8) + i)
      if (glow < -0.3) continue
      const [x, y] = [noise(i + 40) * w, noise(i + 90) * horizon * 0.62]
      box(ctx, glow > 0.75 ? '#ffffff' : theme.halo, x, y)
      if (glow > 0.96) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) box(ctx, theme.halo, x + dx, y + dy)
    }
    // Spadająca gwiazda
    const fall = (t % 23) - 20
    if (fall > 0 && fall < 0.9 && theme.dark > 0.4) {
      for (let i = 0; i < 9; i++) box(ctx, i < 2 ? '#ffffff' : theme.halo, cx - 90 + fall * 110 - i * 2, 6 + fall * 34 - i)
    }
    // Zorza w nocnym ogrodzie
    if (theme.dark === 1) {
      ctx.globalAlpha = 0.5
      for (let x = 0; x < w; x += 2) {
        const top = 16 + Math.sin(x * 0.03 + t * 0.35) * 8 + Math.sin(x * 0.011 - t * 0.2) * 7
        box(ctx, '#2e949b', x, top, 2, 16 + Math.sin(x * 0.09 + t) * 6)
      }
      ctx.globalAlpha = 1
    }

    this.clouds.forEach((cloud, i) => {
      const span = w + 80
      const x = ((noise(i + 7) * span + t * (1.1 + i * 0.7)) % span) - 60
      blit(ctx, cloud, x, 14 + i * 13)
    })

    // Smok na horyzoncie
    const flight = (t % 47) / 16
    if (flight < 1) moved(ctx, -20 + flight * (w + 40), horizon * 0.42 + Math.sin(t * 1.3) * 5, () => this.drawDragon(ctx, 0, 0, t))

    // Latające wyspy z wodospadami
    this.islands.forEach((island, i) => {
      const x = snap(cx + (i ? 62 : -190))
      moved(ctx, x, horizon * (i ? 0.6 : 0.42) + Math.sin(t * 0.7 + i * 2) * 2, () => {
        blit(ctx, island, 0, 0)
        const [fx, fy] = [i ? 6 : 34, 18]
        for (let j = 0; j < 26; j++) {
          if (noise(j * 3 + Math.floor(t * 9 - j * 0.6)) > j / 30) box(ctx, j % 3 ? '#bfe9ff' : '#ffffff', fx + (j % 2), fy + j, 2, 1)
        }
      })
    })

    blit(ctx, this.front.canvas, 0, 0)
    this.drawCastleLife(ctx, t)
    this.drawMeadowLife(ctx, t)
  }

  /** Drobiazgi, które latają przed postaciami. */
  drawInFront(ctx: Ctx, t: number): void {
    const { w, h, horizon, theme } = this
    const count = snap(w / 14)
    for (let i = 0; i < count; i++) {
      if (noise(i + 500) < theme.dark) {
        // Świetliki
        if (Math.sin(t * 1.7 + i * 2.4) < 0) continue
        const x = noise(i) * w + Math.sin(t * 0.5 + i) * 9
        const y = horizon + 5 + noise(i + 30) * 80 + Math.cos(t * 0.7 + i * 1.7) * 6
        box(ctx, '#fff3a0', x, y)
      } else {
        // Płatki kwiatów
        const y = (noise(i + 60) * h + t * (5 + noise(i) * 5)) % (h - 40)
        const x = (noise(i + 11) * w + t * 5 + Math.sin(t + i) * 6) % w
        if (sleek(ctx)) dryLeaf(ctx, i, x, y, t * 1.5 + i)
        else box(ctx, theme.blossom[i % 3], x, y, Math.sin(t * 3 + i) > 0 ? 2 : 1, 1)
      }
    }
  }

  private paintBack(): void {
    const { back: ctx, w, horizon, theme } = this
    const cx = w / 2
    gradient(ctx, theme.sky, horizon + 12)
    // Słońce albo księżyc
    const [ox, oy] = [snap(cx - 70), snap(horizon * 0.52)]
    // Równe promienie dookoła tarczy. Zimą to księżyc, więc bez nich.
    if (!theme.winter) for (let i = 0; i < 12; i++) {
      const [dx, dy] = [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)]
      line(ctx, theme.orb, ox + dx * 17 - PX, oy + dy * 17 - PX, ox + dx * (i % 2 ? 20 : 23) - PX, oy + dy * (i % 2 ? 20 : 23) - PX, PX * 2)
    }
    disc(ctx, theme.orb, ox, oy, 14)
    for (const [dx, dy, r] of [[-5, -3, 3], [4, 5, 2], [5, -6, 2]]) disc(ctx, mix(theme.orb, theme.halo, 0.35), ox + dx, oy + dy, r)
    // Góry
    theme.mountains.forEach((color, range) => {
      for (let x = 0; x < w; x += PX) {
        const at = (x - cx) * (range ? 0.05 : 0.035) + range * 9
        const saw = (n: number) => Math.abs(((n % 2) + 2) % 2 - 1)
        const height = 10 + saw(at) * (range ? 20 : 34) + saw(at * 2.3) * 7
        const top = snap(horizon + 8 - height)
        box(ctx, color, x, top, PX, height + 10)
        if (!range && height > 34) box(ctx, theme.snow, x, top, 0.5, Math.min(6, height - 33))
        else if (saw(at) > saw(at + 0.05)) box(ctx, mix(color, '#000000', 0.1), x, top + 2, PX, height)
      }
    })
  }

  private paintFront(): void {
    const { front: ctx, w, h, horizon, theme } = this
    const cx = w / 2
    theme.hills.forEach((color, i) => {
      for (let x = 0; x < w; x += PX) {
        const height = 13 - i * 5 + Math.sin((x - cx) * 0.035 + i * 2.4) * 5 + Math.sin((x - cx) * 0.09 + i) * 1.5
        box(ctx, color, x, horizon - height + 2, PX, height + 4)
        if (Math.round(x * RES) % 11 === 0 && noise(x + i * 300) > 0.45) this.paintPine(ctx, x, horizon - height + 3, theme.grass[i ? 0 : 1])
      }
    })
    this.paintCastle(ctx, snap(cx - 94), horizon + 5)

    // Łąka
    box(ctx, theme.grass[0], 0, horizon, w, HORIZON)
    for (let i = 0; i < w * 1.2; i++) {
      const [x, y] = [noise(i) * w, horizon + noise(i + 0.5) * HORIZON]
      // Kępki po trzy źdźbła zamiast szumu
      const color = theme.grass[i % 3 ? 1 : 2]
      for (const [dx, tall] of [[0, 1], [2, 2], [4, 1]]) box(ctx, color, x + dx * PX, y - tall * PX, PX, tall * PX)
    }
    for (let x = 0; x < w; x += PX) box(ctx, theme.grass[2], x, horizon - noise(x) * 1.5, PX, 1.5)

    // Ścieżka do zamku, omija korzenie Jesiona
    for (let y = 0; y < HORIZON; y += PX) {
      const at = y / HORIZON
      const middle = cx - (1 - at) ** 1.5 * 94 + Math.sin(at * 6) * 3
      const half = 3 + at * 24
      box(ctx, theme.path[1], middle - half - 1, horizon + y, half * 2 + 2, PX)
      box(ctx, theme.path[0], middle - half, horizon + y, half * 2, PX)
      for (let i = 0; i < 1; i++) {
        if (noise(y * 5 + i) > 0.86) box(ctx, theme.path[i ? 1 : 2], middle - half + noise(y * 9 + i) * half * 1.9, horizon + y, 1.2 + at * 2.4, PX)
      }
    }

    // Kwiaty, z dala od ścieżki
    for (let i = 0; i < w / 3; i++) {
      const [x, y] = [snap(noise(i + 200) * w), snap(horizon + 6 + noise(i + 300) * (HORIZON - 12))]
      if (Math.abs(x - cx) < 60) continue // przy Jesionie czysto
      const color = [theme.blossom[0], '#fff6d6', theme.crystal[0]][i % 3]
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) box(ctx, color, x + dx, y + dy)
      box(ctx, '#ffd257', x, y)
    }
    this.paintTree(ctx, snap(cx + 104), horizon + 12)
    for (let x = cx - 170; x > -20; x -= 58) this.paintTree(ctx, snap(x), horizon + 10 + noise(x) * 12)
    for (let x = cx + 158; x < w + 20; x += 54) this.paintTree(ctx, snap(x), horizon + 10 + noise(x) * 12)
    box(ctx, theme.grass[1], 0, h - 1, w, 1)
  }

  private paintPine(ctx: Ctx, x: number, y: number, color: string): void {
    for (let i = 0; i < 8; i += PX) box(ctx, color, x - (i % 3) * 0.6 - i * 0.15, y - 8 + i, 0.5 + (i % 3) * 1.2 + i * 0.3, PX)
  }

  private paintTree(ctx: Ctx, x: number, foot: number): void {
    const [base, dark, light] = this.theme.blossom
    const tree = layer(68, 64)
    for (const [color, shift, size] of [['#5a3422', 0, 6], ['#7d4c2e', -0.4, 4.4], ['#a56c40', -1, 1.6]] as const) {
      line(tree, color, 31 + shift, 60, 32 + shift, 32, size)
      line(tree, color, 32 + shift, 44, 47 + shift, 30, size * 0.55)
      line(tree, color, 32 + shift, 46, 18 + shift, 33, size * 0.55)
    }
    const tones = [mix(dark, INK, 0.3), dark, base, light, '#fffaea']
    for (const [i, [dx, dy, rx, ry]] of [[11, 34, 8, 6], [56, 34, 8, 6], [20, 28, 12, 9], [47, 27, 12, 9], [33, 18, 15, 11], [33, 31, 11, 6]].entries()) foliage(tree, dx, dy, rx, ry, tones, i * 31 + 7, 0.8)
    blit(ctx, outlined(tree, INK, PX), x - 34, foot - 63)
  }

  private paintCastle(ctx: Ctx, x: number, foot: number): void {
    const [light, shade] = this.theme.castle
    const c = layer(64, 62)
    const tower = (tx: number, top: number, width: number) => {
      box(c, light, tx, top, width, 60 - top)
      box(c, shade, tx + width * 0.62, top, width * 0.38, 60 - top)
      box(c, light, tx - 1, top, width + 2, 3)
      const roof = width + 3
      for (let i = 0; i < roof; i += PX) {
        box(c, this.theme.roof, tx + width / 2 - i / 2, top - roof + i, i + 0.5, PX)
        box(c, mix(this.theme.roof, '#000000', 0.18), tx + width / 2 + i * 0.15, top - roof + i, i * 0.35, PX)
      }
    }
    tower(7, 32, 8)
    tower(48, 32, 8)
    box(c, light, 12, 40, 40, 20)
    box(c, shade, 40, 40, 12, 20)
    for (let i = 12; i < 52; i += 4) box(c, light, i, 38, 2, 2)
    tower(17, 25, 9)
    tower(37, 28, 9)
    tower(26, 16, 11)
    disc(c, '#5a3422', 32, 55, 4, 6)
    box(c, '#5a3422', 28, 55, 8, 6)
    blit(ctx, outlined(c, INK, PX), x - 32, foot - 60)
  }

  private drawCastleLife(ctx: Ctx, t: number): void {
    const [x, y] = [snap(this.w / 2 - 94) - 32, this.horizon + 5 - 60]
    const windows = [[30, 24], [30, 33], [20, 32], [41, 34], [10, 38], [51, 38], [22, 46], [42, 46]]
    windows.forEach(([wx, wy], i) => {
      const lit = this.theme.dark > 0.4 ? noise(Math.floor(t / 5 + i * 0.7) + i) > 0.2 : i % 3 === 0
      box(ctx, lit ? (Math.sin(t * 5 + i) > 0.9 ? '#ffd257' : '#ffe99a') : '#5a3422', x + wx, y + wy, 2, 3)
    })
    // Powiewające chorągwie
    for (const [fx, fy, color] of [[31, -5, '#ff6b8b'], [21, 6, '#ffd257'], [41, 9, '#69d2f0']] as const) {
      box(ctx, '#5a3422', x + fx, y + fy, 1, 7)
      for (let i = 0; i < 6; i++) box(ctx, color, x + fx + 1 + i, y + fy + snap(Math.sin(t * 5 - i * 0.9) * 0.8), 1, 4 - Math.floor(i / 2))
    }
  }

  private drawMeadowLife(ctx: Ctx, t: number): void {
    const { w, horizon, theme } = this
    const cx = w / 2
    // Kępy trawy na wietrze
    for (let i = 0; i < w / 5; i++) {
      const [x, y] = [snap(noise(i + 700) * w), snap(horizon + 8 + noise(i + 800) * 110)]
      if (Math.abs(x - cx) < 60) continue
      const sway = snap(Math.sin(t * 1.6 + x * 0.06) * 0.9)
      box(ctx, theme.grass[2], x, y, 1, 2)
      box(ctx, theme.grass[2], x + sway, y - 1)
      box(ctx, theme.grass[1], x + 2, y, 1, 2)
      box(ctx, theme.grass[1], x + 2 + sway, y - 1)
    }
    // Pulsujące kryształy
    for (const [dx, dy, size] of [[-56, 12, 9], [46, 20, 7], [-128, 26, 8], [112, 66, 6]]) {
      const [x, y] = [snap(cx + dx), horizon + dy]
      for (const [ox, height] of [[-4, size * 0.7], [0, size * 1.3], [4, size * 0.8]]) {
        box(ctx, mix(theme.crystal[0], '#23305e', 0.4), x + ox - 1, y - height, 4, height)
        box(ctx, theme.crystal[0], x + ox - 1, y - height, 3, height)
        box(ctx, theme.crystal[0], x + ox, y - height - 1, 2, 1)
        box(ctx, theme.crystal[1], x + ox, y - height + 1, 1, height * 0.5)
      }
      if (Math.sin(t * 2.1 + dy) > 0.9) art(ctx, ['.w.', 'www', '.w.'], { w: '#ffffff' }, x + 2, y - size - 3)
    }
    // Motyle
    if (!theme.winter) for (let i = 0; i < 4; i++) {
      const x = cx + Math.sin(t * 0.21 + i * 1.9) * w * 0.42
      const y = horizon + 22 + i * 14 + Math.sin(t * 1.1 + i * 3) * 9
      const open = Math.floor(t * 7 + i) % 2
      const color = [theme.blossom[2], '#ffe27a', '#9fd8ff', '#ffb27a'][i]
      moved(ctx, x, y, () => {
        box(ctx, INK, 0, 0, 1, 3)
        box(ctx, color, open ? -2 : -1, 0, open ? 2 : 1, 2)
        box(ctx, color, 1, 0, open ? 2 : 1, 2)
      })
    }
  }

  private drawDragon(ctx: Ctx, x: number, y: number, t: number): void {
    const color = this.theme.dark === 1 ? '#56c2bd' : '#c94c3a'
    const flap = Math.sin(t * 7)
    for (let i = 0; i < 15; i++) box(ctx, color, x - i, y + Math.sin(t * 3 - i * 0.5) * 1.4, 1, i < 9 ? 3 : 1)
    box(ctx, color, x + 1, y - 1, 4, 3)
    for (let i = 0; i < 8; i++) box(ctx, color, x - 6 - i * 0.5 + 2, y - flap * i, 5 - i * 0.4, 1.5)
  }

  private makeCloud(i: number): HTMLCanvasElement {
    const c = layer(46, 18)
    const [light, shade] = this.theme.cloud
    for (const [dx, dy, r] of [[12, 11, 6], [21, 8, 7], [31, 11, 6], [20 + i * 4, 6 + i, 5]]) disc(c, light, dx, dy, r, r * 0.8)
    box(c, light, 5, 11, 34, 4)
    box(c, shade, 6, 14, 32, 2)
    c.clearRect(0, 16, 46, 2)
    return c.canvas
  }

  private makeIsland(r: number): HTMLCanvasElement {
    const c = layer(r * 2 + 4, r + 24)
    const [mid, top] = [r + 2, 14]
    for (let i = 0; i < r * 0.85; i += PX) {
      const half = (r - i * 1.15) * (0.9 + noise(i + r) * 0.2)
      if (half > 0) box(c, i % 3 > 0.6 ? '#a56c40' : '#7d4c2e', mid - half, top + 4 + i, half * 2, PX)
    }
    disc(c, this.theme.grass[1], mid, top + 3, r, 4)
    disc(c, this.theme.grass[2], mid, top + 2, r - 1, 3)
    line(c, '#6d4432', mid - 3, top + 1, mid - 3, top - 6, 2)
    disc(c, this.theme.blossom[1], mid - 2, top - 7, 6, 5)
    disc(c, this.theme.blossom[0], mid - 3, top - 8, 5, 4)
    return outlined(c, INK, PX)
  }
}
