import { FINE, INK, layer, noise, outlined, pen, tint, type Ctx } from './pixel'
import { remember } from './skin'

/**
 * Rzeźbiarka: gruszki, narzędzia i taczki powstają tak samo jak pień Jesiona.
 * Bryła mówi, jak wypukły jest każdy piksel, a światło z lewej góry wybiera jeden z pięciu odcieni materiału.
 */
export type Ramp = readonly [string, string, string, string, string]
/** Od cienia do światła. */
export const RAMPS = {
  coral: ['#8f3029', '#c94c3a', '#ef6a50', '#ff8f70', '#ffb893'],
  russet: ['#a56c40', '#cc9558', '#e6c48a', '#f6deb0', '#fdf0d0'],
  honey: ['#a56c40', '#c9761d', '#f0a52c', '#ffcb47', '#ffe391'],
  peach: ['#c94c3a', '#ef6a50', '#ffb893', '#ffd9bf', '#fdf0d0'],
  fresh: ['#4a9640', '#76bd4a', '#a9d65c', '#dff0a0', '#fdf0d0'],
  linen: ['#a56c40', '#cc9558', '#e6c48a', '#f6deb0', '#fdf0d0'],
  bark: ['#3a2117', '#5a3422', '#7d4c2e', '#a56c40', '#cc9558'],
  navy: ['#113240', '#17495a', '#2c5788', '#3a7fb8', '#57aee0'],
  crimson: ['#5a3422', '#8f3029', '#c94c3a', '#ef6a50', '#ff8f70'],
  teal: ['#113240', '#17495a', '#1f6a78', '#2e949b', '#56c2bd'],
  gold: ['#7d4c2e', '#c9761d', '#f0a52c', '#ffcb47', '#ffe391'],
  steel: ['#3a2117', '#75675a', '#a89a88', '#d9cdbb', '#fffaea'],
  snow: ['#75675a', '#a89a88', '#d9cdbb', '#fdf0d0', '#fffaea'],
  leaf: ['#1f4a33', '#2f6b38', '#4a9640', '#76bd4a', '#a9d65c'],
  glass: ['#2c5788', '#57aee0', '#8fd6f2', '#cdeffa', '#fffaea'],
  parchment: ['#a56c40', '#e6c48a', '#f6deb0', '#fdf0d0', '#fffaea'],
  ember: ['#8f3029', '#c94c3a', '#f0a52c', '#ffcb47', '#fffaea'],
  coal: ['#3a2117', '#3a2117', '#5a3422', '#75675a', '#a89a88']
} as const satisfies Record<string, Ramp>

export type Point = [number, number]
type Area = [number, number, number, number]
/** Bryła: prostokąt, w którym leży, i wysokość każdego punktu. Null: tu jej nie ma. */
export interface Solid {
  area: Area
  z: (x: number, y: number) => number | null
  /** Obrócona bryła podaje fakturze swoje własne współrzędne. */
  local?: (x: number, y: number) => Point
}
/** Materiał: kolory i faktura, która rozjaśnia albo przyciemnia. */
export interface Stuff {
  ramp: Ramp
  grain?: (x: number, y: number) => number
}

export const speck = (x: number, y: number, seed = 0): number => noise(Math.round(x * 2) * 1.37 + Math.round(y * 2) * 57.31 + seed)
const around = (points: readonly Point[], pad = 0): Area => [Math.min(...points.map(([x]) => x)) - pad, Math.min(...points.map(([, y]) => y)) - pad, Math.max(...points.map(([x]) => x)) + pad, Math.max(...points.map(([, y]) => y)) + pad]

// ---- faktury ----
const crisp = (x: number, y: number) => (speck(x, y) - 0.5) * 0.2
/** Skórka gruszki: ziarno i ciemniejsze kropki. */
export const peel = (x: number, y: number): number => (speck(x, y, 7) > 0.965 ? -0.45 : crisp(x, y) * 0.8)
/** Płótno: drobna kratka. */
export const weave = (x: number, y: number): number => ((Math.round(x * 2) + Math.round(y * 2)) % 2 ? 0.07 : -0.07) + crisp(x, y) * 0.6
/** Skóra: przetarcia i rysy. */
export const hide = (x: number, y: number): number => crisp(x, y) * 1.3 + (noise(Math.round(x * 2 + y * 2) * 3.1) > 0.93 ? 0.22 : 0)
/** Drewno: słoje wzdłuż deski. */
export const wood = (x: number, y: number): number => Math.sin(y * 3.4 + Math.sin(x * 0.27 + y * 0.2) * 1.7) * 0.2 + crisp(x, y)
export const upright = (x: number, y: number): number => wood(y, x)
/** Kuty metal. */
export const forged = (x: number, y: number): number => (noise(Math.floor(x * 0.9) * 5.3 + Math.floor(y * 0.9) * 91.7) - 0.5) * 0.32 + (speck(x, y, 3) > 0.97 ? 0.4 : 0)
/** Pióro: promienie odchodzą od stosiny. */
export const barbs = (x: number, y: number): number => (Math.abs(x) < 0.3 ? -0.55 : Math.sin((y - Math.abs(x) * 1.1) * 3.2) * 0.22 + (x < 0 ? 0.14 : -0.16))
export const as = (ramp: Ramp, grain?: Stuff['grain']): Stuff => ({ ramp, grain })

// ---- bryły ----
/** Wielokąt z zaokrąglonym brzegiem. Fold: dodatkowe fałdy i wgłębienia. */
export function slab(points: Point[], round: number, fold?: (x: number, y: number) => number, rise = 1): Solid {
  return {
    area: around(points),
    z(x, y) {
      let inside = false
      let near = round
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [[x0, y0], [x1, y1]] = [points[i], points[j]]
        if (y0 > y !== y1 > y && x < ((x1 - x0) * (y - y0)) / (y1 - y0) + x0) inside = !inside
        const [dx, dy] = [x1 - x0, y1 - y0]
        const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)))
        near = Math.min(near, Math.hypot(x - x0 - t * dx, y - y0 - t * dy))
      }
      return inside ? rise * Math.sqrt(round * round - (round - near) ** 2) + (fold?.(x, y) ?? 0) : null
    }
  }
}
export const block = (x: number, y: number, w: number, h: number, round = 1, fold?: (x: number, y: number) => number, rise = 1): Solid => slab([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], round, fold, rise)

export function egg(cx: number, cy: number, rx: number, ry = rx, rise = 1, fold?: (x: number, y: number) => number): Solid {
  return {
    area: [cx - rx, cy - ry, cx + rx, cy + ry],
    z(x, y) {
      const far = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
      return far < 1 ? rise * Math.min(rx, ry) * Math.sqrt(1 - far) + (fold?.(x, y) ?? 0) : null
    }
  }
}

/** Wałek wzdłuż punktów [x, y, promień]: ręce, trzonki i gałęzie. */
export function tube(path: Array<[number, number, number]>, fold?: (along: number) => number): Solid {
  const widest = Math.max(...path.map(([, , r]) => r))
  return {
    area: around(path.map(([x, y]) => [x, y] as Point), widest),
    z(x, y) {
      let best: number | null = null
      for (let i = 0; i + 1 < path.length || i === 0; i++) {
        const [x0, y0, r0] = path[i]
        const [x1, y1, r1] = path[i + 1] ?? path[i]
        const [dx, dy] = [x1 - x0, y1 - y0]
        const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1)))
        const r = r0 + (r1 - r0) * t
        const far = Math.hypot(x - x0 - t * dx, y - y0 - t * dy)
        if (far < r) best = Math.max(best ?? -99, Math.sqrt(r * r - far * far) + (fold?.((i + t) / Math.max(1, path.length - 1)) ?? 0))
      }
      return best
    }
  }
}

/** Stawia bryłę w punkcie x, y i obraca. Światło dalej pada z lewej góry. */
export function turnedSolid({ area: [x0, y0, x1, y1], z }: Solid, x: number, y: number, angle: number): Solid {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  const local = (px: number, py: number): Point => [(px - x) * cos + (py - y) * sin, -(px - x) * sin + (py - y) * cos]
  const corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([u, v]) => [x + u * cos - v * sin, y + u * sin + v * cos] as Point)
  return { area: around(corners), z: (px, py) => z(...local(px, py)), local }
}

let darker: Map<number, number> | null = null
const fresh = remember<string, true>()
const codes = remember<string, number>()
/** Kolor po zamianie palety, jako liczba. */
function rgb(color: string): number {
  let code = codes.get(color)
  if (code === undefined) codes.set(color, (code = parseInt(tint(color).slice(1, 7), 16)))
  return code
}
/** Każdy kolor i ten sam kolor w cieniu. */
function shades(): Map<number, number> {
  if (darker && fresh.has('cienie')) return darker
  darker = new Map()
  for (const ramp of Object.values(RAMPS)) for (let i = 1; i < 5; i++) if (!darker.has(rgb(ramp[i]))) darker.set(rgb(ramp[i]), rgb(ramp[i - 1]))
  fresh.set('cienie', true)
  return darker
}

/** Cień, który część rzuca na to, co już jest pod nią. */
function shadeUnder(c: Ctx, part: HTMLCanvasElement, [x, y, w, h]: Area, dx: number, dy: number): void {
  if (w <= 0 || h <= 0) return
  const map = shades()
  const below = c.getImageData(x, y, w, h)
  const over = part.getContext('2d')!.getImageData(x - dx, y - dy, w, h).data
  const { data } = below
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3] || !over[i + 3]) continue
    const dark = map.get((data[i] << 16) | (data[i + 1] << 8) | data[i + 2])
    if (dark === undefined) continue
    data[i] = dark >> 16
    data[i + 1] = (dark >> 8) & 255
    data[i + 2] = dark & 255
  }
  c.putImageData(below, x, y)
}

/** Nakłada gotową część: cień pod nią, cienki kontur i sama część. */
export function put(c: Ctx, part: Ctx, edge: string | null = INK, drop = 2): void {
  const { width, height } = c.canvas
  if (drop) shadeUnder(c, part.canvas, [0, 0, width, height], 1, drop)
  const image = edge ? outlined(part, edge, 0.5) : part.canvas
  c.save()
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.drawImage(image, 0, 0)
  c.restore()
}

export function blank(c: Ctx): Ctx {
  const l = layer(c.canvas.width / FINE, c.canvas.height / FINE, FINE)
  l.setTransform(c.getTransform())
  return l
}

/** Płótno do rzeźbienia. Piksele są w zwykłej pamięci, więc można je szybko czytać. */
export function sculpture(width: number, height: number): Ctx {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * FINE)
  canvas.height = Math.ceil(height * FINE)
  canvas.getContext('2d', { willReadFrequently: true })
  const c = pen(canvas, FINE)
  c.imageSmoothingEnabled = false
  c.dense = c.zoom = 1
  c.setTransform(FINE, 0, 0, FINE, 0, 0)
  return c
}

/** Gotowy rysunek na zwykłym płótnie, które szybko trafia na ekran. */
export function finished(c: Ctx): HTMLCanvasElement {
  const out = layer(c.canvas.width / FINE, c.canvas.height / FINE, FINE)
  out.setTransform(1, 0, 0, 1, 0, 0)
  out.drawImage(c.canvas, 0, 0)
  return out.canvas
}

/** Rzeźbi bryłę światłem, tak jak korę Jesiona. Sama bryła, bez konturu i cienia. */
export const carve = (c: Ctx, solid: Solid, stuff: Stuff | ((x: number, y: number) => Stuff)): void => form(c, solid, stuff, null, 0)

/** Jedna gotowa część: cień na tym, co pod spodem, cienki kontur i bryła. */
export function form(c: Ctx, solid: Solid, stuff: Stuff | ((x: number, y: number) => Stuff), edge: string | null = INK, drop = 2): void {
  const left = Math.floor(solid.area[0] * 2)
  const top = Math.floor(solid.area[1] * 2)
  const cols = Math.ceil(solid.area[2] * 2) - left + 1
  const rows = Math.ceil(solid.area[3] * 2) - top + 1
  const grid = new Float32Array(cols * rows)
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) grid[j * cols + i] = solid.z((left + i + 0.5) / 2, (top + j + 0.5) / 2) ?? NaN
  const has = (i: number, j: number) => i >= 0 && i < cols && j >= 0 && j < rows && grid[j * cols + i] === grid[j * cols + i]
  // Margines na kontur i cień
  const pad = 1 + drop
  const { e, f } = c.getTransform()
  const [px, py, w, h] = [Math.round(left + e) - pad, Math.round(top + f) - pad, cols + pad * 2, rows + pad * 2]
  const image = c.getImageData(px, py, w, h)
  const { data } = image
  const paint = (k: number, color: number) => {
    data[k] = color >> 16
    data[k + 1] = (color >> 8) & 255
    data[k + 2] = color & 255
    data[k + 3] = 255
  }
  const map = shades()
  const rim = edge ? rgb(edge) : 0
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [i, j, k] = [x - pad, y - pad, (y * w + x) * 4]
      if (has(i, j)) continue
      if (edge && (has(i - 1, j) || has(i + 1, j) || has(i, j - 1) || has(i, j + 1) || has(i - 1, j - 1) || has(i + 1, j - 1) || has(i - 1, j + 1) || has(i + 1, j + 1))) paint(k, rim)
      else if (drop && data[k + 3] && has(i - 1, j - drop)) {
        const dark = map.get((data[k] << 16) | (data[k + 1] << 8) | data[k + 2])
        if (dark !== undefined) paint(k, dark)
      }
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      if (!has(i, j)) continue
      const z = grid[j * cols + i]
      const read = (a: number, b: number) => (has(a, b) ? grid[b * cols + a] : z)
      const [x, y] = [(left + i + 0.5) / 2, (top + j + 0.5) / 2]
      const [u, v] = solid.local?.(x, y) ?? [x, y]
      const { ramp, grain } = typeof stuff === 'function' ? stuff(u, v) : stuff
      const sx = read(i + 1, j) - read(i - 1, j)
      const sy = read(i, j + 1) - read(i, j - 1)
      const light = (sx * 0.5 + sy * 0.62 + 0.62) / Math.hypot(sx, sy, 1) + (grain?.(u, v) ?? 0)
      paint(((j + pad) * w + i + pad) * 4, rgb(ramp[light > 0.88 ? 4 : light > 0.55 ? 3 : light > 0.14 ? 2 : light > -0.3 ? 1 : 0]))
    }
  }
  c.putImageData(image, px, py)
}
