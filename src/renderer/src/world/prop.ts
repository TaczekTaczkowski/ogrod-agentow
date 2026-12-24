import { line, RES, shrink, zoomOf, type Ctx } from './pixel'
import { sizeOf, skin } from './skin'

/** Obrazek z paczki. Brak: rysuje kod. */
export const own = (path: string): HTMLCanvasElement | undefined => skin()?.images[path]
/** Czy rysujemy gładko, w pełnej ostrości ekranu, zamiast w pikselach gry. */
export const sleek = (ctx: Ctx): boolean => (ctx.dense ?? 1) > 1

interface Look {
  /** Powiększenie w poziomie i w pionie. */
  kx?: number
  ky?: number
  turn?: number
  /** Punkt obrazka, w jednostkach, który trafia w x, y i wokół którego się obraca. */
  px?: number
  py?: number
}

/** Rysuje obrazek z paczki. False: paczka go nie ma, więc trzeba narysować go po staremu. */
export function stamp(ctx: Ctx, path: string, x: number, y: number, { kx = 1, ky = kx, turn = 0, px = 0, py = 0 }: Look = {}): boolean {
  const image = own(path)
  if (!image) return false
  const { w, h } = sizeOf(image)!
  ctx.save()
  ctx.translate(x, y)
  if (turn) ctx.rotate(turn)
  ctx.scale(kx, ky)
  ctx.imageSmoothingEnabled = image.width > w * (ctx.res ?? RES)
  // Skala zaokrąglona w górę do ćwiartki, żeby rosnący rekwizyt nie robił nowej kopii co klatkę
  const k = Math.ceil(Math.max(Math.abs(kx), Math.abs(ky)) * 4) / 4
  ctx.drawImage(shrink(image, w * k * (ctx.res ?? RES) * zoomOf(ctx)), -px, -py, w, h)
  ctx.restore()
  return true
}

/** Rekwizyt w jednostkach postaci. */
export const prop = (ctx: Ctx, name: string, x: number, y: number, look?: Look): boolean => stamp(ctx, `rekwizyty/${name}.png`, x, y, look)

/** Rysuje tylko w prostokącie: do rzeczy, które powstają kawałek po kawałku. */
export function within(ctx: Ctx, x: number, y: number, w: number, h: number, paint: () => void): void {
  if (w <= 0 || h <= 0) return
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  paint()
  ctx.restore()
}

/** Miękka poświata. */
export function gleam(ctx: Ctx, color: string, x: number, y: number, rx: number, ry = rx, mode: GlobalCompositeOperation = 'lighter'): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(rx, ry)
  const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  fade.addColorStop(0, `rgba(${color}, 0.9)`)
  fade.addColorStop(0.4, `rgba(${color}, 0.35)`)
  fade.addColorStop(1, `rgba(${color}, 0)`)
  ctx.globalCompositeOperation = mode
  ctx.fillStyle = fade
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
}

/** Trzonek, łodyga albo ręka narzędzia: dwie linie, z których wierzchnia daje światło. */
export function rod(ctx: Ctx, dark: string, light: string, x0: number, y0: number, x1: number, y1: number, size: number): void {
  line(ctx, dark, x0 - size / 2, y0 - size / 2, x1 - size / 2, y1 - size / 2, size)
  line(ctx, light, x0 - size / 2, y0 - size / 2, x1 - size / 2, y1 - size / 2, size * 0.45)
}

/** Suchy liść, który kołysze się i obraca wokół ogonka. */
export function dryLeaf(ctx: Ctx, i: number, x: number, y: number, spin: number): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(Math.sin(spin) * 1.1 + i)
  ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(spin * 1.35)))
  ctx.fillStyle = ['#6b2a1c', '#7d4320', '#4f2018'][i % 3]
  ctx.beginPath()
  ctx.moveTo(-1.5, 0)
  ctx.quadraticCurveTo(-0.2, -1.3, 1.6, 0)
  ctx.quadraticCurveTo(-0.2, 1.3, -1.5, 0)
  ctx.fill()
  ctx.restore()
}
