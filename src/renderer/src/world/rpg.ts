/**
 * Drużyna RPG: dawne gruszki z buzią i kolorem jak zawsze, przebrane za kowala, tropiciela, barda, maga i stratega.
 * Układ jest ten sam co w pear.ts: środek w 22, stopy na 38.
 */
import { as, barbs, block, carve, egg, finished, forged, form, hide, peel, RAMPS, sculpture, slab, tube, turnedSolid, upright, weave, wood, type Point, type Ramp, type Solid, type Stuff } from './craft'
import { blit, box, disc, INK, line, mix, type Ctx } from './pixel'
import type { AgentId } from '../../../shared/types'
import { remember } from './skin'
import { SKIN, skinOf } from './tone'

/** Środek gruszki w poziomie. */
const M = 22
const { bark, linen, navy, crimson, teal, gold, steel, leaf, glass, parchment, ember, honey, coal } = RAMPS
type Half = (y: number) => number
const GOLD = as(gold), IRON = as(steel, forged), LEATHER = as(bark, hide), CLOTH = (r: Ramp) => as(r, weave)
const TAN = as(['#5a3422', '#7d4c2e', '#a56c40', '#cc9558', '#e6c48a'], hide)

/** Skórka od cienia do światła. */
const SKINS: Record<AgentId, Ramp> = {
  klapsa: ['#c94c3a', '#ef6a50', '#ff8f70', '#ffb893', '#ffd9bf'],
  lukasowka: ['#2c5788', '#3a7fb8', '#57aee0', '#8fd6f2', '#cdeffa'],
  faworytka: ['#c9761d', '#f0a52c', '#ffcb47', '#ffe391', '#fdf0d0'],
  konferencja: ['#1f6a78', '#2e949b', '#56c2bd', '#9be3d8', '#d8f6ee'],
  pestka: ['#4a9640', '#76bd4a', '#a9d65c', '#dff0a0', '#fdf0d0']
}
/** Paczka może podać własny kolor skórki. */
function ramp(id: AgentId): Ramp {
  const { skin, dye } = skinOf(id)
  const own: Ramp = skin === SKIN[id] ? SKINS[id] : [mix(skin, '#5a3422', 0.45), mix(skin, '#5a3422', 0.22), skin, mix(skin, '#fff6e0', 0.3), mix(skin, '#fff6e0', 0.6)]
  return own.map(dye) as unknown as Ramp
}
/** Tułów o obrysie half(), z ziarnem jak na korze Jesiona. */
export function belly(c: Ctx, id: AgentId, half: Half): void {
  const z = (x: number, y: number) => {
    const w = half(Math.min(33, y))
    const u = (x - M) / w
    return Math.abs(u) < 1 && y > 7.5 && y < 33.5 ? Math.sqrt(1 - u * u) * w * 0.62 + (y - 20) * 0.16 : null
  }
  carve(c, { area: [M - 13, 7.5, M + 13, 33.5], z }, as(ramp(id), (x, y) => peel(x, y) * 0.8 - 0.12))
}
const spark = (c: Ctx, x: number, y: number, s = 1) => {
  box(c, '#ffe391', x - s, y, s * 2 + 0.5, 0.5)
  box(c, '#ffe391', x, y - s, 0.5, s * 2 + 0.5)
}
function gem(c: Ctx, x: number, y: number, ramp: Ramp, r = 1.2): void {
  form(c, egg(x, y, r + 0.7), GOLD, INK, 0)
  form(c, egg(x, y, r, r, 1.2), as(ramp), ramp[0], 0)
  box(c, '#fffaea', x - 0.5, y - 0.5, 0.5, 0.5)
}
function twig(c: Ctx, x: number, y: number): void {
  form(c, tube([[x - 0.6, y + 4, 1], [x, y, 1.1]]), as(bark, upright))
  form(c, turnedSolid(slab([[0, 0], [2, -1.9], [5, -2.2], [8.4, 0], [5, 2], [2, 1.6]], 1.6), x + 0.6, y + 2, -0.3), as(leaf, (_u, v) => (Math.abs(v) < 0.3 ? 0.4 : 0)))
}
/** Pas i strój trzymają się obrysu gruszki. */
const wrap = (half: Half, top: number, foot: number, cut: (x: number, y: number) => boolean = () => true, rise = 0.4): Solid => ({
  area: [M - 13, top, M + 13, foot],
  z: (x, y) => { const w = half(Math.min(33, y)); const u = (x - M) / w; return Math.abs(u) < 1 && y > top && y < Math.min(33.4, foot) && cut(x - M, y) ? Math.sqrt(1 - u * u) * w * 0.62 + rise * Math.min(1, y - top) + Math.sin(x * 1.1) * 0.12 : null }
})
const cloak = (c: Ctx, ramp: Ramp, trim: Stuff) => {
  const line = (dy: number, w: number): Point[] => [[M - 7, 14], [M + 7, 14], [M + 12 + w, 20], [M + 15.6 + w, 28], [M + 17 + w, 34.4 + dy], [M - 17 - w, 34.4 + dy], [M - 15.6 - w, 28], [M - 12 - w, 20]]
  form(c, slab(line(1.4, 0.4), 1.6), trim)
  form(c, slab(line(0, -0.4), 2.6, (x) => Math.sin(x * 1.15) * 0.9), CLOTH(ramp), INK, 0)
}
/** Peleryny za plecami. */
const CAPES: Partial<Record<AgentId, (c: Ctx) => void>> = {
  lukasowka: (c) => cloak(c, leaf, GOLD),
  konferencja: (c) => cloak(c, navy, GOLD),
  pestka: (c) => cloak(c, crimson, as(parchment))
}
interface Outfit {
  /** Nakrycie głowy. Na Wigilię zastępuje je czapka Mikołaja. */
  head: (c: Ctx) => void
  wear: (c: Ctx, half: Half) => void
  /** O ile czubek wystaje nad ogonek zwykłej gruszki. */
  crest: number
}
/** Pióro: long to długość, wide to połowa szerokości, tip to kolor czubka. */
function plume(c: Ctx, x: number, y: number, angle: number, long: number, wide: number, color: Ramp, tip = color): void {
  const vane: Solid = {
    area: [-wide, -long, wide, 0.6],
    z(u, v) {
      const p = -v / long
      const torn = Math.abs(Math.sin(v * 0.9)) > 0.97 ? 0.6 : 1
      const w = Math.max(0.5, Math.sin((p * 0.9 + 0.06) * Math.PI) * wide * torn)
      return p > -0.05 && p < 1 && Math.abs(u) < w ? 1.3 * Math.sqrt(1 - (u / w) ** 2) : null
    }
  }
  form(c, turnedSolid(vane, x, y, angle), (_u, v) => as(v < -long * 0.74 ? tip : color, barbs))
}
export const OUTFITS: Record<AgentId, Outfit> = {
  // Kowal: hełm z rogami, skórzany fartuch i sakiewka
  klapsa: {
    crest: 1,
    wear(c, half) {
      form(c, wrap(half, 28.6, 33.6), LEATHER)
      form(c, block(M - 2.2, 28, 4.4, 3, 0.9), GOLD)
      form(c, block(M + 4.6, 29.6, 4.4, 3, 0.8), TAN)
    },
    head(c) {
      twig(c, M + 0.4, 0.6)
      for (const side of [-1, 1]) form(c, tube([[M + side * 7, 9, 1.9], [M + side * 10.4, 7.6, 1.5], [M + side * 12, 4, 1], [M + side * 11.6, 1.4, 0.5]]), as(linen, upright))
      form(c, slab([[M - 8, 13], [M - 7.6, 8.4], [M - 4.6, 5], [M, 3.8], [M + 4.6, 5], [M + 7.6, 8.4], [M + 8, 13]], 4), IRON)
      form(c, block(M - 1.6, 3.6, 3.2, 9, 1), GOLD)
      form(c, block(M - 9.2, 11, 18.4, 3, 1.1), GOLD)
      for (const x of [-7, -3.5, 3.5, 7]) form(c, egg(M + x, 12.5, 0.7), IRON, null, 0)
      gem(c, M, 12.4, RAMPS.coral, 1)
    }
  },
  // Tropiciel: kapelusz z piórem i pas przez brzuch
  lukasowka: {
    crest: 1,
    wear: (c, half) => form(c, wrap(half, 17, 33.6, (x, y) => Math.abs(y - 28.6 - x * 0.42) < 1), LEATHER),
    head(c) {
      twig(c, M - 0.6, 0.6)
      form(c, slab([[M - 7.6, 13], [M - 7, 7.6], [M - 3, 3.6], [M + 1.6, 4.6], [M + 6.4, 7.8], [M + 7.6, 13]], 3.6, (x, y) => Math.sin(x * 0.8 + y * 0.6) * 0.35), CLOTH(leaf))
      form(c, slab([[M - 12.4, 12.6], [M - 7, 11.2], [M + 7, 11.2], [M + 14.6, 13.4], [M + 7, 14.6], [M - 7, 14.6], [M - 11, 15]], 1.5), CLOTH(leaf))
      form(c, block(M - 7.6, 9.6, 15.2, 2.2, 0.9), LEATHER, INK, 1)
      plume(c, M + 5, 10.6, 0.75, 12, 2.2, crimson)
      gem(c, M + 5, 10.6, glass, 1)
    }
  },
  // Bard: dawny beret z wielkim piórem i bufiaste spodnie w pasy
  faworytka: {
    crest: 4,
    wear(c, half) {
      form(c, wrap(half, 29.4, 33.6), (x) => CLOTH(Math.floor((x + 100) / 3) % 2 ? crimson : parchment))
      form(c, wrap(half, 28.4, 30.2), GOLD, INK, 0)
      gem(c, M, 29.4, glass, 1)
    },
    head(c) {
      form(c, tube([[M + 0.6, 7, 1.1], [M + 1.2, 1.6, 1.1]]), as(bark, upright))
      plume(c, M + 5, 9.6, 0.62, 17, 3, teal, steel)
      form(c, egg(M - 1, 9.6, 10.2, 4.4, 0.9, (x, y) => Math.sin(x * 0.7 + y) * 0.3), CLOTH(crimson))
      form(c, block(M - 7.6, 11.6, 15.2, 2.4, 1), GOLD)
      gem(c, M + 5.4, 10.2, glass, 1.1)
    }
  },
  // Mag: gwiezdny kapelusz. Okulary i muszka zostają.
  konferencja: {
    crest: 6,
    wear(c) {
      for (const side of [-1, 1]) form(c, slab([[M, 30.4], [M + side * 4.8, 28.2], [M + side * 5, 32.6]], 1.5), CLOTH(crimson), INK, 1)
      gem(c, M, 30.4, honey, 0.9)
    },
    head(c) {
      form(c, slab([[M - 7.6, 12.4], [M - 5.6, 6.4], [M - 3.6, 1.4], [M - 0.6, -3], [M + 4.6, -5.4], [M + 9.6, -3.4], [M + 10.6, 0.6], [M + 6.4, -0.6], [M + 5, 2.4], [M + 6, 6.6], [M + 7.6, 12.4]], 3.4, (x, y) => Math.sin(y * 1.1 + x * 0.25) * 0.5), CLOTH(navy))
      form(c, slab([[M - 13.4, 13], [M - 7, 11.2], [M + 7, 11.2], [M + 13.4, 12.4], [M + 8, 15], [M - 8, 15]], 1.6), CLOTH(navy))
      form(c, block(M - 7.8, 9.4, 15.6, 2.6, 1), GOLD)
      gem(c, M, 10.6, RAMPS.coral, 1.1)
      for (const [x, y, size] of [[-2.6, 5, 1], [2, 0.4, 1], [3, 6.6, 0.5]]) spark(c, M + x, y, size)
    }
  },
  // Strateg: korona z kwiatami z dawnego wianka i pas z klamrą
  pestka: {
    crest: 1,
    wear(c, half) {
      form(c, wrap(half, 28.8, 31), LEATHER)
      form(c, block(M - 2, 28.2, 4, 3.4, 0.9), GOLD)
    },
    head(c) {
      twig(c, M + 3, 2.4)
      form(c, slab([[M - 7.4, 13.4], [M - 8.6, 5.6], [M - 4, 9], [M, 4], [M + 4, 9], [M + 8.6, 5.6], [M + 7.4, 13.4]], 1.4, (x) => Math.sqrt(Math.max(0, 1 - ((x - M) / 9) ** 2)) * 3), GOLD)
      for (const [x, y] of [[-8.6, 5.2], [0, 3.6], [8.6, 5.2]]) form(c, egg(M + x, y, 1.3), as(glass))
      for (const [x, color] of [[-5.4, parchment], [0, RAMPS.coral], [5.4, parchment]] as const) {
        for (const [dx, dy] of [[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]]) form(c, egg(M + x + dx, 12.4 + dy, 1.1), as(color), color[0], 0)
        disc(c, '#ffcb47', M + x, 12.4, 0.8)
      }
    }
  }
}
/** W wolnej, lewej dłoni: punkt (0, 0) to środek dłoni. */
const TOOLS: Record<AgentId, (c: Ctx) => void> = {
  klapsa(c) {
    form(c, tube([[0, 6, 1], [0, -11, 1]]), as(bark, upright))
    form(c, slab([[-5.4, -17], [5.4, -17], [6, -14], [5.4, -10.6], [-5.4, -10.6], [-6, -14]], 1.4), IRON)
    form(c, block(-1.6, -17.6, 3.2, 7.6, 0.9), GOLD)
  },
  lukasowka(c) {
    form(c, tube([[0, 4, 1.1], [0, -5, 1]]), as(bark, upright))
    form(c, egg(0, -9.6, 5.2, 5.2, 0.7), GOLD)
    form(c, egg(0, -9.6, 3.8, 3.8, 0.25), as(glass), '#7d4c2e', 0)
    line(c, '#fffaea', -2.4, -9.6, -0.8, -12, 1)
  },
  faworytka(c) {
    const at = (s: Solid) => turnedSolid(s, -0.4, 0.6, -0.35)
    form(c, at(tube([[0, 2, 1], [0, -12, 0.9]])), as(bark, upright))
    form(c, at(block(-1.8, -15.6, 3.6, 4, 0.9)), LEATHER)
    form(c, at(slab([[-1.6, 0], [1.6, 0], [4.4, 3.4], [4.6, 7], [0, 10], [-4.6, 7], [-4.4, 3.4]], 2)), as(honey, upright))
    form(c, at(egg(0, 4.6, 1.5, 1.5, 0)), as([INK, INK, INK, INK, INK]), INK, 0)
  },
  konferencja(c) {
    form(c, tube([[0.4, 9, 0.9], [-0.4, 0, 1.1], [0.2, -13, 1.2]]), as(bark, upright))
    for (const side of [-1, 1]) form(c, tube([[0, -12, 0.9], [side * 3, -14.6, 0.8], [side * 2.4, -18, 0.6]]), as(bark, upright))
    form(c, slab([[0, -21], [2.2, -17], [0, -13], [-2.2, -17]], 1.6, undefined, 1.3), as(glass))
    spark(c, -5, -20)
    spark(c, 4.6, -22, 0.5)
  },
  pestka(c) {
    form(c, tube([[0, 9, 0.9], [0, -17, 0.8]]), as(bark, upright))
    form(c, slab([[0, -21.4], [1.4, -18.6], [0, -16.6], [-1.4, -18.6]], 1), GOLD)
    form(c, slab([[-0.6, -16], [-6, -15.4], [-11, -16.4], [-8.6, -12.4], [-11, -8.4], [-6, -7.4], [-0.6, -8.4]], 1, (u) => Math.sin(u * 0.9) * 0.6), CLOTH(crimson))
    form(c, egg(-4.8, -11, 1.7, 1.5), GOLD, INK, 0)
    form(c, egg(-4.8, -13, 0.9, 1.1), GOLD, null, 0)
  }
}
const cache = remember<string, HTMLCanvasElement>()
const art = (key: string, w: number, h: number, dx: number, dy: number, paint: (c: Ctx) => void) => {
  let image = cache.get(key)
  if (!image) { const c = sculpture(w, h); c.translate(dx, dy); paint(c); cache.set(key, (image = finished(c))) }
  return image
}
/** Peleryna. (0, 0) to róg gruszki. */
export const cape = (ctx: Ctx, id: AgentId): void => {
  const paint = CAPES[id]
  if (paint) blit(ctx, art(`${id}|peleryna`, 62, 58, 8, 8, paint), -8, -8)
}
/** Narzędzie w dłoni, której środek jest w punkcie x, y. */
export const tool = (ctx: Ctx, id: AgentId, x: number, y: number): void => blit(ctx, art(`${id}|narzedzie`, 40, 44, 20, 28, TOOLS[id]), x - 20, y - 28)

const TUBS: Record<AgentId, [Ramp, Stuff]> = { klapsa: [navy, IRON], lukasowka: [crimson, GOLD], faworytka: [leaf, GOLD], konferencja: [['#7d4c2e', '#a56c40', '#cc9558', '#e6c48a', '#f6deb0'], LEATHER], pestka: [teal, GOLD] }
const LOADS: Record<AgentId, (c: Ctx) => void> = {
  klapsa(c) {
    for (const [x, y, r, hot] of [[6, 16.6, 3, 0], [11, 16, 3, 1], [24, 16.6, 3, 1], [28, 17, 2.4, 0]]) form(c, egg(x, y, r, r * 0.9, 1), as(hot ? ember : coal, forged))
    form(c, slab([[12.6, 17.6], [14, 13.4], [9.6, 11.4], [5.6, 7.4], [10, 7], [25, 7], [25, 11.2], [20.4, 12.6], [22, 17.6]], 1.6), IRON)
    form(c, tube([[22, 7, 0.9], [27.6, -2, 0.9]]), as(bark, upright))
    form(c, turnedSolid(block(-3.6, -2.2, 7.2, 4.4, 1.1), 27.8, -2.4, 0.55), IRON)
  },
  lukasowka(c) {
    form(c, tube([[25, 18, 1.3], [28, 3, 1.3]]), as(parchment, upright))
    form(c, block(8, 9, 14, 10, 1), as(bark, wood))
    form(c, slab([[8, 10], [8.6, 5.6], [11, 3.6], [19, 3.6], [21.4, 5.6], [22, 10]], 2.4), as(['#5a3422', '#7d4c2e', '#a56c40', '#cc9558', '#e6c48a'], wood))
    for (const x of [9.6, 18.4]) form(c, block(x, 4, 1.8, 14, 0.7), IRON)
    form(c, block(13.2, 8, 3.6, 4.4, 0.9), GOLD)
    box(c, INK, 14.8, 9.6, 0.5, 1.5)
    form(c, egg(4.6, 13.4, 3.4, 4.6, 0.7), as(glass))
    form(c, egg(4.8, 14.8, 1.6, 1.3), as(crimson), INK, 0)
    form(c, block(2.4, 7.4, 4.6, 2, 0.8), as(linen))
  },
  faworytka(c) {
    for (const [x, y, a, r] of [[23, 9, 0.3, navy], [26, 11, 0.55, ember]] as const) {
      form(c, turnedSolid(tube([[0, 8, 0.7], [0, -5, 0.7]]), x, y, a), as(honey, upright))
      form(c, turnedSolid(slab([[-1.2, -5], [0, -10], [1.2, -5]], 1), x, y, a), as(r))
    }
    for (const [x, y, r] of [[5.4, 8.6, crimson], [12.6, 6.6, navy], [19.6, 9.6, RAMPS.honey]] as const) {
      form(c, block(x - 3, y, 6, 11, 1.4), IRON)
      form(c, egg(x, y, 3.2, 1.4, 0.4), as(r))
      form(c, slab([[x - 1.8, y], [x + 1.4, y], [x + 1, y + 3], [x - 0.6, y + 5.4], [x - 1.4, y + 2.4]], 0.8), as(r), r[0], 0)
    }
  },
  konferencja(c) {
    for (const [x, y, w, r] of [[3, 14.4, 17, crimson], [4.6, 10.8, 14, leaf], [3.6, 7.2, 14, navy]] as const) {
      form(c, block(x + 1, y + 0.6, w, 2.6, 0.5), as(parchment))
      form(c, block(x, y, w - 2, 3.6, 1.1), as(r, hide))
      form(c, block(x + 2, y, 1.2, 3.6, 0.5), GOLD, null, 0)
    }
    form(c, tube([[8, 6.4, 1.2], [8, 3, 1.2]]), as(parchment))
    form(c, slab([[8, -1.4], [9.1, 1], [8, 2.2], [6.9, 1]], 0.9), as(ember), '#c9761d', 0)
    form(c, block(22.6, 3.6, 3, 6, 0.9), as(glass))
    form(c, egg(24, 12.4, 4.8, 4.8, 0.7), as(glass))
    form(c, slab([[19.8, 12], [24, 11.4], [28.2, 12], [27.4, 15], [24, 16.6], [20.6, 15]], 1.7), as(RAMPS.fresh), '#2f6b38', 0)
    form(c, block(22, 2, 4.2, 2.2, 0.8), as(linen))
  },
  pestka(c) {
    for (const [x, y] of [[4.6, 9], [10, 7]]) {
      form(c, tube([[x, y - 2, 1.7], [x, y + 9, 1.7]]), as(parchment, upright))
      form(c, block(x - 2, y + 2.6, 4, 1.4, 0.6), as(crimson), INK, 0)
    }
    form(c, slab([[15, 18.6], [15, 9.6], [16.8, 9.6], [16.8, 11], [19, 11], [19, 9.6], [21, 9.6], [21, 11], [23.2, 11], [23.2, 9.6], [25.4, 9.6], [25.4, 18.6]], 0.9), IRON)
    for (const x of [14.6, 25.6]) {
      form(c, tube([[x, 19, 2], [x, 8, 2]]), IRON)
      form(c, slab([[x - 2.7, 7.4], [x, 1.6], [x + 2.7, 7.4]], 1.6), as(crimson, wood))
    }
    form(c, slab([[18.6, 18.6], [18.6, 14.6], [20.2, 13.4], [21.8, 14.6], [21.8, 18.6]], 0.8), as(bark, upright))
  }
}
const MARKS: Record<AgentId, (c: Ctx, x: number, y: number) => void> = {
  klapsa(c, x, y) { box(c, '#5a3422', x - 0.25, y - 1, 0.5, 2.5); box(c, '#5a3422', x - 1.25, y - 1.5, 2.5, 1) },
  lukasowka(c, x, y) { disc(c, '#5a3422', x - 0.25, y - 0.25, 1.2); disc(c, '#cdeffa', x - 0.25, y - 0.25, 0.7); box(c, '#5a3422', x + 0.75, y + 0.75, 1, 1) },
  faworytka(c, x, y) { disc(c, '#8f3029', x - 0.6, y + 1, 0.8, 0.6); box(c, '#8f3029', x, y - 1.5, 0.5, 2.5); box(c, '#8f3029', x, y - 1.5, 1.5, 0.5) },
  konferencja(c, x, y) { box(c, '#17495a', x - 0.25, y - 1.5, 0.5, 3.5); box(c, '#17495a', x - 1.5, y - 0.25, 3.5, 0.5) },
  pestka(c, x, y) { box(c, '#8f3029', x - 1.5, y + 0.5, 3, 1); for (const d of [-1.5, -0.25, 1]) box(c, '#8f3029', x + d, y - 0.75, 0.5, 1.25) }
}
/** Mała taczka z ładunkiem i herbem, bez koła. Obrazek ma margines 3. */
export function barrow(id: AgentId): HTMLCanvasElement {
  const c = sculpture(38, 46)
  c.translate(3, 3)
  const [paint, band] = TUBS[id]
  LOADS[id](c)
  form(c, tube([[9, 29, 1.2], [7.4, 36, 1.2]]), as(bark, upright))
  form(c, block(5.4, 35.6, 4.4, 1.6, 0.7), IRON)
  form(c, tube([[0.4, 28, 1.3], [22, 31, 1.3]]), as(['#5a3422', '#7d4c2e', '#a56c40', '#cc9558', '#e6c48a'], wood))
  form(c, tube([[0.6, 28, 1.6], [3.4, 28.4, 1.6]]), LEATHER)
  form(c, slab([[2.6, 18], [29.8, 18], [25, 27.4], [22.6, 29.2], [9.4, 29.2], [7, 27.4]], 1.7, (_x, y) => Math.min(1, Math.min(...[18, 21.6, 25.2, 29].map((e) => Math.abs(y - e)))) * 0.8), as(paint, wood))
  for (const [a, b] of [[5.4, 10], [24.6, 20.4]]) {
    form(c, slab([[a, 18.4], [a + 2, 18.4], [b + 1.8, 29], [b, 29]], 0.8), band)
    for (const p of [0.3, 0.75]) box(c, '#fffaea', a + 0.75 + (b - a) * p, 18.4 + 10.6 * p, 0.5, 0.5)
  }
  form(c, egg(16.2, 23.6, 3.4, 3.4, 0.5), band)
  form(c, egg(16.2, 23.6, 2.5, 2.5, 0.1), as(parchment), INK, 0)
  MARKS[id](c, 16, 23.4)
  form(c, block(1.2, 16.4, 30, 2.6, 1.1), as(id === 'pestka' || id === 'faworytka' ? gold : ['#5a3422', '#7d4c2e', '#a56c40', '#cc9558', '#e6c48a'], wood))
  return finished(c)
}
