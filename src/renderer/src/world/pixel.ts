import { tint } from './palette'

// Cała aplikacja ma jedną siatkę: piksel gry to GRID pikseli CSS, czyli przy skali 125% dokładnie
// 2x2 piksele ekranu. Sceny liczymy w jednostkach po 4 piksele CSS (2,5 piksela gry),
// a postacie w mniejszych jednostkach, po 2 piksele gry.

export type Ctx = CanvasRenderingContext2D & { res?: number }
export const GRID = 1.6
export const SCALE = 4
/** Piksele gry na jednostkę: sceny i postaci. */
export const RES = SCALE / GRID
export const FINE = 2
/** Jeden piksel gry w jednostkach sceny. */
export const PX = 1 / RES
export const INK = '#3a2117'

export const snap = (value: number, res = FINE): number => Math.round(value * res) / res
/** Wyrównuje piksele CSS do siatki. */
export const grid = (value: number): number => Math.round(value / GRID) * GRID

export function pen(canvas: HTMLCanvasElement, res = RES): Ctx {
  const ctx = canvas.getContext('2d')! as Ctx
  ctx.res = res
  return ctx
}

/** Dopasowuje płótno do miejsca: jeden piksel płótna to zawsze jeden piksel siatki. */
export function fit(ctx: Ctx, width: number, height: number): void {
  const { canvas } = ctx
  canvas.width = Math.max(1, Math.ceil(width / GRID))
  canvas.height = Math.max(1, Math.ceil(height / GRID))
  canvas.style.width = `${canvas.width * GRID}px`
  canvas.style.height = `${canvas.height * GRID}px`
  ctx.imageSmoothingEnabled = false
  const res = ctx.res ?? RES
  ctx.setTransform(res, 0, 0, res, 0, 0)
}

export function layer(width: number, height: number, res = RES): Ctx {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(width * res))
  canvas.height = Math.max(1, Math.ceil(height * res))
  const ctx = pen(canvas, res)
  ctx.imageSmoothingEnabled = false
  ctx.scale(res, res)
  return ctx
}

/** Rysuje w jednostkach postaci na płótnie sceny. (0, 0) wypada w punkcie x, y sceny. */
export function fine(ctx: Ctx, x: number, y: number, paint: () => void): void {
  const res = ctx.res ?? RES
  ctx.save()
  ctx.setTransform(FINE, 0, 0, FINE, Math.round(x * res), Math.round(y * res))
  ctx.res = FINE
  paint()
  ctx.res = res
  ctx.restore()
}

let spare: Ctx | null = null

/** Obrót bez rozmycia: najpierw prosty rysunek, potem obrót najbliższym pikselem. */
export function turned(ctx: Ctx, angle: number, x: number, y: number, paint: (ctx: Ctx) => void): void {
  if (!angle) return paint(ctx)
  const { width, height } = ctx.canvas
  spare ??= layer(1, 1, 1)
  if (spare.canvas.width !== width || spare.canvas.height !== height) Object.assign(spare.canvas, { width, height })
  spare.res = ctx.res
  spare.setTransform(1, 0, 0, 1, 0, 0)
  spare.imageSmoothingEnabled = false
  spare.clearRect(0, 0, width, height)
  const now = ctx.getTransform()
  spare.setTransform(now)
  paint(spare)
  const [px, py] = [Math.round(now.a * x + now.e), Math.round(now.d * y + now.f)]
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, px, py)
  ctx.rotate(angle)
  ctx.drawImage(spare.canvas, -px, -py)
  ctx.restore()
}

/** Rysuje gotową warstwę piksel w piksel. */
export function blit(ctx: Ctx, image: HTMLCanvasElement, x: number, y: number): void {
  const res = ctx.res ?? RES
  ctx.drawImage(image, snap(x, res), snap(y, res), image.width / res, image.height / res)
}

const weaves = new Map<string, CanvasPattern>()

/** Zamiast przezroczystości: kratka 2x2, w której kolor ma co czwarty, co drugi albo trzy z czterech pikseli. */
function weave(ctx: Ctx, color: string, level: number): CanvasPattern {
  const key = `${color}${level}`
  let pattern = weaves.get(key)
  if (!pattern) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 2
    const c = canvas.getContext('2d')!
    c.fillStyle = color
    for (const [x, y] of [[0, 0], [1, 1], [1, 0]].slice(0, level)) c.fillRect(x, y, 1, 1)
    pattern = ctx.createPattern(canvas, 'repeat')!
    weaves.set(key, pattern)
  }
  return pattern
}

export function box(ctx: Ctx, color: string, x: number, y: number, w = 1, h = 1): void {
  const res = ctx.res ?? RES
  const [left, top] = [Math.round(x * res), Math.round(y * res)]
  // Postacie mają równe wymiary, a w scenie liczą się końce, żeby nie było szpar.
  const wide = res === FINE ? Math.round(w * res) : Math.max(Math.round((x + w) * res) - left, w * res >= 0.5 ? 1 : 0)
  const tall = res === FINE ? Math.round(h * res) : Math.max(Math.round((y + h) * res) - top, h * res >= 0.5 ? 1 : 0)
  if (wide <= 0 || tall <= 0) return
  color = tint(color)
  const alpha = ctx.globalAlpha
  if (alpha > 0.9) {
    ctx.fillStyle = color
    ctx.fillRect(left / res, top / res, wide / res, tall / res)
    return
  }
  const level = Math.round(alpha * 4)
  if (!level) return
  // Kratka idzie wprost w piksele płótna, bez skalowania, więc się nie rozmywa.
  const now = ctx.getTransform()
  ctx.save()
  ctx.globalAlpha = 1
  ctx.setTransform(1, 0, 0, 1, Math.round(now.e), Math.round(now.f))
  ctx.fillStyle = weave(ctx, color, Math.min(3, level))
  ctx.fillRect(now.a < 0 ? -left - wide : left, top, wide, tall)
  ctx.restore()
}

export function disc(ctx: Ctx, color: string, cx: number, cy: number, rx: number, ry = rx): void {
  const res = ctx.res ?? RES
  const step = 1 / res
  for (let dy = -ry; dy < ry; dy += step) {
    const at = (dy + step / 2) / ry
    const half = snap(rx * Math.sqrt(Math.max(0, 1 - at * at)), res)
    if (half > 0) box(ctx, color, cx - half, cy + dy, half * 2, step)
  }
}

export function line(ctx: Ctx, color: string, x0: number, y0: number, x1: number, y1: number, size = 1): void {
  const steps = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * (ctx.res ?? RES)))
  for (let i = 0; i <= steps; i++) {
    const [x, y] = [x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps]
    if (size >= 3) disc(ctx, color, x + size / 2, y + size / 2, size / 2)
    else box(ctx, color, x, y, size, size)
  }
}

/** Dwukrotne powiększenie, które zaokrągla schodki (znany algorytm EPX). */
export function smooth(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const small = document.createElement('canvas')
  small.width = width
  small.height = height
  const read = small.getContext('2d')!
  read.drawImage(source, 0, 0)
  const from = new Uint32Array(read.getImageData(0, 0, width, height).data.buffer)
  const big = document.createElement('canvas')
  big.width = width * 2
  big.height = height * 2
  const write = big.getContext('2d')!
  const image = write.createImageData(big.width, big.height)
  const to = new Uint32Array(image.data.buffer)
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= width || y >= height ? 0 : from[y * width + x])
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [c, up, right, left, down] = [at(x, y), at(x, y - 1), at(x + 1, y), at(x - 1, y), at(x, y + 1)]
      const o = y * 2 * big.width + x * 2
      to[o] = left === up && left !== down && up !== right ? up : c
      to[o + 1] = up === right && up !== left && right !== down ? right : c
      to[o + big.width] = down === left && down !== right && left !== up ? left : c
      to[o + big.width + 1] = right === down && right !== up && down !== left ? down : c
    }
  }
  write.putImageData(image, 0, 0)
  return big
}

/** Stały "przypadek": to samo wejście daje zawsze to samo, więc tło nie skacze. */
export function noise(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}

/** Dodaje ciemny kontur wokół rysunku. */
export function outlined(source: Ctx, color = INK, size = 1): HTMLCanvasElement {
  const res = source.res ?? RES
  const [width, height] = [source.canvas.width / res, source.canvas.height / res]
  const out = layer(width, height, res)
  const near = size * 0.7
  for (const [dx, dy] of [[size, 0], [-size, 0], [0, size], [0, -size], [near, near], [-near, near], [near, -near], [-near, -near]]) {
    blit(out, source.canvas, dx, dy)
  }
  out.globalCompositeOperation = 'source-in'
  out.fillStyle = tint(color)
  out.fillRect(0, 0, width, height)
  out.globalCompositeOperation = 'source-over'
  blit(out, source.canvas, 0, 0)
  return out.canvas
}

const cache = new Map<string, HTMLCanvasElement>()

/** Rysunek z liter: każda litera to kolor z palety, kropka to przezroczystość. */
export function art(ctx: Ctx, rows: string[], palette: Record<string, string>, x: number, y: number): void {
  const key = rows.join('/') + Object.values(palette).join()
  let image = cache.get(key)
  if (!image) {
    const small = document.createElement('canvas')
    small.width = rows[0].length
    small.height = rows.length
    const target = small.getContext('2d')!
    rows.forEach((row, j) =>
      [...row].forEach((char, i) => {
        if (!palette[char]) return
        target.fillStyle = tint(palette[char])
        target.fillRect(i, j, 1, 1)
      })
    )
    image = smooth(small, small.width, small.height)
    cache.set(key, image)
  }
  blit(ctx, image, x, y)
}

export function mix(a: string, b: string, t: number): string {
  const read = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
  const [from, to] = [read(a), read(b)]
  return `#${from.map((v, i) => Math.round(v + (to[i] - v) * t).toString(16).padStart(2, '0')).join('')}`
}

/** Niebo z równych pasów, z jednym rzędem kratki na styku, jak w starych grach. */
export function gradient(ctx: Ctx, stops: string[], units: number): void {
  const res = ctx.res ?? RES
  const [wide, tall] = [ctx.canvas.width / res, units / stops.length]
  stops.forEach((color, i) => {
    box(ctx, color, 0, i * tall, wide, tall + PX)
    if (!i) return
    ctx.globalAlpha = 0.5
    box(ctx, color, 0, i * tall - PX * 4, wide, PX * 4)
    ctx.globalAlpha = 1
  })
}

export { tint }
