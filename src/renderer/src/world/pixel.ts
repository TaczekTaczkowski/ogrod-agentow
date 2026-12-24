import { tint } from './palette'
import { remember, sizeOf, sized } from './skin'

// Cała aplikacja ma jedną siatkę: piksel gry to GRID pikseli CSS, czyli przy skali 125% dokładnie
// 2x2 piksele ekranu. Sceny liczymy w jednostkach po 4 piksele CSS (2,5 piksela gry),
// a postacie w mniejszych jednostkach, po 2 piksele gry.

/**
 * dense: ile razy gęściej rysujemy szczegóły (1 to pikseloza, więcej to paczki o wysokiej rozdzielczości).
 * zoom: ile pikseli płótna ma piksel gry. Rysunek trzyma się pikseli gry, a przesuwa się co piksel płótna, więc ruch jest płynny.
 */
export type Ctx = CanvasRenderingContext2D & { res?: number; dense?: number; zoom?: number }
export const GRID = 1.6
export const SCALE = 4
/** Piksele gry na jednostkę: sceny i postaci. */
export const RES = SCALE / GRID
export const FINE = 2
/** Jeden piksel gry w jednostkach sceny. */
export const PX = 1 / RES
export const INK = '#3a2117'

export const snap = (value: number, res = FINE): number => Math.round(value * res) / res
export const zoomOf = (ctx: Ctx): number => ctx.zoom ?? ctx.dense ?? 1
/** Wyrównuje do piksela płótna: do rzeczy, które się ruszają. Rysuj je po translate(), a nie w ruchomych współrzędnych. */
export const glide = (ctx: Ctx, value: number): number => snap(value, (ctx.res ?? RES) * zoomOf(ctx))
/** To samo dla elementów strony: co piksel ekranu. */
export const smoothly = (value: number): number => Math.round(value * devicePixelRatio) / devicePixelRatio
/** Czy pora na następną klatkę. Gdy okno jest w tle, wystarczy połowa, żeby nie grzać komputera. */
export const due = (elapsed: number): boolean => elapsed >= 1000 / (document.hasFocus() ? 60 : 30) - 4
/** Przesuwa rysunek o ułamek piksela gry bez rozmycia. */
export function moved(ctx: Ctx, x: number, y: number, paint: () => void): void {
  ctx.save()
  ctx.translate(glide(ctx, x), glide(ctx, y))
  paint()
  ctx.restore()
}

/** Wyrównuje piksele CSS do siatki. */
export const grid = (value: number): number => Math.round(value / GRID) * GRID

export function pen(canvas: HTMLCanvasElement, res = RES): Ctx {
  const ctx = canvas.getContext('2d')! as Ctx
  ctx.res = res
  return ctx
}

/** Dopasowuje płótno do miejsca: piksel siatki to zawsze pełna liczba pikseli płótna. */
export function fit(ctx: Ctx, width: number, height: number, dense = 1, zoom = dense): void {
  const { canvas } = ctx
  const [wide, tall] = [Math.max(1, Math.ceil(width / GRID)), Math.max(1, Math.ceil(height / GRID))]
  canvas.width = wide * zoom
  canvas.height = tall * zoom
  canvas.style.width = `${wide * GRID}px`
  canvas.style.height = `${tall * GRID}px`
  ctx.dense = dense
  ctx.zoom = zoom
  ctx.imageSmoothingEnabled = false
  const res = (ctx.res ?? RES) * zoom
  ctx.setTransform(res, 0, 0, res, 0, 0)
}

export function layer(width: number, height: number, res = RES, dense = 1, zoom = dense): Ctx {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(width * res)) * zoom
  canvas.height = Math.max(1, Math.ceil(height * res)) * zoom
  const ctx = pen(canvas, res)
  ctx.imageSmoothingEnabled = false
  ctx.dense = dense
  ctx.zoom = zoom
  ctx.scale(res * zoom, res * zoom)
  if (dense > 1) sized(canvas, canvas.width / zoom / res, canvas.height / zoom / res)
  return ctx
}

/** Rysuje w jednostkach postaci na płótnie sceny. (0, 0) wypada w punkcie x, y sceny. */
export function fine(ctx: Ctx, x: number, y: number, paint: () => void): void {
  const res = ctx.res ?? RES
  ctx.save()
  const zoom = zoomOf(ctx)
  ctx.setTransform(FINE * zoom, 0, 0, FINE * zoom, Math.round(x * res * zoom), Math.round(y * res * zoom))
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
  spare.dense = ctx.dense
  spare.zoom = ctx.zoom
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
  ctx.imageSmoothingEnabled = (ctx.dense ?? 1) > 1
  ctx.drawImage(spare.canvas, -px, -py)
  ctx.restore()
}

const shrunk = new WeakMap<HTMLCanvasElement, Map<number, HTMLCanvasElement>>()

/** Duży obrazek z paczki zmniejszony raz, do szerokości potrzebnej na płótnie. Zmniejszanie co klatkę dławiło kartę graficzną. */
export function shrink(image: HTMLCanvasElement, wide: number): HTMLCanvasElement {
  wide = Math.ceil(wide)
  if (image.width <= wide * 1.1) return image
  let sizes = shrunk.get(image)
  if (!sizes) shrunk.set(image, (sizes = new Map()))
  let small = sizes.get(wide)
  if (!small) {
    small = document.createElement('canvas')
    small.width = wide
    small.height = Math.max(1, Math.round((image.height * wide) / image.width))
    const c = small.getContext('2d')!
    c.imageSmoothingQuality = 'high'
    c.drawImage(image, 0, 0, small.width, small.height)
    sizes.set(wide, small)
  }
  return small
}

/** Rysuje gotową warstwę piksel w piksel, a gęsty obrazek z paczki gładko i w jego własnym rozmiarze. */
export function blit(ctx: Ctx, image: HTMLCanvasElement, x: number, y: number): void {
  const res = ctx.res ?? RES
  const size = sizeOf(image)
  if (size && image.width > size.w * res) {
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(shrink(image, size.w * res * zoomOf(ctx)), x, y, size.w, size.h)
    ctx.imageSmoothingEnabled = false
    return
  }
  ctx.drawImage(image, glide(ctx, x), glide(ctx, y), image.width / res, image.height / res)
}

/** Miękki cień pod postacią. Używany przy gęstych paczkach zamiast kratki. */
export function softShadow(ctx: Ctx, x: number, y: number, rx: number, ry: number): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(rx, ry)
  const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  fade.addColorStop(0, 'rgba(6, 8, 8, 0.75)')
  fade.addColorStop(0.55, 'rgba(6, 8, 8, 0.45)')
  fade.addColorStop(1, 'rgba(6, 8, 8, 0)')
  ctx.fillStyle = fade
  ctx.fillRect(-1, -1, 2, 2)
  ctx.restore()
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

/** Gęste płótno: zamiast kratki prawdziwa przezroczystość, a zamiast małych kwadratów okrągłe krople. */
function sleekBox(ctx: Ctx, color: string, x: number, y: number, w: number, h: number): void {
  if (w <= 0 || h <= 0) return
  ctx.fillStyle = tint(color)
  if (Math.abs(w - h) > 0.01 || w > 2) return ctx.fillRect(x, y, w, h)
  ctx.beginPath()
  ctx.arc(x + w / 2, y + h / 2, w * 0.56, 0, 7)
  ctx.fill()
}

export function box(ctx: Ctx, color: string, x: number, y: number, w = 1, h = 1): void {
  if ((ctx.dense ?? 1) > 1) return sleekBox(ctx, color, x, y, w, h)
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
  // Kratka idzie wprost w piksele gry, więc się nie rozmywa.
  const now = ctx.getTransform()
  ctx.save()
  ctx.globalAlpha = 1
  const zoom = zoomOf(ctx)
  ctx.imageSmoothingEnabled = false
  ctx.setTransform(zoom, 0, 0, zoom, Math.round(now.e), Math.round(now.f))
  ctx.fillStyle = weave(ctx, color, Math.min(3, level))
  ctx.fillRect(now.a < 0 ? -left - wide : left, top, wide, tall)
  ctx.restore()
}

export function disc(ctx: Ctx, color: string, cx: number, cy: number, rx: number, ry = rx): void {
  if ((ctx.dense ?? 1) > 1) {
    if (rx <= 0 || ry <= 0) return
    ctx.fillStyle = tint(color)
    ctx.beginPath()
    ctx.ellipse(cx, cy, rx, ry, 0, 0, 7)
    ctx.fill()
    return
  }
  const res = ctx.res ?? RES
  const step = 1 / res
  for (let dy = -ry; dy < ry; dy += step) {
    const at = (dy + step / 2) / ry
    const half = snap(rx * Math.sqrt(Math.max(0, 1 - at * at)), res)
    if (half > 0) box(ctx, color, cx - half, cy + dy, half * 2, step)
  }
}

export function line(ctx: Ctx, color: string, x0: number, y0: number, x1: number, y1: number, size = 1): void {
  if ((ctx.dense ?? 1) > 1) {
    ctx.strokeStyle = tint(color)
    ctx.lineWidth = size
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(x0 + size / 2, y0 + size / 2)
    ctx.lineTo(x1 + size / 2, y1 + size / 2)
    ctx.stroke()
    return
  }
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

const cache = remember<string, HTMLCanvasElement>()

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
  if ((ctx.dense ?? 1) > 1) {
    const fade = ctx.createLinearGradient(0, 0, 0, units)
    stops.forEach((color, i) => fade.addColorStop((i + 0.5) / stops.length, tint(color)))
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, wide, units)
    return
  }
  stops.forEach((color, i) => {
    box(ctx, color, 0, i * tall, wide, tall + PX)
    if (!i) return
    ctx.globalAlpha = 0.5
    box(ctx, color, 0, i * tall - PX * 4, wide, PX * 4)
    ctx.globalAlpha = 1
  })
}

export { tint }
