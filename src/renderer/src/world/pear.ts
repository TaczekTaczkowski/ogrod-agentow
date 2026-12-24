import { pearFile } from '../../../shared/packs'
import type { AgentId } from '../../../shared/types'
import { blit, box, disc, INK, layer, line, mix, outlined, snap, type Ctx, FINE, glide, moved } from './pixel'
import { exact, nearest } from './palette'
import { remember, skin as worn } from './skin'

/** Gruszki z ogrodu i bożek z pulpitu. */
export type PearId = AgentId | 'bozek'

export const SKIN: Record<PearId, string> = {
  bozek: '#ffd24a',
  klapsa: '#ff8f70',
  lukasowka: '#57aee0',
  faworytka: '#ffcb45',
  konferencja: '#56c2bd',
  pestka: '#a9d65c'
}
const BOOT: Record<PearId, string> = {
  bozek: '#c98a2b',
  klapsa: '#c98a3c',
  lukasowka: '#6b4a35',
  faworytka: '#d9485f',
  konferencja: '#2c5788',
  pestka: '#c94c3a'
}
/** Środek gruszki w poziomie. Stopy stoją na wysokości 38. */
const MID = 22
const PAD = 8
const WIDTH = 46
const HEIGHT = 42

export interface Pose {
  /** Przesunięcie tułowia w dół (siad) albo w górę. */
  bob?: number
  /** Uniesienie nóg. Ujemne: noga zwisa. */
  left?: number
  right?: number
  eyes?: 'open' | 'closed' | 'happy' | 'wide'
  look?: number
  mouth?: 'smile' | 'open' | 'sad'
  flip?: boolean
  /** Dokąd patrzą gałki oczne z paczki, od -1 do 1. */
  gaze?: [number, number]
  /** Siedzi na brzegu: nogi zwisają przed nim i się bujają. */
  dangle?: boolean
}

/** Obrys: wysokość i połowa szerokości. Smukła góra, pękaty dół. */
const SHAPE = [[7.5, 1.5], [8.5, 3.6], [10, 5.1], [12.5, 6.3], [15, 7], [18, 8.2], [21, 10.2], [24, 11.8], [27, 12.4], [29.5, 11.8], [31.5, 10], [33, 6.5]]

export function half(y: number): number {
  const next = SHAPE.findIndex(([at]) => at >= y)
  if (next <= 0) return SHAPE[0][1]
  const [[y0, a], [y1, b]] = [SHAPE[next - 1], SHAPE[next]]
  return a + ((b - a) * (y - y0)) / (y1 - y0)
}

/** Strój, po którym od razu widać, kto jest kim. */
const OUTFIT: Record<PearId, (c: Ctx) => void> = {
  // Toga przez ramię, diadem z klejnotem i bródka, jak u Gruszko BOGA
  bozek(c) {
    for (let y = 19; y < 33.5; y += 0.5) {
      const w = snap(half(Math.min(33, y)))
      for (let x = -w; x < w; x += 0.5) {
        const from = 27 - x * 0.62
        if (y < from) continue
        const fold = Math.sin((y - from) * 1.5 + x * 0.25)
        box(c, y < from + 1 ? '#d9962a' : x > w - 1.5 || fold < -0.7 ? '#e6c48a' : '#fffaea', MID + x, y, 0.5, 0.5)
      }
    }
    for (let x = -6; x < 6; x += 0.5) {
      const y = snap(13.5 + (1 - (x / 6) ** 2) * 0.9)
      box(c, '#a8660c', MID + x, y - 0.5, 0.5, 2)
      box(c, '#ffe88a', MID + x, y, 0.5, 1)
    }
    disc(c, '#a8660c', MID, 14.8, 1.8, 2)
    disc(c, '#49c3f7', MID, 14.8, 1.2, 1.5)
    box(c, '#ffffff', MID - 0.5, 14, 0.5, 0.5)
    for (let y = 0; y < 5; y += 0.5) {
      const w = snap(3.2 * Math.sqrt(1 - y / 5))
      box(c, '#d9cdbb', MID - w - 0.5, 28 + y, w * 2 + 1, 0.5)
      box(c, '#ffffff', MID - w, 28 + y, w * 2, 0.5)
    }
  },
  // Kask budowlany
  klapsa(c) {
    for (let y = 0; y < 7; y += 0.5) {
      const w = 8 * Math.sqrt(1 - (1 - y / 7) ** 2)
      box(c, '#f5b52e', MID - w, 5 + y, w * 2, 0.5)
      box(c, '#d18f17', MID + w * 0.45, 5 + y, w * 0.55, 0.5)
      box(c, '#ffe08a', MID - w * 0.65, 5 + y, w * 0.28, 0.5)
    }
    box(c, '#ffd15c', MID - 1.5, 4.5, 3, 7)
    box(c, '#d18f17', MID + 1, 5, 0.5, 6.5)
    box(c, '#a86f0d', MID - 9.5, 12, 19, 0.5)
    box(c, '#ffd15c', MID - 9.5, 11, 19, 1)
  },
  // Czapka detektywa w kratę
  lukasowka(c) {
    for (let y = 0; y < 6; y += 0.5) {
      const w = 7.5 * Math.sqrt(1 - (1 - y / 6) ** 2)
      box(c, '#b5835a', MID - w, 6 + y, w * 2, 0.5)
      box(c, '#94663f', MID + w * 0.5, 6 + y, w * 0.5, 0.5)
      if (y === 2 || y === 4) box(c, '#e0b98c', MID - w, 6 + y, w * 1.5, 0.5)
    }
    for (const x of [-4, 0, 4]) box(c, '#8a5c38', MID + x, 7.5, 0.5, 4.5)
    box(c, '#7a4f2e', MID - 11, 12, 9, 1.5)
    box(c, '#7a4f2e', MID + 2, 12, 9, 1.5)
    box(c, '#b5835a', MID - 10.5, 11.5, 21, 1)
    disc(c, '#7a4f2e', MID, 6, 1.5, 1)
  },
  // Beret malarki
  faworytka(c) {
    disc(c, '#a82f4b', MID - 1, 10, 9.5, 3.5)
    disc(c, '#d9485f', MID - 1.5, 9, 9, 3.2)
    disc(c, '#f27c8b', MID - 4, 8, 4, 1.2)
    box(c, '#a82f4b', MID - 1, 4.5, 1, 2)
    box(c, '#8a2440', MID - 6, 12.5, 12, 1)
  },
  // Muszka
  konferencja(c) {
    disc(c, '#e0526b', MID - 3, 30.5, 2.5, 2)
    disc(c, '#e0526b', MID + 3, 30.5, 2.5, 2)
    disc(c, '#a82f4b', MID, 30.5, 1.2, 1.2)
  },
  // Wianek
  pestka(c) {
    for (let i = -3; i <= 3; i++) disc(c, i % 2 ? '#4f9a4c' : '#7cc96b', MID + i * 2.1, 12 - Math.abs(i) * 0.3, 1.6, 1.2)
    for (const [x, color] of [[-5, '#ffffff'], [0, '#ff8fb8'], [5, '#ffd257']] as const) {
      for (const [dx, dy] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) disc(c, color, MID + x + dx, 11.5 + dy, 1)
      disc(c, color === '#ffd257' ? '#e8476a' : '#ffd257', MID + x, 11.5, 0.8)
    }
  }
}

/** Kolor skóry i sposób, w jaki trafia na ekran. Do gotowego ciała z paczki ręce muszą pasować bez podmiany palety. */
export function skinOf(id: PearId): { skin: string; dye: (color: string) => string } {
  const own = worn()?.pears[id]?.color
  // Domyślny kolor wpisany w paczce to nadal domyślny kolor.
  const custom = own && own !== SKIN[id]
  const drawn = worn()?.images[pearFile(id, 'cialo.png')]
  return { skin: own ?? SKIN[id], dye: custom ? exact : drawn ? (color) => exact(nearest(color)) : (color) => color }
}

interface Art {
  body: HTMLCanvasElement
  boot: HTMLCanvasElement
  /** Ręka: obrys, skóra i połysk dłoni. */
  arm: [string, string, string]
}
const arts = remember<PearId, Art>()

export function pearArt(id: PearId): Art {
  let art = arts.get(id)
  if (art) return art
  const { skin, dye } = skinOf(id)
  const images = worn()?.images
  const tone = (light: number) => dye(light >= 0 ? mix(skin, '#fff6e0', light) : mix(skin, '#5a3422', -light))
  const edge = dye(mix(skin, '#3a2117', 0.85))
  const c = layer(WIDTH + PAD * 2, HEIGHT + PAD * 2, FINE)
  c.translate(PAD, PAD)
  // Ogonek i listek
  line(c, '#7a4a2c', MID - 0.5, 9, MID + 0.5, 1, 2)
  line(c, '#a8703f', MID - 0.5, 8, MID + 0.5, 1, 0.5)
  if (id !== 'faworytka') {
    for (let i = 0; i < 9; i += 0.5) {
      const w = Math.sin((i / 9) * Math.PI) * 2.6
      box(c, '#3f9a4b', MID + 2 + i, 3 - i * 0.22 - w, 0.5, w * 2)
      box(c, '#74cf6a', MID + 2 + i, 3 - i * 0.22 - w, 0.5, w)
    }
    line(c, '#2f7a3d', MID + 2, 3, MID + 9, 1.5, 0.5)
  }
  // Tułów z miękkim światłem z lewej góry
  for (let y = 7.5; y < 33.5; y += 0.5) {
    const w = snap(half(Math.min(33, y)))
    for (let x = -w; x < w; x += 0.5) {
      const nx = (x + 0.25) / w
      const light = -0.62 * nx - ((y - 21) / 13) * 0.42 - nx * nx * 0.28
      const color = light > 0.3 ? tone(0.42) : light > -0.5 ? tone(0) : tone(-0.24)
      box(c, color, MID + x, y, 0.5, 0.5)
    }
  }
  // Połysk
  disc(c, tone(0.72), MID - 7.7, 21.5, 0.9, 2.4)
  disc(c, tone(0.72), MID - 8.5, 26, 0.6, 0.7)
  OUTFIT[id](c)

  const b = layer(12, 12, FINE)
  b.translate(1, 1)
  box(b, tone(-0.3), 3, 0, 3.5, 4)
  disc(b, BOOT[id], 5, 5.8, 3.8, 2.4)
  box(b, BOOT[id], 2.5, 3, 4.5, 2.5)
  box(b, mix(BOOT[id], '#ffffff', 0.4), 2.5, 3, 4.5, 0.5)
  disc(b, mix(BOOT[id], '#ffffff', 0.35), 6, 5, 1.2, 0.6)
  box(b, mix(BOOT[id], INK, 0.55), 1.5, 7.2, 7, 0.8)
  art = {
    body: images?.[pearFile(id, 'cialo.png')] ?? outlined(c, edge, 1),
    boot: images?.[pearFile(id, 'but.png')] ?? outlined(b, mix(BOOT[id], INK, 0.8), 1),
    arm: [edge, tone(-0.08), tone(0.35)]
  }
  arts.set(id, art)
  return art
}

/** Rączka zakończona dłonią, z obrysem. */
function arm(ctx: Ctx, art: Art, x0: number, y0: number, x1: number, y1: number): void {
  for (const [color, r] of [[art.arm[0], 2.5], [art.arm[1], 1.5]] as const) {
    for (let i = 0; i <= 14; i++) disc(ctx, color, x0 + ((x1 - x0) * i) / 14, y0 + ((y1 - y0) * i) / 14 + Math.sin((i / 14) * Math.PI) * 0.8, r)
    disc(ctx, color, x1, y1, r + 0.4)
  }
  disc(ctx, art.arm[2], x1 - 0.5, y1 - 0.5, 0.8)
}

function paint(ctx: Ctx, id: PearId, pose: Pose): void {
  const art = pearArt(id)
  const { bob = 0, left = 0, right = 0, dangle = false } = pose
  const boots = () => {
    if (dangle) {
      blit(ctx, art.boot, 11.5 - left * 0.5, 31 - Math.abs(left) * 0.5)
      blit(ctx, art.boot, 20.5 + right * 0.5, 31 - Math.abs(right) * 0.5)
      return
    }
    blit(ctx, art.boot, 11, 29 - left)
    blit(ctx, art.boot, 21, 29 - right)
  }
  // W siadzie stopy są przed brzuszkiem
  const front = dangle || bob >= 3
  if (!front) boots()
  // Tułów buja się jako całość, a stopy zostają na ziemi
  ctx.save()
  ctx.translate(0, glide(ctx, bob))
  const images = worn()?.images
  const [near, far] = [images?.[pearFile(id, 'reka-prawa.png')], images?.[pearFile(id, 'reka-lewa.png')]]
  const swing = dangle ? 0 : (left - right) * 0.7
  if (far) blit(ctx, far, -PAD, swing - PAD)
  else arm(ctx, art, 12, 24, 7.5, 28.5 + swing)
  const eyeballs = images?.[pearFile(id, 'oczy.png')]
  const [gx, gy] = pose.gaze ?? [pose.look ?? 0, 0]
  if (eyeballs) blit(ctx, eyeballs, -PAD + gx * (pose.flip ? -1 : 1), gy * 0.7 - PAD)
  const mien = pose.mouth === 'open' ? 'cialo-krzyk.png' : pose.eyes === 'closed' || pose.eyes === 'happy' ? 'cialo-mrugniecie.png' : 'cialo.png'
  blit(ctx, images?.[pearFile(id, mien)] ?? art.body, -PAD, -PAD)
  if (front) moved(ctx, 0, -bob, boots)
  if (near) blit(ctx, near, -PAD, -PAD)
  else arm(ctx, art, 32, 25, 37.5, 28)

  const own = worn()?.pears[id]
  if (own?.face !== false) face(ctx, id, pose, own?.faceX ?? 0, own?.faceY ?? 0)
  ctx.restore()
}

function face(ctx: Ctx, id: PearId, { eyes = 'open', look = 0, mouth = 'smile' }: Pose, dx: number, dy: number): void {
  const mid = MID + dx
  const y = 22 + dy
  for (const side of [-1, 1]) {
    const x = mid + side * 4.5 + look
    disc(ctx, id === 'klapsa' ? '#ef6a50' : '#ff8f70', mid + side * 8 + look * 0.5, y + 4, 1.8, 1.1)
    if (eyes === 'closed') {
      box(ctx, INK, x - 1.5, y + 0.5, 3, 0.5)
      box(ctx, INK, x - 2, y, 0.5, 0.5)
      box(ctx, INK, x + 1.5, y, 0.5, 0.5)
    } else if (eyes === 'happy') {
      line(ctx, INK, x - 2, y + 1, x - 0.25, y - 1, 0.5)
      line(ctx, INK, x - 2, y + 0.5, x - 0.25, y - 1.5, 0.5)
      line(ctx, INK, x - 0.25, y - 1, x + 1.5, y + 1, 0.5)
      line(ctx, INK, x - 0.25, y - 1.5, x + 1.5, y + 0.5, 0.5)
    } else {
      const r = eyes === 'wide' ? 2.6 : 2
      disc(ctx, INK, x, y, r, r + 0.7)
      box(ctx, '#ffffff', x - 1, y - 2, 1.5, 1.5)
      box(ctx, '#ffffff', x + 0.5, y + 1, 0.5, 0.5)
    }
    if (id === 'konferencja') {
      // Okulary
      for (let i = 0; i < 28; i++) {
        const angle = (i / 28) * Math.PI * 2
        box(ctx, INK, x + Math.cos(angle) * 3.4 - 0.25, y + Math.sin(angle) * 3.6 - 0.25, 0.5, 0.5)
      }
    }
  }
  if (id === 'konferencja') box(ctx, INK, mid + look - 1, y - 0.5, 2, 0.5)
  const [mx, my] = [mid + look, y + 4]
  if (mouth === 'open') {
    disc(ctx, INK, mx, my + 0.5, 1.8, 1.7)
    disc(ctx, '#ff7d92', mx, my + 1.2, 1, 0.6)
  } else {
    const curve = mouth === 'sad' ? -1 : 1
    box(ctx, INK, mx - 1, my + (curve > 0 ? 1 : 0), 2, 0.5)
    box(ctx, INK, mx - 1.5, my + 0.5, 0.5, 0.5)
    box(ctx, INK, mx + 1, my + 0.5, 0.5, 0.5)
    box(ctx, INK, mx - 2, my + (curve > 0 ? 0 : 1), 0.5, 0.5)
    box(ctx, INK, mx + 1.5, my + (curve > 0 ? 0 : 1), 0.5, 0.5)
  }
}

/** Rysuje gruszkę. x i y to lewy górny róg jej miejsca. */
export function drawPear(ctx: Ctx, id: PearId, x: number, y: number, pose: Pose = {}): void {
  ctx.save()
  if (pose.flip) {
    // Odbicie wokół środka tułowia, żeby gruszka nie przeskakiwała w bok.
    ctx.translate(glide(ctx, x) + MID * 2, glide(ctx, y))
    ctx.scale(-1, 1)
  } else ctx.translate(glide(ctx, x), glide(ctx, y))
  paint(ctx, id, pose)
  ctx.restore()
}
