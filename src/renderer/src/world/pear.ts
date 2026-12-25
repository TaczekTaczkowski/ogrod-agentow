import { pearFile } from '../../../shared/packs'
import type { AgentId } from '../../../shared/types'
import { blit, box, disc, INK, layer, line, mix, outlined, snap, type Ctx, FINE, glide, moved } from './pixel'
import { sculpture } from './craft'
import { belly, cape, OUTFITS, tool } from './rpg'
import { remember, skin as worn } from './skin'
import { skinOf, type PearId } from './tone'

export { SKIN, skinOf, type PearId } from './tone'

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
  /** Bez własnego nakrycia głowy: miejsce na czapkę Mikołaja. */
  festive?: boolean
}

/** Obrys: wysokość i połowa szerokości. Smukła góra, pękaty dół. */
const SHAPE = [[7.5, 1.5], [8.5, 3.6], [10, 5.1], [12.5, 6.3], [15, 7], [18, 8.2], [21, 10.2], [24, 11.8], [27, 12.4], [29.5, 11.8], [31.5, 10], [33, 6.5]]

export function half(y: number): number {
  const next = SHAPE.findIndex(([at]) => at >= y)
  if (next <= 0) return SHAPE[0][1]
  const [[y0, a], [y1, b]] = [SHAPE[next - 1], SHAPE[next]]
  return a + ((b - a) * (y - y0)) / (y1 - y0)
}

/** Bożek: toga przez ramię, diadem z klejnotem i bródka, jak u Gruszko BOGA. */
function toga(c: Ctx): void {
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
}

/** Czy gruszkę rysuje kod. Paczka z własnym ciałem ma na nim swój strój. */
const dressed = (id: PearId): id is AgentId => id !== 'bozek' && !worn()?.images[pearFile(id, 'cialo.png')]
/** O ile nakrycie głowy wystaje nad zwykłą gruszkę, w jednostkach postaci. */
export const crestOf = (id: AgentId): number => (dressed(id) ? OUTFITS[id].crest : 0)

interface Art {
  body: HTMLCanvasElement
  /** Bez nakrycia głowy. */
  bare: HTMLCanvasElement
  boot: HTMLCanvasElement
  /** Ręka: obrys, skóra i połysk dłoni. */
  arm: [string, string, string]
}
const arts = remember<PearId, Art>()

function idol(tone: (light: number) => string, edge: string): HTMLCanvasElement {
  const c = layer(WIDTH + PAD * 2, HEIGHT + PAD * 2, FINE)
  c.translate(PAD, PAD)
  // Ogonek i listek
  line(c, '#7a4a2c', MID - 0.5, 9, MID + 0.5, 1, 2)
  line(c, '#a8703f', MID - 0.5, 8, MID + 0.5, 1, 0.5)
  for (let i = 0; i < 9; i += 0.5) {
    const w = Math.sin((i / 9) * Math.PI) * 2.6
    box(c, '#3f9a4b', MID + 2 + i, 3 - i * 0.22 - w, 0.5, w * 2)
    box(c, '#74cf6a', MID + 2 + i, 3 - i * 0.22 - w, 0.5, w)
  }
  line(c, '#2f7a3d', MID + 2, 3, MID + 9, 1.5, 0.5)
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
  toga(c)
  return outlined(c, edge, 1)
}

function hero(id: AgentId, hat: boolean): HTMLCanvasElement {
  const c = sculpture(WIDTH + PAD * 2, HEIGHT + PAD * 2)
  c.translate(PAD, PAD)
  belly(c, id, half)
  OUTFITS[id].wear(c, half)
  if (hat) OUTFITS[id].head(c)
  return outlined(c, INK, 0.5)
}

export function pearArt(id: PearId): Art {
  let art = arts.get(id)
  if (art) return art
  const { skin, dye } = skinOf(id)
  const images = worn()?.images
  const tone = (light: number) => dye(light >= 0 ? mix(skin, '#fff6e0', light) : mix(skin, '#5a3422', -light))
  const edge = dye(mix(skin, '#3a2117', 0.85))
  const drawn = images?.[pearFile(id, 'cialo.png')]
  const b = layer(12, 12, FINE)
  b.translate(1, 1)
  box(b, tone(-0.3), 3, 0, 3.5, 4)
  disc(b, BOOT[id], 5, 5.8, 3.8, 2.4)
  box(b, BOOT[id], 2.5, 3, 4.5, 2.5)
  box(b, mix(BOOT[id], '#ffffff', 0.4), 2.5, 3, 4.5, 0.5)
  disc(b, mix(BOOT[id], '#ffffff', 0.35), 6, 5, 1.2, 0.6)
  box(b, mix(BOOT[id], INK, 0.55), 1.5, 7.2, 7, 0.8)
  art = {
    body: drawn ?? (id === 'bozek' ? idol(tone, edge) : hero(id, true)),
    bare: drawn ?? (id === 'bozek' ? idol(tone, edge) : hero(id, false)),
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

/** Wszystko za tułowiem: peleryna i lewa ręka z narzędziem. W siadzie i przy stole wigilijnym narzędzie odkłada. */
function behind(ctx: Ctx, id: PearId, art: Art, swing: number, armed: boolean): void {
  if (!dressed(id)) return arm(ctx, art, 12, 24, 7.5, 28.5 + swing)
  cape(ctx, id)
  if (armed) tool(ctx, id, 6.5, 28.5 + swing)
  arm(ctx, art, 12, 24, 6.5, 28.5 + swing)
}

/** Obrazek dla paczki: to, co za tułowiem. */
export function behindArt(id: AgentId): HTMLCanvasElement {
  const c = layer(WIDTH + PAD * 2, HEIGHT + PAD * 2, FINE)
  c.translate(PAD, PAD)
  behind(c, id, pearArt(id), 0, true)
  return c.canvas
}

/** Rysuje gruszkę zawczasu, żeby pierwszy ruch się nie zacinał. */
export function warmPear(id: AgentId): void {
  behind(layer(1, 1, FINE), id, pearArt(id), 0, true)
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
  // Tułów buja się jako całość, a stopy zostają na ziemi
  ctx.save()
  ctx.translate(0, glide(ctx, bob))
  const images = worn()?.images
  const [near, far] = [images?.[pearFile(id, 'reka-prawa.png')], images?.[pearFile(id, 'reka-lewa.png')]]
  const swing = dangle ? 0 : (left - right) * 0.7
  if (far) blit(ctx, far, -PAD, swing - PAD)
  else behind(ctx, id, art, swing, !dangle && !pose.festive && bob < 3)
  if (!front) moved(ctx, 0, -bob, boots)
  const eyeballs = images?.[pearFile(id, 'oczy.png')]
  const [gx, gy] = pose.gaze ?? [pose.look ?? 0, 0]
  if (eyeballs) blit(ctx, eyeballs, -PAD + gx * (pose.flip ? -1 : 1), gy * 0.7 - PAD)
  const mien = pose.mouth === 'open' ? 'cialo-krzyk.png' : pose.eyes === 'closed' || pose.eyes === 'happy' ? 'cialo-mrugniecie.png' : 'cialo.png'
  blit(ctx, images?.[pearFile(id, mien)] ?? (pose.festive ? art.bare : art.body), -PAD, -PAD)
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
