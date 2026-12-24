import { cartFile, HERO_CART, WHEEL_FILE } from '../../../shared/packs'
import type { AgentId } from '../../../shared/types'
import { as, block, egg, finished, forged, form, hide, RAMPS, sculpture, slab, tube, turnedSolid, upright, weave, wood, type Ramp, type Solid, type Stuff } from './craft'
import type { PearId } from './tone'
import { blit, box, disc, INK, layer, line, mix, noise, outlined, type Ctx, FINE } from './pixel'
import { remember, sizeOf, skin } from './skin'

const PAD = 3
const WOOD = ['#7a4a2c', '#a8703f', '#cf9a5f']
const WHEEL = { x: 24.5, y: 32, r: 5.5 }

/** Listy bożka wystają znad burty. */
function letters(c: Ctx): void {
  for (const [x, y, color] of [[3, 13, '#fff9ec'], [16, 12, '#ffe9f2'], [9, 8, '#fffdf4'], [18, 6, '#e8f4ff'], [5, 5, '#fff3cf']] as const) {
    box(c, INK, x - 0.5, y - 0.5, 12, 8)
    box(c, color, x, y, 11, 7)
    for (let i = 0; i < 5.5; i += 0.5) {
      box(c, '#b99f73', x + i, y + i * 0.65, 0.5, 0.5)
      box(c, '#b99f73', x + 10.5 - i, y + i * 0.65, 0.5, 0.5)
    }
    disc(c, '#d9485f', x + 5.5, y + 4, 1.2)
  }
}

/** Mała taczka bożka. */
function build(): HTMLCanvasElement {
  const c = layer(32 + PAD * 2, 40 + PAD * 2, FINE)
  c.translate(PAD, PAD)
  letters(c)
  // Noga i rama z uchwytem
  line(c, WOOD[0], 9, 29, 7, 36, 2)
  line(c, WOOD[0], 6, 36.5, 9.5, 36.5, 1)
  line(c, WOOD[0], 0, 28, 22, 31, 2)
  line(c, WOOD[2], 0, 27.5, 21, 30.5, 1)
  box(c, '#5a3422', 0, 27, 3.5, 2.5)
  // Skrzynia: szersza u góry, z zaokrąglonym dnem
  const color = '#c94c3a'
  const depth = 11
  for (let dy = 0; dy < depth; dy += 0.5) {
    const at = dy / depth
    const round = Math.max(0, at - 0.8) * 9
    const [left, right] = [2.5 + at * 5 + round, 30 - at * 7 - round]
    const wide = right - left
    // Trzy malowane deski: jasna krawędź u góry, szpara u dołu
    const plank = dy % 3.5
    const tone = plank === 0 ? mix(color, '#ffffff', 0.32) : plank === 3 ? mix(color, INK, 0.5) : mix(color, INK, at * 0.14)
    box(c, tone, left, 18 + dy, wide, 0.5)
    box(c, mix(tone, INK, 0.24), right - wide * 0.24, 18 + dy, wide * 0.24, 0.5)
    // Metalowe okucia
    for (const part of [0.1, 0.8]) {
      box(c, '#a89a88', left + wide * part, 18 + dy, 2.5, 0.5)
      box(c, '#d9cdbb', left + wide * part, 18 + dy, 1, 0.5)
    }
  }
  for (const [x, y] of [[6.5, 21], [8, 26], [25.5, 21], [23, 26]]) box(c, '#eef1fa', x, y, 1, 1)
  // Znaczek na środku
  disc(c, mix(color, INK, 0.45), 15.5, 23.2, 3, 3)
  disc(c, '#fff3cf', 15.5, 23, 2.4, 2.4)
  disc(c, color, 15.5, 23, 1.2, 1.2)
  // Burta
  line(c, mix(color, INK, 0.35), 1.5, 18.5, 30, 18.5, 1.5)
  line(c, mix(color, '#ffffff', 0.5), 1.5, 17, 30, 17, 1)
  line(c, mix(color, '#ffffff', 0.12), 1.5, 18, 30, 18, 0.5)
  return outlined(c, INK, 1)
}

const { bark, linen, navy, crimson, teal, gold, steel, leaf, glass, parchment, ember, coal, honey } = RAMPS
const GOLD = as(gold)
const IRON = as(steel, forged)

/** Taczki bohaterów: pomalowane deski z okuciami i herb klasy. Ziemia jest na wysokości 50, uchwyt zaczyna się w -4. */
const TUBS: Record<AgentId, { paint: Ramp; band: Stuff; rim: Stuff }> = {
  klapsa: { paint: ['#3a2117', '#5a3422', '#75675a', '#a89a88', '#d9cdbb'], band: as(bark, forged), rim: as(bark, forged) },
  lukasowka: { paint: navy, band: as(bark, hide), rim: as(bark, wood) },
  faworytka: { paint: crimson, band: GOLD, rim: as(honey, wood) },
  konferencja: { paint: teal, band: GOLD, rim: as(bark, wood) },
  pestka: { paint: ['#5a3422', '#7d4c2e', '#a56c40', '#cc9558', '#e6c48a'], band: IRON, rim: GOLD }
}

/** Znak klasy na okrągłej tarczy. */
const CRESTS: Record<AgentId, (c: Ctx, x: number, y: number) => void> = {
  klapsa(c, x, y) {
    box(c, '#5a3422', x - 0.5, y - 1, 1, 4)
    box(c, '#5a3422', x - 2.5, y - 2.5, 5, 2)
  },
  lukasowka(c, x, y) {
    disc(c, '#5a3422', x - 0.5, y - 0.5, 2.2)
    disc(c, '#cdeffa', x - 0.5, y - 0.5, 1.4)
    line(c, '#5a3422', x + 1, y + 1, x + 2.5, y + 2.5, 1)
  },
  faworytka(c, x, y) {
    disc(c, '#8f3029', x - 1.2, y + 1.8, 1.3, 1)
    box(c, '#8f3029', x, y - 2.5, 0.5, 4.5)
    box(c, '#8f3029', x, y - 2.5, 2.5, 1)
  },
  konferencja(c, x, y) {
    for (const [dx, dy, w, h] of [[-0.5, -2.5, 1, 5.5], [-2.5, -0.5, 5, 1], [-1.5, -1.5, 3, 3]]) box(c, '#17495a', x + dx, y + dy, w, h)
  },
  pestka(c, x, y) {
    box(c, '#8f3029', x - 2.5, y + 0.5, 5, 1.5)
    for (const dx of [-2.5, -0.5, 1.5]) box(c, '#8f3029', x + dx, y - 1.5, 1, 2)
  }
}

const jar = (c: Ctx, x: number, y: number, ramp: Ramp) => {
  form(c, block(x - 3.8, y, 7.6, 11, 1.6), IRON)
  form(c, egg(x, y, 4, 1.8, 0.5), as(ramp))
  // Farba spływa po ściance
  form(c, slab([[x - 3, y], [x + 1.6, y], [x + 1.4, y + 3], [x + 0.4, y + 2.6], [x - 0.2, y + 6], [x - 1.4, y + 6.4], [x - 1.8, y + 3], [x - 2.8, y + 4]], 0.9), as(ramp), ramp[0], 0)
}
const HERO_LOADS: Record<AgentId, (c: Ctx) => void> = {
  // Kowadło, węgiel, żar i podkowa
  klapsa(c) {
    for (const [x, y, r, hot] of [[10, 24, 3.6, 0], [15.5, 22.4, 4, 1], [20.5, 24.6, 3.4, 0], [41, 23, 4, 0], [46, 24.6, 3.4, 1]]) {
      form(c, slab([[x - r, y + 1], [x - r * 0.6, y - r * 0.8], [x + r * 0.3, y - r], [x + r, y - r * 0.1], [x + r * 0.7, y + r * 0.8], [x - r * 0.4, y + r]], 1.6), hot ? as(ember, forged) : as(coal, forged))
    }
    form(c, slab([[27, 24], [28.4, 19.6], [29, 17], [22, 14.4], [17.6, 10.6], [24, 10.2], [44, 10.2], [44, 15.4], [37, 17], [37.6, 19.6], [39.4, 24]], 2.2), IRON)
    form(c, block(23.6, 9.4, 20.8, 2, 0.8), as(['#75675a', '#a89a88', '#d9cdbb', '#fffaea', '#fffaea']))
    box(c, INK, 40, 10, 1.5, 1)
    form(c, tube([[31.4, 21, 0.9], [31, 18.6, 0.9], [33, 17.4, 0.9], [35, 18.6, 0.9], [34.6, 21, 0.9]]), GOLD, INK, 0)
  },
  // Kufer z okuciami, zwinięta mapa i słój z robaczkiem
  lukasowka(c) {
    form(c, tube([[8, 24, 1.8], [12, 7, 1.8]]), as(parchment, upright))
    form(c, block(9.4, 13.4, 3.4, 2, 0.8), as(crimson))
    form(c, block(14, 14, 18, 12, 1.4), as(bark, wood))
    form(c, slab([[14, 15], [14.6, 9.6], [18, 7], [28, 7], [31.4, 9.6], [32, 15]], 3.4), as(['#5a3422', '#7d4c2e', '#a56c40', '#cc9558', '#e6c48a'], wood))
    for (const x of [16, 27.4]) form(c, block(x, 7.6, 2.6, 18, 0.9), IRON)
    form(c, block(20.6, 12.4, 4.8, 5.6, 1), GOLD)
    box(c, INK, 22.5, 14.6, 1, 2)
    form(c, egg(39.6, 19, 5.4, 6.4, 0.6), as(glass))
    form(c, egg(39.8, 21, 2.5, 1.9), as(crimson), INK, 0)
    box(c, INK, 39.6, 19.2, 0.5, 3.4)
    box(c, '#fffaea', 36, 15, 1, 4)
    form(c, block(36, 10.4, 7.2, 3, 1), as(linen, wood))
  },
  // Farby, pędzle i tamburyn
  faworytka(c) {
    for (const [x, y, a, ramp] of [[24, 14, 0.22, teal], [27.6, 15, -0.12, ember]] as const) {
      const at = (solid: Parameters<typeof turnedSolid>[0]) => turnedSolid(solid, x, y, a)
      form(c, at(tube([[0, 8, 0.9], [0, -7, 0.9]])), as(honey, upright))
      form(c, at(block(-1.4, -9, 2.8, 3, 0.9)), IRON)
      form(c, at(slab([[-1.4, -9], [-1.8, -12], [0.2, -16], [1.8, -12], [1.4, -9]], 1.2)), as(ramp, upright))
    }
    form(c, egg(40.4, 17, 8, 8, 0.6), as(honey, wood))
    form(c, egg(40.4, 17, 6, 6, 0.15), as(parchment, weave), '#7d4c2e', 0)
    for (let i = 0; i < 6; i++) form(c, egg(40.4 + Math.cos(i * 1.05 + 0.4) * 7, 17 + Math.sin(i * 1.05 + 0.4) * 7, 1.3), IRON, INK, 0)
    jar(c, 11.4, 14.6, crimson)
    jar(c, 19.6, 13, navy)
    jar(c, 27.8, 15, leaf)
  },
  // Księgi, świeca i bulgocząca mikstura
  konferencja(c) {
    for (const [x, y, w, ramp] of [[8, 20.6, 21, crimson], [10, 15.8, 18, leaf], [8.6, 11, 18, navy]] as const) {
      form(c, block(x + 1, y + 0.8, w - 0.4, 3.4, 0.6), as(parchment, (_x, v) => (Math.round(v * 2) % 2 ? 0.1 : -0.4)))
      form(c, slab([[x, y], [x + w - 2.6, y], [x + w - 2.6, y + 4.8], [x, y + 4.8]], 1.6), as(ramp, hide))
      for (const dx of [2.4, w - 7]) form(c, block(x + dx, y, 1.4, 4.8, 0.6), GOLD, null, 0)
    }
    form(c, tube([[14, 10, 1.7], [14, 5.4, 1.6]]), as(parchment))
    form(c, slab([[14, 0.4], [15.3, 3.2], [14, 4.8], [12.7, 3.2]], 1.2), as(ember), '#c9761d', 0)
    form(c, block(35.6, 8, 4, 8, 1.2), as(glass))
    form(c, egg(37.6, 19, 7, 7, 0.7), as(glass))
    form(c, slab([[31.4, 18.4], [36, 17.8], [39, 18.6], [43.8, 18], [43, 22], [40, 24.6], [35, 24.6], [32, 22]], 2.6), as(RAMPS.fresh), '#2f6b38', 0)
    for (const [x, y, r] of [[34.6, 20.6, 1], [39.6, 21.8, 1.3], [37, 16.4, 0.8]]) form(c, egg(x, y, r), as(['#76bd4a', '#a9d65c', '#dff0a0', '#fffaea', '#fffaea']), null, 0)
    line(c, '#fffaea', 33, 16.4, 34.4, 14.6, 1)
    form(c, block(35, 5.8, 5.2, 3.2, 1), as(linen, wood))
  },
  // Zwoje z pieczęciami i makieta zamku
  pestka(c) {
    for (const [x, y] of [[10.6, 15], [20, 15.4], [15.2, 10.6]]) {
      form(c, tube([[x, y - 4, 2.3], [x, y + 9, 2.3]]), as(parchment, upright))
      form(c, egg(x, y - 5.4, 2.2, 1.2, 0.2), as(linen), INK, 0)
      form(c, block(x - 2.6, y + 1.6, 5.2, 1.6, 0.7), as(crimson), INK, 0)
      form(c, egg(x + 0.6, y + 2.6, 1.6), as(crimson), INK, 0)
    }
    const brick = as(steel, (x, y) => (Math.round(y * 2) % 5 === 0 || Math.round(x * 2 + (Math.floor(y / 2.5) % 2) * 4) % 8 === 0 ? -0.45 : forged(x, y)))
    form(c, slab([[29.6, 26], [29.6, 13.4], [32, 13.4], [32, 15], [34, 15], [34, 13.4], [36.4, 13.4], [36.4, 15], [38.4, 15], [38.4, 13.4], [41, 13.4], [41, 26]], 1), brick)
    for (const x of [26.4, 39.6]) {
      form(c, tube([[x + 2, 26, 3], [x + 2, 11, 3]]), brick)
      form(c, slab([[x - 1.8, 10.6], [x + 2, 2.6], [x + 5.8, 10.6]], 2.4), as(crimson, wood))
      box(c, INK, x + 1.5, 14, 1, 2.5)
    }
    form(c, slab([[33, 26], [33, 20.6], [35.2, 18.6], [37.4, 20.6], [37.4, 26]], 1), as(bark, upright))
    form(c, tube([[35.2, 13, 0.5], [35.2, 3, 0.5]]), as(bark))
    form(c, slab([[35.6, 2.4], [41, 3.8], [35.6, 6.4]], 1), GOLD)
  }
}

function barrow(id: AgentId): HTMLCanvasElement {
  const [wide, tall] = HERO_CART.map((size) => size / FINE)
  const c = sculpture(wide, tall)
  c.translate(8, 2)
  const { paint, band, rim } = TUBS[id]
  // Rama, noga i uchwyt owinięty skórą
  form(c, tube([[13, 38, 1.8], [11.6, 47.8, 1.6]]), as(bark, upright))
  form(c, block(9, 47, 5.4, 2.2, 0.9), IRON)
  form(c, tube([[16, 40, 1.6], [47, 40.6, 1.6]]), as(bark, wood))
  form(c, tube([[-3, 24.4, 1.7], [15, 32, 2]]), as(['#5a3422', '#7d4c2e', '#a56c40', '#cc9558', '#e6c48a'], wood))
  form(c, tube([[-3.4, 24.2, 2.1], [2, 26.4, 2.1]], (p) => Math.sin(p * 22) * 0.4), as(crimson, hide))
  HERO_LOADS[id](c)
  // Trzy deski ze szparami. Farba przetarła się na krawędziach i widać drewno.
  const edges = [26, 31, 36, 41.4]
  form(c, slab([[5.6, 25], [50.4, 25], [43.4, 41.4], [14.6, 41.4]], 2.4, (x, y) => {
    const gap = Math.min(...edges.map((edge) => Math.abs(y - edge)))
    return Math.min(1, gap) * 1.1 - Math.max(0, x - 38) * 0.09
  }), (x, y) => {
    const gap = Math.min(...edges.map((edge) => Math.abs(y - edge)))
    const worn = gap < 1.4 && noise(Math.floor(x * 0.8) * 7.7 + Math.floor(y / 5) * 31) > 0.62
    return as(worn ? ['#3a2117', '#7d4c2e', '#a56c40', '#cc9558', '#e6c48a'] : paint, wood)
  })
  for (const [top, foot] of [[12, 18.4], [41, 35.6]]) {
    form(c, slab([[top, 26], [top + 3.4, 26], [foot + 3.2, 41.4], [foot, 41.4]], 1.1), band)
    for (const p of [0.18, 0.5, 0.82]) form(c, egg(top + 1.7 + (foot - top) * p, 26 + 15.4 * p, 0.9), id === 'pestka' || id === 'lukasowka' ? GOLD : IRON, INK, 0)
  }
  form(c, egg(28.4, 33.6, 5.2, 5.2, 0.5), band)
  form(c, egg(28.4, 33.6, 3.9, 3.9, 0.2), as(parchment), INK, 0)
  CRESTS[id](c, 28.4, 33.6)
  form(c, slab([[3.6, 23], [52.4, 23], [51.8, 27], [4.4, 27]], 1.8), rim)
  for (const x of [8, 19, 28, 37, 48]) form(c, egg(x, 25, 0.8), id === 'pestka' ? as(crimson) : GOLD, INK, 0)
  return finished(c)
}

/** Koło ma sześć szprych, więc po jednej szóstej obrotu wygląda tak samo. Światło zostaje na miejscu. */
const TURNS = 12
const wheels = remember<number, HTMLCanvasElement>()
function wheelArt(step: number): HTMLCanvasElement {
  let image = wheels.get(step)
  if (image) return image
  const c = sculpture(20, 20)
  const angle = (step / TURNS) * (Math.PI / 3)
  const ring = (outer: number, inner: number): Solid => ({
    area: [10 - outer, 10 - outer, 10 + outer, 10 + outer],
    z(x, y) {
      const far = Math.hypot(x - 10, y - 10)
      const mid = (outer + inner) / 2
      return far < outer && far > inner ? Math.sqrt(1 - ((far - mid) / (outer - mid)) ** 2) * (outer - inner) * 0.5 : null
    }
  })
  for (let i = 0; i < 6; i++) {
    const a = angle + (i * Math.PI) / 3
    form(c, tube([[10 + Math.cos(a) * 1.5, 10 + Math.sin(a) * 1.5, 0.9], [10 + Math.cos(a) * 6.4, 10 + Math.sin(a) * 6.4, 0.7]]), as(linen), INK, 0)
  }
  form(c, ring(7.6, 5.3), (x, y) => as(bark, () => (Math.abs(Math.sin((Math.atan2(y - 10, x - 10) - angle) * 3 + 1.57)) < 0.12 ? -0.6 : wood(x, y))), INK, 1)
  form(c, ring(8.6, 7.2), IRON, INK, 0)
  form(c, egg(10, 10, 2.4), as(bark, wood), INK, 1)
  form(c, egg(10, 10, 1.4), GOLD, INK, 0)
  wheels.set(step, (image = finished(c)))
  return image
}

/** Mały wymiar ma bożek i starsze paczki. */
const small = (id: PearId): boolean => id === 'bozek' || (!!skin()?.images[cartFile(id)] && sizeOf(cartArt(id))?.w !== HERO_CART[0] / FINE)

/** Środek skrzyni i cienia, promień cienia, koło i wysokość uchwytu. Wszystko od końca uchwytu i góry miejsca gruszki. */
export function cartFrame(id: PearId): { mid: number; shadow: number; right: number; wheel: { x: number; y: number; r: number }; grip: number } {
  return small(id) ? { mid: 16, shadow: 13, right: 30, wheel: WHEEL, grip: 28 } : { mid: 32, shadow: 21, right: 60, wheel: { x: 51, y: 29, r: 8.5 }, grip: 13 }
}

const carts = remember<PearId, HTMLCanvasElement>()

/** Taczka bez koła: z paczki albo narysowana. */
export function cartArt(id: PearId): HTMLCanvasElement {
  let image = carts.get(id)
  if (!image) carts.set(id, (image = skin()?.images[cartFile(id)] ?? (id === 'bozek' ? build() : barrow(id))))
  return image
}

/** Taczka: x to koniec uchwytu, y to góra miejsca gruszki. rolled: ile przejechała, od tego kręci się koło. */
export function drawCart(ctx: Ctx, id: PearId, x: number, y: number, rolled: number, bounce: number): void {
  // outlined() liczy bez przesunięcia, więc margines jest już w obrazku
  if (small(id)) blit(ctx, cartArt(id), x - PAD, y - PAD + bounce)
  else blit(ctx, cartArt(id), x - 4, y - 14 + bounce)
  if (skin()?.noWheel.includes(id)) return
  const at = cartFrame(id).wheel
  const [cx, cy, r] = [x + at.x, y + at.y, at.r]
  const wheel = skin()?.images[WHEEL_FILE]
  if (wheel) {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(rolled / r)
    ctx.scale(r / WHEEL.r, r / WHEEL.r)
    blit(ctx, wheel, -6, -6)
    ctx.restore()
    return
  }
  if (r !== WHEEL.r) {
    const step = Math.floor(((rolled / r) * 3 * TURNS) / Math.PI)
    blit(ctx, wheelArt(((step % TURNS) + TURNS) % TURNS), cx - 10, cy - 10)
    return
  }
  disc(ctx, INK, cx, cy, r + 0.5)
  disc(ctx, '#75675a', cx, cy, r - 0.3)
  disc(ctx, INK, cx, cy, r - 1.3)
  disc(ctx, WOOD[2], cx, cy, r - 1.6)
  for (let i = 0; i < 3; i++) {
    const angle = rolled / r + (i * Math.PI) / 3
    const [dx, dy] = [Math.cos(angle) * (r - 1.8), Math.sin(angle) * (r - 1.8)]
    line(ctx, WOOD[0], cx - dx - 0.25, cy - dy - 0.25, cx + dx - 0.25, cy + dy - 0.25, 0.5)
  }
  disc(ctx, INK, cx, cy, 1.5)
  disc(ctx, '#f2c14e', cx, cy, 1)
}

/** Koło we wszystkich położeniach, narysowane zawczasu. */
export const wheelJobs = (): Array<() => void> => Array.from({ length: TURNS }, (_, step) => () => void wheelArt(step))
