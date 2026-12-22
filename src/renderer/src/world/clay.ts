import { mix } from './pixel'

// Rzeźba dla największej postaci. Każdy kształt ma wysokość, z wysokości liczymy światło,
// a wynik sprowadzamy do kilku płaskich tonów: cień, baza i światło.

export type Material = 'skin' | 'cloth' | 'hair' | 'gold' | 'gem' | 'stem' | 'leaf' | 'cosmos'

const RAMPS: Record<Material, string[]> = {
  skin: ['#c9761d', '#f0a52c', '#f0a52c', '#ffcb47', '#ffcb47', '#ffcb47', '#ffe391', '#ffe391'],
  cloth: ['#cc9558', '#e6c48a', '#e6c48a', '#f6deb0', '#fdf0d0', '#fffaea', '#fffaea', '#fffaea'],
  hair: ['#a89a88', '#d9cdbb', '#d9cdbb', '#d9cdbb', '#fffaea', '#fffaea', '#fffaea', '#fffaea'],
  gold: ['#7d4c2e', '#a56c40', '#c9761d', '#c9761d', '#f0a52c', '#ffe391', '#fffaea', '#fffaea'],
  gem: ['#1f6a78', '#1f6a78', '#2e949b', '#56c2bd', '#9be3d8', '#fffaea', '#fffaea', '#fffaea'],
  stem: ['#3a2117', '#5a3422', '#7d4c2e', '#7d4c2e', '#a56c40', '#a56c40', '#cc9558', '#cc9558'],
  leaf: ['#1f4a33', '#2f6b38', '#4a9640', '#4a9640', '#76bd4a', '#a9d65c', '#a9d65c', '#dff0a0'],
  cosmos: ['#8f3029', '#8f3029', '#c94c3a', '#c94c3a', '#c94c3a', '#ef6a50', '#ef6a50', '#ff8f70']
}
const NAMES = Object.keys(RAMPS) as Material[]
const COLORS = NAMES.map((name) => RAMPS[name].map(pack))
const SHINY = new Set<Material>(['gold', 'gem', 'skin'])
const EMPTY = -1e6
/** Większy skok wysokości to krawędź, a nie zbocze. */
const CLIFF = 9

function pack(color: string): number {
  const n = parseInt(mix(color, color, 0).slice(1), 16)
  return (255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)
}

export interface Fired {
  image: HTMLCanvasElement
  x: number
  y: number
}

export class Clay {
  private readonly w: number
  private readonly h: number
  private readonly z: Float32Array
  private readonly mat: Uint8Array

  /** Prostokąt w jednostkach rzeźby i liczba pikseli na jednostkę. */
  constructor(readonly x0: number, readonly y0: number, width: number, height: number, private readonly s: number) {
    this.w = Math.ceil(width * s)
    this.h = Math.ceil(height * s)
    this.z = new Float32Array(this.w * this.h).fill(EMPTY)
    this.mat = new Uint8Array(this.w * this.h)
  }

  /** Wspólna pętla: shape zwraca wysokość albo NaN, gdy punkt leży poza kształtem. */
  field(box: [number, number, number, number], material: Material, shape: (x: number, y: number, under: number) => number, soft = 0): this {
    const { s, w } = this
    const id = NAMES.indexOf(material)
    const [left, top, right, bottom] = [box[0] - this.x0, box[1] - this.y0, box[2] - this.x0, box[3] - this.y0].map((v) => Math.floor(v * s))
    for (let j = Math.max(0, top); j <= Math.min(this.h - 1, bottom); j++) {
      for (let i = Math.max(0, left); i <= Math.min(w - 1, right); i++) {
        const o = j * w + i
        const old = this.z[o]
        const next = shape(this.x0 + (i + 0.5) / s, this.y0 + (j + 0.5) / s, old)
        if (Number.isNaN(next)) continue
        const near = soft && this.mat[o] === id ? Math.max(0, soft - Math.abs(old - next)) / soft : 0
        if (next >= old) this.mat[o] = id
        this.z[o] = Math.max(old, next) + (near * near * soft) / 4
      }
    }
    return this
  }

  ball(material: Material, x: number, y: number, rx: number, ry: number, rz: number, z: number, soft = 0): this {
    return this.field([x - rx, y - ry, x + rx, y + ry], material, (px, py) => z + rz * Math.sqrt(1 - ((px - x) / rx) ** 2 - ((py - y) / ry) ** 2), soft)
  }

  /** Zwężający się walec. cut: równo ucięte końce, jak w bransolecie. */
  limb(material: Material, a: number[], b: number[], soft = 0, cut = false): this {
    const [ax, ay, ar, az] = a
    const [bx, by, br, bz] = b
    const [dx, dy] = [bx - ax, by - ay]
    const long = dx * dx + dy * dy || 1
    const r = Math.max(ar, br)
    return this.field([Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r], material, (x, y) => {
      const at = ((x - ax) * dx + (y - ay) * dy) / long
      if (cut && (at < 0 || at > 1)) return NaN
      const t = Math.max(0, Math.min(1, at))
      const radius = ar + (br - ar) * t
      return az + (bz - az) * t + Math.sqrt(radius * radius - (x - ax - dx * t) ** 2 - (y - ay - dy * t) ** 2)
    }, soft)
  }

  /** Kosmyk: gładka krzywa przez punkty [x, y, promień, wysokość]. */
  lock(material: Material, points: number[][], soft = 0, steps = 9): this {
    let last = points[0]
    for (let p = 0; p < points.length - 1; p++) {
      const [a, b, c, d] = [points[Math.max(0, p - 1)], points[p], points[p + 1], points[Math.min(points.length - 1, p + 2)]]
      for (let i = 1; i <= steps; i++) {
        const t = i / steps
        const next = b.map((v, n) => 0.5 * (2 * v + (c[n] - a[n]) * t + (2 * a[n] - 5 * v + 4 * c[n] - d[n]) * t * t + (3 * v - a[n] - 3 * c[n] + d[n]) * t ** 3))
        next[2] = Math.max(0.6, next[2])
        this.limb(material, last, next, soft)
        last = next
      }
    }
    return this
  }

  /** Zmienia wysokość tego, co już jest. Z materiałem: okrywa, na przykład szatą. */
  press(box: [number, number, number, number], change: (x: number, y: number) => number, material?: (x: number, y: number) => Material): this {
    const { s, w } = this
    for (let j = Math.max(0, Math.floor((box[1] - this.y0) * s)); j <= Math.min(this.h - 1, (box[3] - this.y0) * s); j++) {
      for (let i = Math.max(0, Math.floor((box[0] - this.x0) * s)); i <= Math.min(w - 1, (box[2] - this.x0) * s); i++) {
        const o = j * w + i
        if (this.z[o] === EMPTY) continue
        const [x, y] = [this.x0 + (i + 0.5) / s, this.y0 + (j + 0.5) / s]
        const by = change(x, y)
        if (Number.isNaN(by)) continue
        this.z[o] += by
        if (material) this.mat[o] = NAMES.indexOf(material(x, y))
      }
    }
    return this
  }

  /** Miękkie wybrzuszenie albo rowek wzdłuż odcinka: mięsień, ścięgno, żyła, zgięcie. */
  swell(ax: number, ay: number, bx: number, by: number, r: number, height: number): this {
    const [dx, dy] = [bx - ax, by - ay]
    const long = dx * dx + dy * dy || 1
    return this.press([Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.max(ax, bx) + r, Math.max(ay, by) + r], (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / long))
      const d = ((x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2) / (r * r)
      return d < 1 ? height * (1 - d) ** 2 : NaN
    })
  }

  /** Liczy światło i oddaje gotowy obrazek. */
  fire(): Fired {
    const { w, h, z, mat, s } = this
    const image = document.createElement('canvas')
    image.width = w
    image.height = h
    const data = new ImageData(w, h)
    const out = new Uint32Array(data.data.buffer)
    const at = (i: number, j: number) => (i < 0 || j < 0 || i >= w || j >= h ? EMPTY : z[j * w + i])
    const slope = (back: number, here: number, front: number) => {
      const [a, b] = [here - back, front - here]
      const [okA, okB] = [Math.abs(a) < CLIFF, Math.abs(b) < CLIFF]
      return okA && okB ? (a + b) / 2 : okA ? a : okB ? b : 0
    }
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const o = j * w + i
        const here = z[o]
        if (here === EMPTY) continue
        const [left, right, up, down] = [at(i - 1, j), at(i + 1, j), at(i, j - 1), at(i, j + 1)]
        const ramp = COLORS[mat[o]]
        const dx = slope(left, here, right) * s
        const dy = slope(up, here, down) * s
        const long = Math.sqrt(dx * dx + dy * dy + 1)
        const [nx, ny, nz] = [-dx / long, -dy / long, 1 / long]
        // Cień rzucany przez to, co wyżej w stronę światła
        let shade = 0
        for (let n = 1; n < 6; n++) if (at(Math.round(i - n * 2.6 * s), Math.round(j - n * 6 * s)) > here + n * 5 + 3) shade += 0.075
        const main = Math.max(0, nx * -0.36 + ny * -0.6 + nz * 0.71)
        let light = 0.16 + main * 0.66 - shade
        // Złota poświata na krawędziach od aureoli za plecami
        light += (1 - nz) ** 3 * (ny < 0.35 ? 0.42 : 0.12)
        if (SHINY.has(NAMES[mat[o]])) light += main ** 24 * (NAMES[mat[o]] === 'skin' ? 0.22 : 0.4)
        const edge = Math.max(left, right, up, down) - here > CLIFF
        const level = light * (ramp.length - 1)
        out[o] = ramp[edge ? 0 : Math.max(0, Math.min(ramp.length - 1, Math.round(level)))]
      }
    }
    image.getContext('2d')!.putImageData(data, 0, 0)
    return { image, x: this.x0, y: this.y0 }
  }
}
