import { sleek } from './prop'
import { density, onSkin } from './skin'
import { blit, box, disc, fit, GRID, layer, noise, pen, RES, tint, type Ctx } from './pixel'

const LONG = 1.5
const EDGE = 34
/** Od głębi do przodu: cień, kłęby, światło, blask. */
const TONES = [
  ['#17495a', '#1f6a78', '#1f6a78', '#2e949b'],
  ['#1f6a78', '#2e949b', '#2e949b', '#56c2bd'],
  ['#2e949b', '#56c2bd', '#56c2bd', '#9be3d8'],
  ['#56c2bd', '#9be3d8', '#d8f6ee', '#fffaea'],
  ['#e6c48a', '#fdf0d0', '#fffaea', '#fffaea']
]
const LOBES = [[-24, 2, 8], [-14, -3, 11], [-3, -10, 13], [10, -6, 12], [21, 0, 9], [-8, 3, 11], [7, 4, 11], [30, 5, 5], [-32, 5, 5]]

/** Kłębiasta chmura: pełne, okrągłe bryły oświetlone z góry. */
function cumulus(c: Ctx, x: number, y: number, k: number, tone: number, seed: number): void {
  const [shade, base, light, shine] = TONES[tone]
  const lobes = LOBES.map(([dx, dy, r], i) => [x + dx * k * (seed % 2 ? 1 : -1), y + dy * k + (noise(seed + i) - 0.5) * 4, r * k * (0.85 + noise(seed + i * 3) * 0.35)])
  if (sleek(c)) {
    // Miękkie kłęby, każdy ze światłem z góry i ciemnym spodem
    for (const [lx, ly, r] of lobes) {
      const puff = c.createRadialGradient(lx - r * 0.25, ly - r * 0.5, r * 0.05, lx, ly, r * 1.35)
      ;[light, base, shade].forEach((color, i) => puff.addColorStop(i * 0.3, tint(color)))
      puff.addColorStop(1, `${tint(shade)}00`)
      c.fillStyle = puff
      c.fillRect(lx - r * 1.4, ly - r * 1.4, r * 2.8, r * 2.8)
    }
    return
  }
  for (const [lx, ly, r] of lobes) disc(c, shade, lx, ly + 2.5 * k, r + 0.5)
  for (const [lx, ly, r] of lobes) disc(c, base, lx, ly, r)
  for (const [lx, ly, r] of lobes) disc(c, light, lx - r * 0.12, ly - r * 0.2, r * 0.76)
  for (const [lx, ly, r] of lobes.slice(0, 5)) disc(c, shine, lx - r * 0.2, ly - r * 0.42, r * 0.42)
}

/** Nawałnica chmur: wjeżdża z dołu, zakrywa ekran i ucieka górą. */
export class Storm {
  private readonly ctx: Ctx
  private strip: HTMLCanvasElement | null = null
  private w = 0
  private h = 0
  private frame = 0
  /** Nowa paczka: pas powstanie od nowa przy następnym przelocie, a ten w powietrzu spokojnie doleci. */
  private stale = false
  private readonly unlisten = onSkin(() => (this.stale = true))

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.ctx = pen(canvas)
  }

  /** Pas chmur wyższy od ekranu. Pełny w środku, postrzępiony na brzegach. */
  private build(): HTMLCanvasElement {
    const { w, h } = this
    const tall = h * 1.7
    const c = layer(w, tall, RES, Math.min(2, density()))
    box(c, TONES[0][1], 0, EDGE + 14, w, tall - EDGE * 2 - 28)
    for (let tone = 0; tone < 5; tone++) {
      const [across, down] = [44 + tone * 7, 30 + tone * 9]
      // Brzegi pasa też są z kłębów, więc nigdzie nie widać prostej krawędzi
      for (let y = EDGE + 2, row = 0; y <= tall - EDGE + 4; y += down, row++) {
        for (let x = (row % 2) * across * 0.5 - 20, i = 0; x < w + 30; x += across, i++) {
          const seed = tone * 900 + row * 61 + i
          if (tone && noise(seed + 0.3) < tone * 0.09) continue
          cumulus(c, x + (noise(seed) - 0.5) * 20, Math.min(tall - EDGE + 2, y + (noise(seed + 0.6) - 0.5) * 16), 1.05 + noise(seed + 0.8) * 0.4 - tone * 0.05, tone, seed)
        }
      }
    }
    return c.canvas
  }

  /** onCover: ekran jest cały zasłonięty, można podmienić to, co pod spodem. */
  play(onCover: () => void, onDone: () => void): void {
    cancelAnimationFrame(this.frame)
    const box_ = { width: innerWidth, height: innerHeight }
    const [w, h] = [Math.max(1, Math.ceil(box_.width / GRID) / RES), Math.max(1, Math.ceil(box_.height / GRID) / RES)]
    if (w !== this.w || h !== this.h || !this.strip || this.stale) {
      this.stale = false
      Object.assign(this, { w, h })
      fit(this.ctx, box_.width, box_.height, Math.min(2, density()))
      this.strip = this.build()
    }
    let at = 0
    let last = performance.now()
    let covered = false
    const loop = (now: number) => {
      // Nowy ekran potrafi się chwilę rysować, więc długie klatki skracamy i nic nie przeskakuje.
      at += Math.min(0.045, (now - last) / 1000) / LONG
      last = now
      if (at >= 1) {
        this.ctx.setTransform(1, 0, 0, 1, 0, 0)
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
        onDone()
        return
      }
      this.draw(at)
      if (!covered && at > 0.44) {
        covered = true
        onCover()
      }
      this.frame = requestAnimationFrame(loop)
    }
    this.frame = requestAnimationFrame(loop)
  }

  destroy(): void {
    this.unlisten()
    cancelAnimationFrame(this.frame)
  }

  private draw(at: number): void {
    const { ctx, w, h } = this
    const units = RES * (ctx.dense ?? 1)
    ctx.setTransform(units, 0, 0, units, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const tall = h * 1.7
    const y = h - at * (h + tall)
    blit(ctx, this.strip!, 0, y)
    // Bliższe obłoki pędzą szybciej, a wiatr niesie smugi deszczu w górę
    for (let i = 0; i < 9; i++) {
      const cy = h * 1.25 - (at * 1.75 - noise(i) * 0.35) * h * 1.7
      const cx = noise(i + 20) * w
      cumulus(ctx, cx, cy, 1.5, 4, i)
    }
    for (let i = 0; i < 70; i++) {
      const run = (noise(i + 40) + at * (2.4 + noise(i))) % 1
      const sy = h * (1.1 - run * 1.3)
      if (sy < y || sy > y + tall) continue
      ctx.globalAlpha = 0.5
      box(ctx, '#e9f4ff', noise(i + 70) * w, sy, 0.5, 9 + noise(i) * 12)
    }
    ctx.globalAlpha = 1
    // Dwa błyski i piorun, kiedy chmury są najgęstsze
    for (const [from, seed] of [[0.34, 3], [0.56, 8]]) {
      const flash = (at - from) / 0.09
      if (flash < 0 || flash > 1) continue
      let [x, by] = [w * (0.25 + noise(seed) * 0.5), Math.max(0, y + 30)]
      for (let n = 0; n < 60 && by < Math.min(h, y + tall - 30); n++) {
        const step = (noise(seed * 9 + Math.floor(n / 4)) - 0.5) * 5
        box(ctx, '#ffe27a', x - 1.5, by, 4, 2.5)
        box(ctx, '#ffffff', x - 0.5, by, 2, 2.5)
        x += step
        by += 2
      }
      ctx.globalAlpha = 1
    }
  }
}
