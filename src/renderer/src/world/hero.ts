import { HERO_BOX, pearFile } from '../../../shared/packs'
import type { AgentId } from '../../../shared/types'
import { as, barbs, blank, block, carve, egg, finished, forged, form, hide, peel, put, RAMPS, sculpture, slab, speck, tube, turnedSolid, upright, weave, type Point, type Ramp, type Solid, type Stuff } from './craft'
import type { Pose } from './pear'
import { blit, box, disc, FINE, glide, INK, layer, line, mix, moved, outlined, snap, type Ctx } from './pixel'
import { remember, sizeOf, skin as worn } from './skin'
import { SKIN, skinOf } from './tone'

/**
 * Drużyna bohaterów z gry: kowal, tropiciel, bard, mag i strateg.
 * Rysunek ma własny układ: środek postaci to M, a ziemia jest na wysokości 73.
 * W ogrodzie środek gruszki to 22, a ziemia 38, stąd przesunięcia DX i DY.
 */
const M = 50
const [DX, DY] = [-28, -35]
const SIZE = HERO_BOX / FINE
/** Lewy górny róg obrazka postaci w układzie ogrodu. */
const LEFT = 22 - SIZE / 2
const TOP = 38 - (SIZE - 8)

const { bark, linen, navy, crimson, teal, gold, steel, snow, leaf, glass, parchment, ember, honey } = RAMPS
const LEATHER = as(bark, hide)
const LINEN = as(linen, weave)
const NAVY = as(navy, weave)
const CRIMSON = as(crimson, weave)
const TEAL = as(teal, weave)
const GOLD = as(gold)
const STEEL = as(steel, forged)
const FUR = as(snow, (x, y) => (speck(x, y, 11) - 0.5) * 0.5)

/** Prawdziwe odmiany gruszek: skórka jest naturalna, a kolor klasy nosi strój. */
const SKINS: Record<AgentId, Ramp> = { klapsa: RAMPS.coral, lukasowka: RAMPS.russet, faworytka: honey, konferencja: RAMPS.peach, pestka: RAMPS.fresh }

/** Ubranie na tułowiu. Up: o ile odstaje od skóry, więc brzeg łapie światło, a pod nim jest cień. */
interface Cloth {
  stuff: Stuff
  up: number
}
interface Hero {
  /** Obrys: wysokość i połowa szerokości. */
  shape: Point[]
  cloth: (x: number, y: number) => Cloth | null
  sleeve: Stuff
  cuff: Stuff
  /** Dokąd sięga rękaw, od 0 do 1. Dalej jest gołe przedramię. */
  rolled: number
  boot: Ramp
  shoulder: number
  wide: number
  /** O ile czubek głowy jest wyżej niż u bożka, który ma 38 jednostek. */
  crest: number
  /** Rumieniec na skórce od słońca. */
  blush: Ramp
  /** Peleryna za plecami. */
  cape?: (c: Ctx) => void
  wear: (c: Ctx) => void
  /** Nakrycie głowy. Festive: na Wigilię. */
  head: (c: Ctx, festive: boolean) => void
  /** To, co leży na twarzy: nos, broda, wąsy, okulary. */
  beard?: (c: Ctx) => void
  face: { y: number; gap: number; iris: string; mouth: number; wide?: number; still?: boolean; brow: { color: string; y: number; tilt: number; thick: number } }
  /** Narzędzia i miejsca dłoni, gdy stoi bez pracy. */
  tools: { left?: Point; right?: Point; paint: (c: Ctx, left: Point, right: Point) => void }
}

/** Wspólna sylwetka gruszki: mała głowa, wcięta szyja, okrągły brzuszek. */
const pear = (wide: number, top = 32): Point[] =>
  ([[0, 2.6], [0.02, 5.4], [0.07, 7.9], [0.16, 9.7], [0.27, 10.9], [0.37, 12.6], [0.46, 15], [0.56, 17.3], [0.68, 18.6], [0.8, 18.3], [0.89, 16.2], [0.96, 12.6], [1, 8.6]] as Point[]).map(([p, w]) => [top + (69.5 - top) * p, w * wide])

const stitches = (c: Ctx, color: string, x0: number, y0: number, x1: number, y1: number) => {
  const count = Math.round(Math.hypot(x1 - x0, y1 - y0) / 1.5)
  for (let i = 0; i < count; i += 1) box(c, color, x0 + ((x1 - x0) * i) / count, y0 + ((y1 - y0) * i) / count, Math.abs(x1 - x0) > Math.abs(y1 - y0) ? 1 : 0.5, Math.abs(x1 - x0) > Math.abs(y1 - y0) ? 0.5 : 1)
}

const spark = (c: Ctx, x: number, y: number, size: number, color = '#ffe391') => {
  box(c, color, x - size, y, size * 2 + 0.5, 0.5)
  box(c, color, x, y - size, 0.5, size * 2 + 0.5)
}

function gem(c: Ctx, x: number, y: number, ramp: Ramp, r: number): void {
  form(c, egg(x, y, r + 0.8), GOLD, INK, 0)
  form(c, egg(x, y, r, r, 1.3), as(ramp), ramp[0], 0)
  box(c, '#fffaea', x - r * 0.5, y - r * 0.6, 0.5, 0.5)
}

/** Ogonek z listkiem, na którym widać nerwy. */
function stem(c: Ctx, x: number, y: number, side: 1 | -1 = 1): void {
  form(c, tube([[x, y + 7, 1.6], [x + side * 0.4, y + 3, 1.2], [x + side * 1.6, y, 1.5]]), as(bark, upright))
  const blade = slab([[0, 0], [2.5, -2.4], [6, -2.9], [9.5, -1.4], [11, 0.4], [8, 2.3], [4, 2.6], [1.5, 1.5]], 2, (u, v) => -Math.max(0, 0.7 - Math.abs(v)) * 0.8)
  form(c, turnedSolid(blade, x + side, y + 4, side > 0 ? -0.35 : Math.PI + 0.35), as(leaf, (u, v) => (Math.abs(v) < 0.3 ? 0.4 : Math.sin((u - Math.abs(v)) * 3) * 0.16)))
}

/** Pasma włosów o różnej długości, jak mech na brodzie Jesiona. */
function hair(c: Ctx, ramp: Ramp, top: number, wide: number, long: number, curve = 0.62): void {
  const end = (x: number) => long * Math.max(0, 1 - (x / wide) ** 2) ** curve - Math.abs(Math.sin(x * 1.3 + 0.5)) * 1.8
  form(c, {
    area: [M - wide, top - 1, M + wide, top + long],
    z(x, y) {
      const [u, v] = [x - M, y - top]
      if (v < -1 + (u / wide) ** 2 * -1 || v > end(u)) return null
      return Math.sqrt(Math.max(0, 1 - (u / wide) ** 2)) * wide * 0.45 + Math.sin(u * 1.9 + Math.sin(v * 0.34 + u * 0.2) * 0.9) * 0.75
    }
  }, as(ramp, (x, y) => (speck(x, Math.floor(y / 2), 5) - 0.5) * 0.24))
}

function whiskers(c: Ctx, ramp: Ramp, y: number, wide: number, tall: number): void {
  const half = (side: 1 | -1) => slab([[M, y - tall * 0.3], [M + side * wide * 0.35, y - tall * 0.6], [M + side * wide * 0.8, y + tall * 0.1], [M + side * wide, y + tall * 0.95], [M + side * wide * 0.5, y + tall * 0.8], [M, y + tall * 0.45]].map(([a, b]) => [a, b] as Point), 1.4, (x, v) => Math.sin((v - y) * 2.6 + Math.abs(x - M) * 0.7) * 0.35)
  for (const side of [1, -1] as const) form(c, half(side), as(ramp))
}

const nose = (c: Ctx, y: number, r: number, ramp: Ramp) => form(c, egg(M, y, r, r * 0.85, 1.1), as(ramp), ramp[1], 0)

/** Wigilijna czapka zamiast własnej. y: dół futerka, w: połowa szerokości głowy. */
function santa(c: Ctx, y: number, w: number): void {
  form(c, slab([[M - w, y - 2], [M - w * 0.85, y - 9], [M - w * 0.2, y - 15], [M + w * 0.7, y - 15.5], [M + w + 3, y - 10], [M + w + 5, y - 5], [M + w + 1, y - 5], [M + w * 0.8, y - 8.5], [M + w, y - 2]], 4, (x, v) => Math.sin(x * 0.7 + v * 0.9) * 0.5), CRIMSON)
  form(c, block(M - w - 1.5, y - 4, w * 2 + 3, 5, 2.2, (x, v) => Math.sin(x * 2.3 + v) * 0.4), FUR)
  form(c, egg(M + w + 4, y - 4.5, 3, 3), FUR)
}

const HEROES: Record<AgentId, Hero> = {
  // Marian, kowal: niebieska opaska, ruda broda z warkoczami, lniana koszula i osmalony fartuch
  klapsa: {
    shape: pear(1.12, 33),
    blush: ember,
    cloth(x, y) {
      const a = Math.abs(x)
      if (y > 37.3 && y < 41.8) return { stuff: as(navy, (u, v) => (Math.abs(((u + 60) % 4.5) - 2.2) + Math.abs(v - 39.5) < 0.9 ? 0.8 : weave(u, v))), up: 1 + Math.sin(x * 0.9 + y) * 0.2 }
      if (y < 51) return null
      if (y > 60 && y < 62.6) return { stuff: as(['#3a2117', '#3a2117', '#5a3422', '#7d4c2e', '#a56c40'], hide), up: 2 }
      if (y > 53 && a < (y < 59 ? 8.5 + (y - 53) * 0.75 : 13.5)) return { stuff: as(bark, (u, v) => hide(u, v) - (Math.hypot(u + 7, v - 66) < 2.6 || Math.hypot(u - 2, v - 56) < 1.6 ? 0.4 : 0)), up: 1.3 }
      if (y < 60 && Math.abs(a - 9 - (53 - y) * 0.4) < 1.2) return { stuff: LEATHER, up: 1.3 }
      return { stuff: LINEN, up: 0.6 + Math.sin(x * 0.8 + y * 0.35) * 0.4 }
    },
    sleeve: LINEN, cuff: LINEN, rolled: 0.5, boot: bark, shoulder: 53, wide: 20.8, crest: 9,
    wear(c) {
      for (const side of [-1, 1]) stitches(c, '#e6c48a', M + side * 12.4, 62.8, M + side * 11.4, 68.5)
      stitches(c, '#e6c48a', M - 8, 54, M + 8, 54)
      form(c, block(M - 3.4, 59.2, 6.8, 4.4, 1), GOLD)
      box(c, INK, M - 1.8, 60.6, 3.6, 1.6)
      box(c, '#ffe391', M - 0.4, 60.2, 0.8, 2)
      // Kieszeń z kluczem i obcęgami
      form(c, tube([[M + 6, 66, 0.8], [M + 5.8, 61, 0.8]]), STEEL)
      form(c, egg(M + 5.8, 60.4, 1.6), STEEL)
      form(c, tube([[M + 9, 66, 0.7], [M + 9.4, 61.6, 0.7]]), as(bark, upright))
      form(c, block(M + 4, 63.6, 7, 4.6, 1), LEATHER)
      stitches(c, '#cc9558', M + 4.6, 64.4, M + 10.6, 64.4)
    },
    head(c, festive) {
      if (festive) return santa(c, 41, 11.5)
      for (const [dx, dy, a] of [[11.5, 39.5, -0.5], [11.5, 41, 0.55]]) form(c, turnedSolid(slab([[0, -1.2], [5, -2.4], [8, -1.6], [6.4, 0.2], [7.6, 2], [3, 1.6], [0, 1.2]], 1.4), M + dx, dy, a), NAVY)
      form(c, egg(M + 11.6, 40, 1.9), NAVY)
      stem(c, M - 0.5, 27)
    },
    beard(c) {
      hair(c, honey, 51.2, 11.2, 13)
      // Dwa warkocze ze stalowymi obrączkami
      for (const side of [-1, 1]) {
        for (let k = 0; k < 4; k++) form(c, egg(M + side * 4.6 + (k % 2 ? 0.4 : -0.4), 62 + k * 1.9, 2 - k * 0.2, 1.5), as(honey, (x, y) => Math.sin((x + y) * 3) * 0.2), '#7d4c2e')
        form(c, block(M + side * 4.6 - 1.9, 65.2, 3.8, 1.8, 0.8), STEEL)
      }
      whiskers(c, honey, 50.6, 9.4, 3.4)
      nose(c, 48.6, 2.7, RAMPS.coral)
    },
    face: { y: 45.4, gap: 5.4, iris: '#3a7fb8', mouth: 54, still: true, brow: { color: '#c9761d', y: 41.8, tilt: 0.22, thick: 1.5 } },
    tools: { paint: (c, _left, right) => sledge(c, ...right) }
  },
  // Gruszlock, tropiciel: granatowa peleryna z kapturem, lniana tunika, torba, lupa i latarnia
  lukasowka: {
    shape: pear(0.96),
    blush: RAMPS.coral,
    cloth(x, y) {
      if (y < 50) return null
      const open = 1.5 + (y - 50) * 0.5
      if (Math.abs(x) > open) return { stuff: NAVY, up: 1.7 + Math.sin(x * 0.85 + y * 0.12) * 0.7 }
      if (y > 59.6 && y < 62.4) return { stuff: LEATHER, up: 1.4 }
      if (Math.abs(x - (y - 57) * 0.7) < 1.1) return { stuff: LEATHER, up: 1 }
      return { stuff: as(leaf, weave), up: 0.4 + Math.sin(x * 1.1 + y * 0.3) * 0.35 }
    },
    sleeve: NAVY, cuff: LEATHER, rolled: 0.8, boot: bark, shoulder: 54, wide: 17.8, crest: 14,
    cape(c) {
      form(c, slab([[M - 11, 48], [M + 11, 48], [M + 17, 57], [M + 21.5, 68], [M + 18.5, 67.4], [M + 17, 71], [M + 13.5, 68.8], [M + 10, 72], [M - 10, 72], [M - 13.5, 68.8], [M - 17, 71], [M - 18.5, 67.4], [M - 21.5, 68], [M - 17, 57]], 3, (x) => Math.sin(x * 0.95) * 0.9), as(navy, (x, y) => weave(x, y) - 0.25))
    },
    wear(c) {
      // Złoty brzeg peleryny
      for (const side of [-1, 1]) for (let y = 53; y < 68; y += 0.5) box(c, y % 2 ? '#ffcb47' : '#c9761d', M + side * (1.5 + (y - 50) * 0.5) - 0.5, y, 0.5, 0.5)
      form(c, block(M - 2.6, 59, 5.2, 4, 1), GOLD)
      box(c, INK, M - 1.2, 60.2, 2.4, 1.6)
      // Torba na poszlaki
      form(c, block(M + 6.5, 60, 7.5, 7, 1.6), LEATHER)
      form(c, slab([[M + 6, 59.4], [M + 14.5, 59.4], [M + 14, 63], [M + 10.2, 64.6], [M + 6.5, 63]], 1.2), as(['#5a3422', '#7d4c2e', '#a56c40', '#cc9558', '#e6c48a'], hide))
      form(c, egg(M + 10.2, 63.4, 1), GOLD)
    },
    head(c, festive) {
      const cloth = festive ? CRIMSON : NAVY
      const trim = festive ? FUR : LEATHER
      stem(c, M + 1.5, 22)
      // Kaptur układa się w fałdy od czoła do karku
      form(c, slab([[M - 11, 54], [M - 13, 48], [M - 13, 41], [M - 11, 34.5], [M - 6.5, 29.5], [M, 27.2], [M + 6, 26.8], [M + 12, 29], [M + 16, 33.5], [M + 14.4, 36.4], [M + 11.8, 35.2], [M + 13.2, 41], [M + 13, 48], [M + 11, 54], [M, 56]], 6, (x, y) => Math.sin(Math.hypot(x - M, y - 46) * 1.15 + (x - M) * 0.12) * 0.55), cloth)
      form(c, egg(M, 44.5, 10.6, 10.2, 0.35, (x, y) => Math.sin(Math.atan2(y - 44.5, x - M) * 16) * 0.15), trim)
      if (!festive) for (let i = 0; i < 26; i++) box(c, '#e6c48a', snap(M + Math.cos(i * 0.2417) * 9.9 - 0.25), snap(44.5 + Math.sin(i * 0.2417) * 9.5 - 0.25), 0.5, 0.5)
      form(c, egg(M, 44.8, 9, 8.8, 0.1), as([INK, INK, festive ? '#5a3422' : '#113240', festive ? '#5a3422' : '#113240', '#17495a']), INK, 0)
      form(c, egg(M, 45.8, 8.6, 8, 0.45), as(skinRamp('lukasowka'), peel), INK, 0)
      // Listek na spince
      form(c, egg(M, 55.2, 2.9), GOLD)
      form(c, turnedSolid(slab([[-1.8, 0], [0, -1.1], [1.9, 0], [0, 1.1]], 0.8), M, 55.2, -0.5), as(leaf), '#1f4a33', 0)
    },
    face: { y: 44.6, gap: 4.1, iris: '#4a9640', mouth: 50, wide: 1.5, brow: { color: '#5a3422', y: 40.8, tilt: 0.18, thick: 1 } },
    tools: {
      paint(c, [lx, ly], [x, y]) {
        form(c, tube([[lx, ly + 3, 1.2], [lx, ly - 5, 1.1]]), as(bark, upright))
        form(c, egg(lx, ly - 10, 6.2, 6.2, 0.7), GOLD)
        form(c, egg(lx, ly - 10, 4.6, 4.6, 0.25), as(glass), '#7d4c2e', 0)
        line(c, '#fffaea', lx - 3, ly - 10, lx - 1, ly - 13, 1)
        box(c, '#fffaea', lx + 1.5, ly - 8, 1, 0.5)
        lantern(c, x, y)
      }
    }
  },
  // Gruszkasso, bard: kapelusz z piórem, kryza, kubrak z rozcięciami i lutnia
  faworytka: {
    shape: pear(1),
    blush: RAMPS.coral,
    cloth(x, y) {
      if (y < 53) return null
      if (y > 61.6 && y < 63.8) return { stuff: as(gold, hide), up: 1.6 }
      if (Math.abs(x) < 1.6) return { stuff: GOLD, up: 1.2 }
      // Kremowa podszewka prześwituje przez rozcięcia
      const lane = Math.abs(((Math.abs(x) * (1 + (y - 53) * -0.006) + 0.6) % 5.6) - 2.8)
      const slash = y > 63.8 ? lane < 1.1 : lane < 1.1 * Math.sin(Math.max(0, Math.min(1, (y - 55) / 6)) * Math.PI)
      if (slash) return { stuff: as(parchment, weave), up: 0.2 }
      return { stuff: CRIMSON, up: 1 + Math.cos(lane) * 0.5 }
    },
    sleeve: CRIMSON, cuff: as(parchment, weave), rolled: 0.8, boot: crimson, shoulder: 55, wide: 18.6, crest: 15,
    wear(c) {
      for (const y of [56.4, 59.2, 66.4]) form(c, egg(M, y, 1), as(ember), '#7d4c2e', 0)
      // Kryza w gęste zakładki
      form(c, egg(M, 54.6, 14, 3.2, 0.9, (x) => Math.sin((x - M) * 2.4) * 0.4), as(parchment))
      form(c, egg(M, 53.4, 11, 2, 0.9, (x) => Math.sin((x - M) * 2.4 + 1.5) * 0.35), as(parchment), '#a56c40')
      gem(c, M, 57, glass, 1.4)
    },
    head(c, festive) {
      if (festive) return santa(c, 40, 10.5)
      stem(c, M - 4, 20.5, -1)
      form(c, slab([[M - 10, 37], [M - 11, 30], [M - 7, 25.6], [M - 1, 27], [M + 5, 25.4], [M + 10.5, 29], [M + 10, 37]], 4.5, (x, y) => Math.sin(x * 0.75 - y * 0.35) * 0.6), CRIMSON)
      form(c, block(M - 10.4, 33.4, 20.8, 3, 1), as(gold, (x) => Math.sin(x * 3) * 0.18))
      form(c, slab([[M - 18, 36.6], [M - 12, 35.4], [M, 36.4], [M + 11, 35], [M + 19, 31.6], [M + 18, 36.4], [M + 11, 40], [M, 41], [M - 11, 40.4], [M - 16.5, 39]], 2.6, (x) => Math.sin(x * 0.5) * 0.4), CRIMSON)
      stitches(c, '#ffcb47', M - 14, 38.4, M + 1, 39.6)
      stitches(c, '#ffcb47', M + 1, 39.6, M + 15, 36.4)
      plume(c, M + 8, 34.5, 0.55, 19, 3.8, teal)
      gem(c, M + 8, 34.6, glass, 1.6)
    },
    beard(c) {
      nose(c, 47.4, 1.7, honey)
      for (const side of [-1, 1]) {
        for (let i = 0; i <= 5; i += 0.25) box(c, INK, snap(M + side * i - 0.25), snap(49 + Math.sin((i / 5) * Math.PI) * 0.9 - (i / 5) ** 3 * 2), 0.5, i < 3 ? 1 : 0.5)
        disc(c, INK, M + side * 4.4, 46.8, 0.6)
      }
      // Farba na policzku
      disc(c, '#56c2bd', M + 8.6, 48.4, 1.2, 0.8)
      box(c, '#9be3d8', M + 8, 48, 1, 0.5)
    },
    face: { y: 44.4, gap: 4.8, iris: '#1f6a78', mouth: 50.2, brow: { color: '#7d4c2e', y: 40.9, tilt: -0.2, thick: 0.5 } },
    tools: { left: [M - 7.5, 64], right: [M + 20, 50], paint: (c) => lute(c) }
  },
  // Gruszkiewicz, mag pióra: pomięty kapelusz, morska szata ze złotem, długa broda, księga i kostur
  konferencja: {
    shape: pear(0.98),
    blush: RAMPS.coral,
    cloth(x, y) {
      if (y < 49) return null
      const a = Math.abs(x)
      if (y > 65.6 && y < 67.8) return { stuff: as(gold, (u) => Math.sin(u * 2.6) * 0.3), up: 1.6 }
      if (a < 5 && a > 3.6) return { stuff: GOLD, up: 1.6 }
      if (a <= 3.6) return { stuff: as(linen, weave), up: 0.5 }
      if (y < 56 + a * 0.12) return { stuff: as(teal, (u, v) => weave(u, v) + 0.2), up: 2.2 + Math.sin(x * 0.7) * 0.3 }
      return { stuff: TEAL, up: 1 + Math.sin(x * 0.95 + y * 0.1) * 0.6 }
    },
    sleeve: TEAL, cuff: GOLD, rolled: 0.82, boot: teal, shoulder: 54, wide: 18.2, crest: 23,
    wear(c) {
      for (const [x, y, size] of [[-11, 59, 1.5], [11.5, 62, 1.5], [-8, 63.6, 1], [8.4, 58.6, 1], [14, 57.8, 1]]) spark(c, M + x, y, size)
      disc(c, '#ffe391', M - 14, 63, 1.4)
      disc(c, '#1f6a78', M - 13.3, 62.5, 1.2)
    },
    head(c, festive) {
      for (const side of [-1, 1]) form(c, slab([[M + side * 8.5, 38], [M + side * 12, 40], [M + side * 12.6, 46], [M + side * 11, 52], [M + side * 8.6, 50]], 1.6, (x, y) => Math.sin(x * 2.4 + Math.sin(y * 0.6)) * 0.4), as(snow))
      if (festive) return santa(c, 40, 11)
      stem(c, M + 13, 12.5)
      form(c, slab([[M - 11.5, 37], [M - 10, 30], [M - 6.4, 24], [M - 4, 18.5], [M + 1.5, 14.5], [M + 9, 13.4], [M + 16, 16.4], [M + 18.5, 22], [M + 14.5, 20.6], [M + 10.6, 21.6], [M + 11, 26], [M + 12, 37]], 5.5, (x, y) => Math.sin(y * 0.95 + (x - M) * 0.28) * 0.75), TEAL)
      // Łatka
      form(c, turnedSolid(block(-2.4, -2, 4.8, 4, 0.8), M + 6, 27.6, 0.25), LINEN)
      form(c, block(M - 11.6, 32, 23.4, 4, 1.2), as(gold, (x) => Math.sin(x * 2.4) * 0.16))
      form(c, slab([[M - 19.5, 38], [M - 12, 35.4], [M, 36], [M + 12, 35.4], [M + 19.5, 37], [M + 16, 40], [M + 8, 41.4], [M - 8, 41.4], [M - 16, 40.6]], 2.4, (x) => Math.sin(x * 0.6) * 0.4), TEAL)
      stitches(c, '#ffcb47', M - 15, 39.4, M + 15, 39)
      gem(c, M - 0.5, 34, RAMPS.coral, 1.7)
      for (const [x, y, size] of [[-4.5, 27, 1.5], [1, 20.4, 1.5], [8, 17.6, 1]]) spark(c, M + x, y, size, '#ffcb47')
    },
    beard(c) {
      hair(c, snow, 51, 9.6, 18, 0.8)
      whiskers(c, snow, 50.4, 8, 3.2)
      nose(c, 48.4, 2.2, RAMPS.peach)
      for (const side of [-1, 1]) {
        for (let i = 0; i < 90; i++) {
          const a = (i / 90) * Math.PI * 2
          box(c, a > 2.4 && a < 5.2 ? '#ffe391' : '#c9761d', snap(M + side * 4.7 + Math.cos(a) * 3.8 - 0.25), snap(44.8 + Math.sin(a) * 3.8 - 0.25), 0.5, 0.5)
        }
      }
      box(c, '#c9761d', M - 1, 44.4, 2, 0.5)
    },
    face: { y: 44.8, gap: 4.7, iris: '#3a7fb8', mouth: 53.2, wide: 1.5, still: true, brow: { color: '#fffaea', y: 40.9, tilt: 0.1, thick: 1 } },
    tools: {
      paint(c, [lx, ly], [x, y]) {
        tome(c, lx - 2, ly + 1)
        staff(c, x, y)
      }
    }
  },
  // Egon, mały strateg: korona z aksamitem, gronostaj, granatowy kubrak, chorągiew i mapa
  pestka: {
    shape: pear(0.9, 38),
    blush: RAMPS.coral,
    cloth(x, y) {
      if (y < 57) return null
      if (Math.abs(x) < 1) return { stuff: GOLD, up: 1.4 }
      if (y > 65.4 && y < 67.2) return { stuff: GOLD, up: 1.4 }
      return { stuff: NAVY, up: 0.8 + Math.sin(x * 0.9) * 0.4 }
    },
    sleeve: CRIMSON, cuff: FUR, rolled: 0.8, boot: bark, shoulder: 58.5, wide: 16.8, crest: 6,
    cape(c) {
      form(c, slab([[M - 11, 54], [M + 11, 54], [M + 18, 61], [M + 22, 71], [M - 22, 71], [M - 18, 61]], 3, (x) => Math.sin(x * 0.85) * 1), CRIMSON)
      form(c, block(M - 22.5, 69, 45, 4, 1.8, (x, y) => Math.sin(x * 1.9 + y) * 0.35), FUR)
      for (let x = -20; x < 21; x += 5) box(c, INK, M + x, 70, 0.5, 1.5)
    },
    wear(c) {
      for (const y of [64, 68]) form(c, egg(M, y, 0.9), GOLD, '#7d4c2e', 0)
      form(c, slab([[M - 13.5, 57.6], [M - 8, 56.8], [M, 58.4], [M + 8, 56.8], [M + 13.5, 57.6], [M + 16, 61], [M + 9, 63.2], [M, 64.2], [M - 9, 63.2], [M - 16, 61]], 2.4, (x, y) => Math.sin(x * 1.7 + y * 0.9) * 0.15), FUR)
      for (const [x, y] of [[-12, 59.6], [-7.6, 61], [-3.6, 60], [4, 60], [8, 61], [12.4, 59.6]]) box(c, INK, M + x, y, 0.5, 1.5)
      gem(c, M, 62.4, RAMPS.coral, 1.7)
    },
    head(c, festive) {
      if (festive) return santa(c, 45, 10)
      // Aksamitne wnętrze korony
      form(c, egg(M, 40.5, 8.6, 7, 0.9, (x) => Math.sin((x - M) * 1.1) * 0.5), CRIMSON)
      form(c, slab([[M - 10, 46.4], [M - 11.6, 34.6], [M - 6.2, 40], [M, 32], [M + 6.2, 40], [M + 11.6, 34.6], [M + 10, 46.4]], 1.6, (x, y) => Math.sqrt(Math.max(0, 1 - ((x - M) / 12) ** 2)) * 4 + (y > 45.6 ? 0.5 : 0)), as(gold, (x, y) => (speck(x, y, 2) - 0.5) * 0.2))
      form(c, block(M - 10.6, 43.4, 21.2, 3.6, 1.2), as(gold, (x) => Math.sin(x * 2.1) * 0.2))
      for (const [x, y] of [[-11.6, 33.8], [0, 31], [11.6, 33.8]]) form(c, egg(M + x, y, 1.7), as(glass))
      gem(c, M, 41, RAMPS.coral, 1.7)
      for (const x of [-7, 7]) form(c, egg(M + x, 45.2, 1.2), as(leaf), '#7d4c2e', 0)
      for (const x of [-3.6, 3.4]) box(c, '#fffaea', M + x, 44.8, 1, 1)
      form(c, turnedSolid(slab([[0, 0], [2.5, -2.2], [6, -2.4], [9, 0], [6, 2.2], [2.5, 2]], 1.6), M + 8, 47.4, 0.45), as(leaf, (u, v) => (Math.abs(v) < 0.3 ? 0.4 : 0)))
    },
    beard: (c) => nose(c, 52.8, 1.5, RAMPS.fresh),
    face: { y: 50.6, gap: 4.7, iris: '#c9761d', mouth: 54.8, brow: { color: '#2f6b38', y: 47.4, tilt: 0.25, thick: 1 } },
    tools: {
      paint(c, [lx, ly], [x, y]) {
        banner(c, lx, ly)
        chart(c, x + 6, y - 2)
      }
    }
  }
}

/** Pióro ze stosiną i postrzępionym brzegiem. */
function plume(c: Ctx, x: number, y: number, angle: number, long: number, wide: number, ramp: Ramp): void {
  const vane: Solid = {
    area: [-wide, -long, wide, 1],
    z(u, v) {
      const p = -v / long
      if (p < -0.04 || p > 1) return null
      const torn = Math.abs(Math.sin(v * 0.95 + (u > 0 ? 1 : 0))) > 0.97 ? 0.55 : 1
      const w = Math.max(0.5, Math.sin((p * 0.9 + 0.06) * Math.PI) * wide * torn)
      return Math.abs(u) < w ? 1.4 * Math.sqrt(1 - (u / w) ** 2) : null
    }
  }
  form(c, turnedSolid(vane, x, y, angle), (u, v) => ({ ramp: v < -long * 0.72 ? snow : ramp, grain: barbs }))
}

function sledge(c: Ctx, x: number, y: number): void {
  const at = (solid: Solid) => turnedSolid(solid, x, y, 0.16)
  form(c, at(tube([[0, 9, 1.7], [0, -20, 1.5]])), as(bark, upright))
  for (const v of [-6, -3.6, -1.2]) form(c, at(block(-2, v, 4, 1.8, 0.8)), LEATHER, INK, 0)
  form(c, at(egg(0, 9.4, 2.1)), GOLD)
  form(c, at(slab([[-8.6, -27], [-6.6, -28.4], [6.6, -28.4], [8.6, -27], [8.6, -20.6], [6.6, -19.2], [-6.6, -19.2], [-8.6, -20.6]], 2)), STEEL)
  for (const u of [-8.8, 6.2]) form(c, at(block(u, -28, 2.6, 9.2, 1)), GOLD)
  form(c, at(block(-2.4, -29.2, 4.8, 10.8, 1)), as(gold, forged))
  form(c, at(slab([[0, -27], [1.4, -24], [0, -21], [-1.4, -24]], 1)), as(ember), '#7d4c2e', 0)
}

function lantern(c: Ctx, x: number, y: number): void {
  const l = blank(c)
  for (let i = 0; i < 40; i++) {
    const a = Math.PI + (i / 39) * Math.PI
    box(l, '#a89a88', x + Math.cos(a) * 3 - 0.5, y + 4.6 + Math.sin(a) * 3.4, 1, 1)
  }
  put(c, l, INK, 0)
  form(c, block(x - 4, y + 7.4, 8, 9.6, 1.4), as(ember, (u, v) => 0.75 - Math.hypot((u - x) * 1.1, (v - y - 13) * 0.8) * 0.28))
  disc(c, '#fffaea', x, y + 13, 0.9, 1.9)
  form(c, slab([[x - 1.8, y + 4], [x + 1.8, y + 4], [x + 5.4, y + 8.2], [x - 5.4, y + 8.2]], 1.6), as(bark, forged))
  form(c, block(x - 5, y + 16, 10, 2.6, 1), as(bark, forged))
  for (const dx of [-4.4, -0.4, 3.6]) box(c, dx === -0.4 ? '#7d4c2e' : INK, x + dx, y + 8.4, 0.8, 7.6)
}

function lute(c: Ctx): void {
  const at = (solid: Solid) => turnedSolid(solid, M - 1, 62.6, 1.05)
  form(c, at(tube([[0, -5, 1.9], [0, -27, 1.5]])), as(bark, upright))
  form(c, turnedSolid(block(-2.6, -33, 5.2, 7, 1.2), M - 1, 62.6, 1.2), as(['#3a2117', '#3a2117', '#5a3422', '#7d4c2e', '#a56c40'], upright))
  for (const [u, v] of [[-3, -31], [3, -31], [-3, -28.4], [3, -28.4]]) form(c, turnedSolid(egg(u, v, 0.9), M - 1, 62.6, 1.2), GOLD, '#7d4c2e', 0)
  form(c, at(slab([[-3, -9], [3, -9], [6.6, -4], [7.4, 1], [5.4, 5.6], [0, 7.6], [-5.4, 5.6], [-7.4, 1], [-6.6, -4]], 3)), as(honey, upright))
  form(c, at(egg(0, -1.6, 2.9, 2.9, 0.3)), GOLD, '#7d4c2e', 0)
  form(c, at(egg(0, -1.6, 2, 2, 0)), as([INK, INK, INK, INK, INK]), INK, 0)
  form(c, at(block(-3, 3.6, 6, 1.4, 0.6)), as(bark), INK, 0)
  const [cos, sin] = [Math.cos(1.05), Math.sin(1.05)]
  const point = (u: number, v: number): Point => [M - 1 + u * cos - v * sin, 62.6 + u * sin + v * cos]
  for (const u of [-1, 0, 1]) line(c, '#fffaea', ...point(u, 4), ...point(u * 0.7, -27), 0.5)
  for (const v of [-24, -20.5, -17, -13.5]) line(c, '#ffcb47', ...point(-1.4, v), ...point(1.4, v), 0.5)
}

function staff(c: Ctx, x: number, y: number): void {
  // Sękaty kij, który u góry owija się wokół kryształu
  form(c, tube([[x + 0.4, y + 17, 1.3], [x - 0.6, y + 8, 1.6], [x + 0.6, y - 1, 1.5], [x - 0.4, y - 10, 1.8], [x, y - 16, 2]], (p) => Math.sin(p * 24) * 0.25), as(bark, upright))
  for (const v of [-5, 6]) form(c, block(x - 2.4, y + v, 4.8, 2, 0.9), GOLD)
  plume(c, x, y - 15, 0.2, 24, 5, snow)
  form(c, slab([[x, y - 21], [x + 2.6, y - 17.4], [x, y - 12.6], [x - 2.6, y - 17.4]], 2, undefined, 1.3), as(glass))
  for (const side of [-1, 1]) form(c, tube([[x, y - 12, 1.1], [x + side * 3.4, y - 14.6, 0.9], [x + side * 3, y - 18, 0.7]]), as(bark, upright))
  for (const [dx, dy, size] of [[9.5, -30, 1.5], [9, -18, 1], [-4, -34, 1]]) spark(c, x + dx, y + dy, size, '#ffcb47')
}

function tome(c: Ctx, x: number, y: number): void {
  form(c, block(x - 5, y - 7, 12, 15.4, 0.8), as(parchment, (_x, v) => (Math.round(v * 2) % 2 ? 0.1 : -0.35)))
  form(c, block(x - 7, y - 9, 13, 15.6, 1.4), as(crimson, hide))
  form(c, block(x - 7, y - 9, 2.6, 15.6, 1.2), as(['#3a2117', '#5a3422', '#8f3029', '#c94c3a', '#ef6a50'], hide))
  for (const [dx, dy] of [[-4, -8.8], [3, -8.8], [3, 3.6], [-4, 3.6]]) form(c, block(x + dx, y + dy, 2.8, 2.8, 0.9), GOLD, '#7d4c2e', 0)
  gem(c, x + 0.8, y - 1.4, glass, 1.9)
}

function chart(c: Ctx, x: number, y: number): void {
  form(c, slab([[x - 9, y - 7.6], [x - 3, y - 7], [x + 3, y - 8], [x + 9, y - 7.6], [x + 9, y + 7], [x + 3, y + 8], [x - 3, y + 7], [x - 9, y + 7.8]], 0.8, (u) => Math.sin((u - x) * 0.7) * 0.7), as(parchment, (u, v) => (speck(u, v, 4) - 0.5) * 0.25))
  for (const [dx, tall] of [[-9.4, 9], [9.4, 8.6]]) form(c, tube([[x + dx, y - tall, 1.7], [x + dx, y + tall, 1.7]]), as(linen, upright))
  form(c, egg(x - 3.4, y - 3, 2.8, 1.9, 0.6), as(leaf), '#2f6b38', 0)
  form(c, slab([[x + 1, y - 1.6], [x + 3.2, y - 6], [x + 5.6, y - 1.6]], 1.6), STEEL, '#75675a', 0)
  form(c, egg(x + 3.2, y + 4.8, 2.8, 1.3, 0.4), as(glass), '#57aee0', 0)
  for (const [dx, dy] of [[-6, 5], [-4.6, 3.4], [-3, 2], [-1, 1.4]]) box(c, '#8f3029', x + dx, y + dy, 1, 0.5)
  line(c, '#c94c3a', x + 0.4, y + 0.2, x + 2, y + 1.8, 0.5)
  line(c, '#c94c3a', x + 2, y + 0.2, x + 0.4, y + 1.8, 0.5)
}

function banner(c: Ctx, x: number, y: number): void {
  form(c, tube([[x, y + 13, 1.2], [x, y - 24, 1.1]]), as(bark, upright))
  form(c, slab([[x, y - 29], [x + 1.8, y - 25.4], [x, y - 23], [x - 1.8, y - 25.4]], 1.2), GOLD)
  form(c, slab([[x - 1, y - 22.6], [x - 8, y - 21.6], [x - 16, y - 23], [x - 12.4, y - 17.4], [x - 16, y - 11.6], [x - 8, y - 10.4], [x - 1, y - 11.6]], 1.2, (u) => Math.sin((u - x) * 0.75) * 0.9), CRIMSON)
  stitches(c, '#ffcb47', x - 13.6, y - 21.6, x - 1.6, y - 21.4)
  stitches(c, '#ffcb47', x - 13.6, y - 12.4, x - 1.6, y - 12.8)
  // Złota gruszka na chorągwi
  form(c, egg(x - 6.6, y - 15.4, 2.4, 2.1), GOLD, '#8f3029', 0)
  form(c, egg(x - 6.6, y - 18, 1.4, 1.7), GOLD, null, 0)
}

const ramps = remember<AgentId, Ramp>()
function skinRamp(id: AgentId): Ramp {
  let found = ramps.get(id)
  if (!found) {
    const { skin, dye } = skinOf(id)
    const made = skin === SKIN[id] ? SKINS[id] : [mix(skin, '#3a2117', 0.5), mix(skin, '#5a3422', 0.28), skin, mix(skin, '#fff6e0', 0.25), mix(skin, '#fff6e0', 0.5)]
    found = made.map(dye) as unknown as Ramp
    ramps.set(id, found)
  }
  return found
}

const sprites = remember<string, HTMLCanvasElement>()
function sprite(key: string, paint: (c: Ctx) => void): HTMLCanvasElement {
  let image = sprites.get(key)
  if (!image) {
    const c = sculpture(SIZE, SIZE)
    c.translate(-LEFT + DX, -TOP + DY)
    paint(c)
    sprites.set(key, (image = finished(c)))
  }
  return image
}

const capeArt = (id: AgentId) => sprite(`${id}|plecy`, (c) => HEROES[id].cape?.(c))

/** Tułów z ubraniem, bez peleryny, butów, rąk i ruchomej twarzy. */
function bodyArt(id: AgentId, festive: boolean): HTMLCanvasElement {
  return sprite(`${id}|cialo|${festive}`, (c) => {
    const { shape, cloth, wear, head, beard, blush, face } = HEROES[id]
    const half = (y: number) => {
      const next = shape.findIndex(([at]) => at >= y)
      if (next <= 0) return next ? 0 : shape[0][1]
      const [[y0, a], [y1, b]] = [shape[next - 1], shape[next]]
      return a + ((b - a) * (y - y0)) / (y1 - y0)
    }
    const widest = Math.max(...shape.map(([, w]) => w))
    const skin = as(skinRamp(id), peel)
    const rosy = as(blush, peel)
    const bare = festive && id !== 'lukasowka' ? (x: number, y: number) => (y < face.y ? null : cloth(x, y)) : cloth
    form(c, {
      area: [M - widest, shape[0][0], M + widest, 69.5],
      z(x, y) {
        const w = half(y)
        const u = (x - M) / w
        return Math.abs(u) < 1 && y > shape[0][0] ? Math.sqrt(1 - u * u) * w * 0.8 + (bare(x - M, y)?.up ?? 0) : null
      }
    }, (x, y) => {
      const wool = bare(x - M, y)
      if (wool) return { ramp: wool.stuff.ramp, grain: () => wool.stuff.grain?.(x - M, y) ?? 0 }
      // Rumieniec rozprasza się w kropki, jak na prawdziwej gruszce
      const far = Math.min(...[-1, 1].map((side) => Math.hypot((x - M - side * (face.gap + 4.2)) / 3.4, (y - face.y - 4.4) / 2.2)))
      return far < 0.6 || (far < 1.2 && speck(x, y, 21) > far * 0.8) ? rosy : skin
    }, INK, 0)
    wear(c)
    head(c, festive)
    beard?.(c)
  })
}

export function heroBoot(id: AgentId): HTMLCanvasElement {
  const key = `${id}|but`
  let image = sprites.get(key)
  if (!image) {
    const c = sculpture(12, 12)
    const { boot } = HEROES[id]
    carve(c, slab([[2.4, 2.6], [7.6, 2.2], [10, 4], [10.8, 6.4], [10.4, 8.6], [1.6, 8.6], [1.2, 5.6]], 2.6), as(boot, hide))
    carve(c, block(1.2, 7.8, 9.6, 1.5, 0.6), as(['#3a2117', '#3a2117', '#5a3422', '#7d4c2e', '#a56c40']))
    carve(c, block(2, 2.4, 6.4, 1.8, 0.8), as(boot === bark ? linen : gold))
    for (const x of [6, 7.6]) box(c, '#e6c48a', x, 4.8, 1, 0.5)
    sprites.set(key, (image = outlined(c, INK, 0.5)))
  }
  return image
}

/** Cała postać w jednym obrazku: od niego zaczyna się własna paczka grafik. */
export function heroSheet(id: AgentId): HTMLCanvasElement {
  const c = layer(SIZE, SIZE, FINE)
  blit(c, capeArt(id), 0, 0)
  blit(c, bodyArt(id, false), 0, 0)
  return c.canvas
}

type Hands = NonNullable<Pose['hands']>
const HOLD: Point = [6, 48]

/** Gdzie są dłonie, w układzie rysunku. Swing: ruch przy chodzeniu. */
function reach(id: AgentId, hands: Hands, side: -1 | 1, swing: number): Point {
  const { wide, shoulder, tools } = HEROES[id]
  const at = (dx: number, y: number): Point => [M + side * dx, y]
  if (hands === 'tools') return (side < 0 ? tools.left : tools.right) ?? (side < 0 ? at(wide + 5, shoulder + 7) : at(wide + 6, shoulder + 3))
  if (hands === 'up') return at(wide + 6, shoulder - 9)
  if (hands === 'rest') return at(wide - 4, shoulder + 9)
  if (side < 0) return at(wide + 1, shoulder + 9 + swing)
  return hands === 'push' ? at(wide + HOLD[0], HOLD[1]) : at(wide + 6, 59)
}

function armArt(id: AgentId, hands: Hands, side: -1 | 1, swing: number): HTMLCanvasElement {
  const to = reach(id, hands, side, swing)
  return sprite(`${id}|reka|${side}|${hands}|${to}`, (c) => {
    const { sleeve, cuff, rolled, shoulder, wide } = HEROES[id]
    const skin = as(skinRamp(id), peel)
    const from: Point = [M + side * (wide - 3), shoulder]
    const bend = hands === 'rest' ? 1.6 : hands === 'push' ? 0.3 : 1
    const mid: Point = [(from[0] + to[0]) / 2 + side * bend * 2.5, (from[1] + to[1]) / 2 + 2]
    const at = (t: number): Point => {
      const u = 1 - t
      return [u * u * from[0] + 2 * u * t * mid[0] + t * t * to[0], u * u * from[1] + 2 * u * t * mid[1] + t * t * to[1]]
    }
    const path = (t0: number, t1: number, r0: number, r1: number) => Array.from({ length: 9 }, (_, i): [number, number, number] => [...at(t0 + ((t1 - t0) * i) / 8), r0 + ((r1 - r0) * i) / 8])
    if (rolled < 0.7) form(c, tube(path(rolled - 0.05, 0.95, 2.3, 2.1)), skin)
    form(c, tube(path(0, rolled, 3.5, 2.9), (p) => Math.sin(p * 15) * 0.4), sleeve)
    form(c, tube(path(rolled - 0.04, rolled + 0.06, 3.5, 3.5)), cuff)
    // Dłoń z kciukiem i palcami
    form(c, egg(...to, 3.1, 2.9, 0.75), skin)
    form(c, egg(to[0] - side * 1.9, to[1] - 1.5, 1.3, 1.5), skin, skinRamp(id)[0], 0)
    for (const dx of [0, 1.3]) box(c, skinRamp(id)[1], to[0] + side * dx - 0.25, to[1] + 0.6, 0.5, 1.5)
  })
}

const toolArt = (id: AgentId) => sprite(`${id}|narzedzia`, (c) => HEROES[id].tools.paint(c, reach(id, 'tools', -1, 0), reach(id, 'tools', 1, 0)))

const faces = remember<string, HTMLCanvasElement>()
/** Oczy, brwi i usta. Zapamiętane, bo zmieniają się rzadziej niż klatki. */
function faceArt(id: AgentId, eyes: string, mouth: string, look: number): HTMLCanvasElement {
  const key = [id, eyes, mouth, look].join('|')
  let image = faces.get(key)
  if (image) return image
  const { face } = HEROES[id]
  const { brow } = face
  const c = layer(40, 40, FINE)
  c.translate(20 - M, 20 - face.y)
  const calm = eyes === 'open' || eyes === 'wide'
  for (const side of [-1, 1]) {
    const x = M + side * face.gap
    if (calm) {
      // Białko, kolorowa tęczówka i powieka, tak jak u Jesiona
      const [rx, ry] = eyes === 'wide' ? [3.1, 3.6] : [2.9, 3.1]
      disc(c, INK, x, face.y, rx, ry)
      disc(c, '#fffaea', x, face.y + 0.25, rx - 0.6, ry - 0.6)
      const to = x + look * 0.6
      disc(c, face.iris, to, face.y + 0.3, 1.5, 1.9)
      disc(c, INK, to, face.y + 0.4, 0.8, 1.2)
      box(c, '#fffaea', to - 1, face.y - 1, 1, 1)
    } else for (let i = -2.5; i <= 2.5; i += 0.5) {
      const arc = 1 - (i / 2.5) ** 2
      box(c, INK, x + i, snap(eyes === 'happy' ? face.y - arc * 2 + 1 : face.y + arc * 1.3), 0.5, 1)
    }
    const lift = eyes === 'happy' || eyes === 'wide' ? -0.8 : 0
    const tilt = mouth === 'sad' ? -0.35 : calm ? brow.tilt : 0
    for (let i = -2.6; i <= 2.6; i += 0.5) {
      const y = snap(brow.y + lift - i * side * tilt)
      if (brow.thick > 0.5) box(c, INK, x + i, y - 0.5, 0.5, brow.thick + 1)
    }
    for (let i = -2.6; i <= 2.6; i += 0.5) box(c, brow.color, x + i, snap(brow.y + lift - i * side * tilt), 0.5, brow.thick)
  }
  // Usta w brodzie się nie przesuwają
  const [x, y, w] = [M + (face.still ? 0 : look * 0.5), face.mouth, face.wide ?? 2]
  if (mouth === 'open') {
    disc(c, INK, x, y + 1, w + 0.6, 1.9)
    disc(c, '#8f3029', x, y + 1.2, w, 1.3)
    disc(c, '#ef6a50', x, y + 1.9, w * 0.6, 0.7)
    box(c, '#fffaea', x - w * 0.6, y - 0.3, w * 1.2, 0.5)
  } else for (let i = -w; i <= w; i += 0.5) box(c, INK, x + i, snap(y + (1 - (i / w) ** 2) * (mouth === 'sad' ? -1 : 1) + (mouth === 'sad' ? 1 : 0)), 0.5, 0.5)
  faces.set(key, (image = c.canvas))
  return image
}

/** Obrazek z paczki narysowany na wymiar bohatera. Starsze paczki mają mniejsze ciało i własne proporcje. */
const drawn = (id: AgentId, name: Parameters<typeof pearFile>[1]) => worn()?.images[pearFile(id, name)]
export const heroic = (id: AgentId): boolean => {
  const body = drawn(id, 'cialo.png')
  return !body || sizeOf(body)?.w === SIZE
}

export interface Frame {
  /** O ile głowa jest wyżej niż u bożka. */
  crest: number
  /** Wysokość ust nad ziemią i połowa szerokości brzucha. */
  mouth: number
  wide: number
  /** Dłoń przy pracy i koniec uchwytu taczki, od lewego górnego rogu miejsca gruszki. */
  hand: Point
  cart: number
}
export const heroFrame = (id: AgentId): Frame => {
  const { crest, face, wide } = HEROES[id]
  return { crest, mouth: 73 - face.mouth, wide, hand: [22 + wide + 6, 24], cart: 22 + wide + 5 }
}

export function drawHero(ctx: Ctx, id: AgentId, pose: Pose): void {
  const { bob = 0, left = 0, right = 0, dangle = false, eyes = 'open', mouth = 'smile', look = 0, hands = 'rest', festive = false } = pose
  const { wide, cape, face } = HEROES[id]
  const own = worn()?.pears[id]
  const body = drawn(id, 'cialo.png')
  const at = (image: HTMLCanvasElement, dx = 0, dy = 0) => blit(ctx, image, LEFT + dx, TOP + dy)
  const boot = drawn(id, 'but.png') ?? heroBoot(id)
  const boots = () => {
    const step = snap(wide * 0.42 + 0.5)
    if (dangle) {
      blit(ctx, boot, 16 - step - left * 0.5, 31 - Math.abs(left) * 0.5)
      blit(ctx, boot, 16 + step + right * 0.5, 31 - Math.abs(right) * 0.5)
      return
    }
    blit(ctx, boot, 16 - step, 29 - left)
    blit(ctx, boot, 16 + step, 29 - right)
  }
  // W siadzie stopy są przed brzuszkiem. Peleryna z paczki jest częścią ciała, więc też leży za nimi.
  const front = dangle || bob >= 3 || !!(body && cape)
  ctx.save()
  ctx.translate(0, glide(ctx, bob))
  if (cape && !body) at(capeArt(id))
  if (!front) moved(ctx, 0, -bob, boots)
  const [far, near] = [drawn(id, 'reka-lewa.png'), drawn(id, 'reka-prawa.png')]
  const swing = dangle ? 0 : Math.round((left - right) * 0.7)
  if (far) at(far, 0, swing)
  const eyeballs = drawn(id, 'oczy.png')
  const [gx, gy] = pose.gaze ?? [look, 0]
  if (eyeballs) at(eyeballs, gx * (pose.flip ? -1 : 1), gy * 0.7)
  const mien = mouth === 'open' ? 'cialo-krzyk.png' : eyes === 'closed' || eyes === 'happy' ? 'cialo-mrugniecie.png' : 'cialo.png'
  at(body ? (drawn(id, mien) ?? body) : bodyArt(id, festive))
  if (own?.face !== false) blit(ctx, faceArt(id, eyes, mouth, snap(look)), M + DX - 20 + (own?.faceX ?? 0), face.y + DY - 20 + (own?.faceY ?? 0))
  if (front) moved(ctx, 0, -bob, boots)
  if (hands === 'tools') at(toolArt(id))
  if (!far) at(armArt(id, hands, -1, swing))
  at(near ?? armArt(id, hands, 1, 0))
  ctx.restore()
}

const POSES: Pose[] = [{ hands: 'tools' }, { hands: 'rest' }, { hands: 'push' }, { hands: 'work' }, { hands: 'up', mouth: 'open', eyes: 'happy' }, ...[1.5, 2.4].flatMap((step): Pose[] => [{ hands: 'push', left: step }, { hands: 'push', right: step }])]
/** Drobne prace, które rysują bohatera zawczasu, żeby pierwszy ruch się nie zacinał. */
export function heroJobs(id: AgentId, festive: boolean): Array<() => void> {
  if (!heroic(id)) return []
  return [() => void bodyArt(id, festive), ...POSES.map((pose) => () => drawHero(layer(1, 1, FINE), id, { ...pose, festive }))]
}
