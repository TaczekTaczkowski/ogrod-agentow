// Małe narzędzia do rysowania pikseli. Sceny liczymy w jednostkach po 4 piksele ekranu,
// a każda jednostka ma 2x2 drobniejsze piksele, dzięki czemu krawędzie są łagodniejsze.

export type Ctx = CanvasRenderingContext2D
export const SCALE = 4
export const RES = 2
export const INK = '#23202e'

export const snap = (value: number): number => Math.round(value * RES) / RES

export function layer(width: number, height: number): Ctx {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(width * RES))
  canvas.height = Math.max(1, Math.ceil(height * RES))
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  ctx.scale(RES, RES)
  return ctx
}

/** Rysuje gotową warstwę w jednostkach sceny. */
export function blit(ctx: Ctx, image: HTMLCanvasElement, x: number, y: number): void {
  ctx.drawImage(image, snap(x), snap(y), image.width / RES, image.height / RES)
}

export function box(ctx: Ctx, color: string, x: number, y: number, w = 1, h = 1): void {
  ctx.fillStyle = color
  ctx.fillRect(snap(x), snap(y), snap(w), snap(h))
}

export function disc(ctx: Ctx, color: string, cx: number, cy: number, rx: number, ry = rx): void {
  const step = 1 / RES
  for (let dy = -ry; dy < ry; dy += step) {
    const at = (dy + step / 2) / ry
    const half = snap(rx * Math.sqrt(Math.max(0, 1 - at * at)))
    if (half > 0) box(ctx, color, cx - half, cy + dy, half * 2, step)
  }
}

export function line(ctx: Ctx, color: string, x0: number, y0: number, x1: number, y1: number, size = 1): void {
  const steps = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * RES))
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
  const read = small.getContext('2d', { willReadFrequently: true })!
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
  const [width, height] = [source.canvas.width / RES, source.canvas.height / RES]
  const out = layer(width, height)
  const near = size * 0.7
  for (const [dx, dy] of [[size, 0], [-size, 0], [0, size], [0, -size], [near, near], [-near, near], [near, -near], [-near, -near]]) {
    blit(out, source.canvas, dx, dy)
  }
  out.globalCompositeOperation = 'source-in'
  out.fillStyle = color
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
        target.fillStyle = palette[char]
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

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

/** Pionowe przejście kolorów w kratkę, jak w starych grach. */
export function gradient(ctx: Ctx, stops: string[], units: number, bands = 16): void {
  const width = ctx.canvas.width
  const height = Math.ceil(units * RES)
  const palette = Array.from({ length: bands + 1 }, (_, i) => {
    const at = (i / bands) * (stops.length - 1)
    const low = Math.min(stops.length - 2, Math.floor(at))
    return mix(stops[low], stops[low + 1], at - low)
  }).map((color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)))
  const image = ctx.createImageData(width, height)
  for (let y = 0; y < height; y++) {
    const at = (y / height) * bands
    for (let x = 0; x < width; x++) {
      const up = at - Math.floor(at) > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? 1 : 0
      const [r, g, b] = palette[Math.min(bands, Math.floor(at) + up)]
      image.data.set([r, g, b, 255], (y * width + x) * 4)
    }
  }
  ctx.putImageData(image, 0, 0)
}
