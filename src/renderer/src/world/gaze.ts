import { tint } from './palette'
import type { Area } from '../../../shared/types'
import { noise } from './pixel'

/** Ile trwa mrugnięcie i przegląd ekranu, w sekundach. */
export const GAZE = { shut: 0.22, wake: 0.3, open: 0.72, end: 1.7 }
const ease = (p: number) => 1 - (1 - Math.max(0, Math.min(1, p))) ** 3

/** Boskie oko na cały ekran. Jeden piksel płótna to jeden piksel gry. */
export class Gaze {
  private readonly ctx: CanvasRenderingContext2D
  private readonly veil: CanvasPattern
  private readonly thin: CanvasPattern

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!
    this.veil = this.weave('#113240', [[0, 0], [1, 1]])
    this.thin = this.weave('#ffe391', [[0, 0]])
  }

  private weave(color: string, dots: number[][]): CanvasPattern {
    const tile = document.createElement('canvas')
    tile.width = tile.height = 2
    const c = tile.getContext('2d')!
    c.fillStyle = tint(color)
    for (const [x, y] of dots) c.fillRect(x, y, 1, 1)
    return this.ctx.createPattern(tile, 'repeat')!
  }

  /** t: sekundy od skrótu. Zaznaczenie pokazujemy ramką, a resztę przysłaniamy kratką. */
  draw(t: number, area: Area | null): void {
    const { ctx } = this
    const { width: w, height: h } = this.canvas
    ctx.clearRect(0, 0, w, h)
    if (t > GAZE.open * 0.8) this.frame(t, area, w, h)
    if (t > GAZE.open * 0.7 && t < GAZE.end) this.scan(t, w, h)
    if (t < GAZE.open) this.lids(t, w, h)
    if (t > GAZE.wake && t < GAZE.end) this.halo(t - GAZE.wake, w, h)
  }

  private box(color: string | CanvasPattern, x: number, y: number, w: number, h: number): void {
    this.ctx.fillStyle = typeof color === 'string' ? tint(color) : color
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }

  /** Powieki: zamykają się, a potem otwierają jak u kogoś, kto właśnie się obudził. */
  private lids(t: number, w: number, h: number): void {
    const wide = t < GAZE.shut ? 1 - ease(t / GAZE.shut) : t < GAZE.wake ? 0 : ease((t - GAZE.wake) / (GAZE.open - GAZE.wake))
    const mid = h / 2
    for (let x = 0; x < w; x += 2) {
      const u = (x - w / 2) / (w * 0.72)
      const half = Math.max(0, wide * h * 1.06 * (1 - u * u))
      if (half > mid + 8) continue
      const [top, low] = [mid - half, mid + half]
      this.box('#17495a', x, 0, 2, top)
      this.box('#17495a', x, low, 2, h - low)
      // Fałda powieki i złota linia rzęs
      this.box('#1f6a78', x, top - 26, 2, 4)
      for (const [color, at, tall] of [['#3a2117', 7, 7], ['#ffcb47', 6, 5], ['#ffe391', 5, 2]] as const) {
        this.box(color, x, top - at, 2, tall)
        this.box(color, x, low + 7 - at, 2, tall)
      }
    }
    // Rzęsy z promieni
    for (let i = -7; i <= 7; i++) {
      const u = (i / 7) * 0.6
      const [x, half] = [w / 2 + u * w * 0.72, wide * h * 1.06 * (1 - u * u)]
      for (let k = 0; k < 22; k += 2) this.box(k < 14 ? '#ffcb47' : '#ffe391', x + (i * k) / 9, mid - half - 8 - k, 3, 2)
    }
  }

  /** Aureola rozchodzi się od środka i wylatuje poza ekran, a za nią iskry. */
  private halo(t: number, w: number, h: number): void {
    const p = t / 0.85
    if (p < 1) {
      const r = 20 + p ** 1.6 * w * 0.72
      const steps = Math.round(r * 5)
      for (const [color, size] of [['#3a2117', 8], ['#ffcb47', 6], ['#fffaea', 2]] as const) {
        this.ctx.fillStyle = typeof color === 'string' ? tint(color) : color
        for (let i = 0; i < steps; i++) {
          const a = (i / steps) * Math.PI * 2
          this.ctx.fillRect(Math.round(w / 2 + Math.cos(a) * r - size / 2), Math.round(h / 2 + Math.sin(a) * r * 0.5 - size / 2), size, size)
        }
      }
    }
    for (let i = 0; i < 44; i++) {
      const life = (t - noise(i) * 0.35) / 0.9
      if (life <= 0 || life >= 1) continue
      const [a, far] = [noise(i + 9) * Math.PI * 2, 40 + ease(life) * (0.25 + noise(i + 30) * 0.4) * w]
      const [x, y, size] = [w / 2 + Math.cos(a) * far, h / 2 + Math.sin(a) * far * 0.55, life < 0.6 ? 3 : 1]
      this.box('#ffcb47', x - size * 2, y, size * 4 + 1, 1)
      this.box('#ffcb47', x, y - size * 2, 1, size * 4 + 1)
      this.box('#fffaea', x - size / 2, y - size / 2, size, size)
    }
  }

  /** Złota linia przegląda ekran z góry na dół. */
  private scan(t: number, w: number, h: number): void {
    const p = (t - GAZE.open * 0.7) / (GAZE.end - GAZE.open * 0.7)
    const y = Math.round((p * (h + 60)) / 2) * 2 - 10
    this.box(this.thin, 0, y - 44, w, 44)
    this.box('#ffcb47', 0, y, w, 3)
    this.box('#fffaea', 0, y + 1, w, 1)
    for (let i = 0; i < 24; i++) this.box('#fffaea', noise(i + Math.floor(t * 12)) * w, y - noise(i + 5) * 40, 2, 2)
  }

  /** Narożniki jak w aparacie i idące po ramce kreski. */
  private frame(t: number, area: Area | null, w: number, h: number): void {
    const [x, y, wide, tall] = area ? [area.x * w, area.y * h, area.w * w, area.h * h].map(Math.round) : [6, 6, w - 12, h - 12]
    if (area) {
      this.box(this.veil, 0, 0, w, y)
      this.box(this.veil, 0, y + tall, w, h - y - tall)
      this.box(this.veil, 0, y, x, tall)
      this.box(this.veil, x + wide, y, w - x - wide, tall)
      const step = Math.floor(t * 10) % 12
      for (const [color, grow] of [['#3a2117', 2], ['#ffcb47', 1]] as const) {
        for (let i = -step; i < wide; i += 12) {
          const from = Math.max(0, i)
          const long = Math.min(wide, i + (grow === 2 ? 12 : 7)) - from
          if (long > 0) for (const at of [y - grow, y + tall + grow - 2]) this.box(color, x + from, at, long, grow === 2 ? 2 : 1)
        }
        for (let i = -step; i < tall; i += 12) {
          const from = Math.max(0, i)
          const long = Math.min(tall, i + (grow === 2 ? 12 : 7)) - from
          if (long > 0) for (const at of [x - grow, x + wide + grow - 2]) this.box(color, at, y + from, grow === 2 ? 2 : 1, long)
        }
      }
    }
    const arm = Math.min(22, wide / 3, tall / 3)
    for (const [cx, dx] of [[x, 1], [x + wide, -1]]) {
      for (const [cy, dy] of [[y, 1], [y + tall, -1]]) {
        for (const [color, pad] of [['#3a2117', 1], ['#ffcb47', 0]] as const) {
          const thick = 3 + pad * 2
          this.box(color, dx > 0 ? cx - 2 - pad : cx + 2 + pad - arm - pad * 2, dy > 0 ? cy - 2 - pad : cy - 1 - pad, arm + pad * 2, thick)
          this.box(color, dx > 0 ? cx - 2 - pad : cx - 1 - pad, dy > 0 ? cy - 2 - pad : cy + 2 + pad - arm - pad * 2, thick, arm + pad * 2)
        }
      }
    }
  }
}
