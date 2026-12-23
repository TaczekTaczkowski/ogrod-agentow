import { cartFile, WHEEL_FILE } from '../../../shared/packs'
import type { PearId } from './pear'
import { blit, box, disc, INK, layer, line, mix, outlined, type Ctx, FINE } from './pixel'
import { remember, skin } from './skin'

const PAD = 3
const TUB: Record<PearId, string> = {
  klapsa: '#4a7fd6',
  lukasowka: '#d9534a',
  faworytka: '#4fa84f',
  konferencja: '#ec9440',
  pestka: '#3fa3b5',
  bozek: '#c94c3a'
}
const WOOD = ['#7a4a2c', '#a8703f', '#cf9a5f']
const WHEEL = { x: 24.5, y: 32, r: 5.5 }

/** Ładunek wystaje znad burty. Każda gruszka wozi swoje rzeczy. */
const LOADS: Record<PearId, (c: Ctx) => void> = {
  // Listy bożka
  bozek(c) {
    for (const [x, y, color] of [[3, 13, '#fff9ec'], [16, 12, '#ffe9f2'], [9, 8, '#fffdf4'], [18, 6, '#e8f4ff'], [5, 5, '#fff3cf']] as const) {
      box(c, INK, x - 0.5, y - 0.5, 12, 8)
      box(c, color, x, y, 11, 7)
      for (let i = 0; i < 5.5; i += 0.5) {
        box(c, '#b99f73', x + i, y + i * 0.65, 0.5, 0.5)
        box(c, '#b99f73', x + 10.5 - i, y + i * 0.65, 0.5, 0.5)
      }
      disc(c, '#d9485f', x + 5.5, y + 4, 1.2)
    }
  },
  // Cegły, deska i młotek
  klapsa(c) {
    line(c, WOOD[2], 20, 18, 27, 5, 2)
    line(c, WOOD[1], 21.5, 18, 28.5, 5.5, 1)
    for (const [x, y] of [[4, 15], [11.5, 15], [18, 15], [7.5, 11], [14.5, 11], [11, 7]]) {
      box(c, '#a5502f', x, y, 7, 4)
      box(c, '#d9774c', x, y, 6.5, 3)
      box(c, '#f0a077', x + 0.5, y, 5.5, 0.5)
    }
    line(c, WOOD[1], 7, 12, 4, 4, 1.5)
    box(c, '#8d97a6', 1, 2, 7, 3.5)
    box(c, '#c9d2de', 1, 2, 7, 1)
  },
  // Lupa, słoik z robaczkiem i siatka
  lukasowka(c) {
    line(c, WOOD[1], 24, 18, 27, 4, 1)
    disc(c, '#e9f3ff', 26, 5, 3.5, 4)
    for (let i = -2; i < 3; i += 1.5) line(c, '#a9bdd6', 26 + i, 2, 26 + i * 0.6, 8, 0.5)
    disc(c, '#bfe9f5', 7.5, 13, 4, 5.5)
    box(c, '#8a5a34', 4.5, 6.5, 6, 2)
    disc(c, '#e8476a', 7.5, 14.5, 2, 1.5)
    box(c, INK, 7.5, 13, 0.5, 3)
    box(c, '#ffffff', 5, 10, 1, 3)
    line(c, WOOD[0], 14, 19, 16, 13, 2)
    disc(c, '#e0a52c', 17, 9, 5)
    disc(c, '#fbd772', 16.8, 8.8, 4.5)
    disc(c, '#d9f4ff', 17, 9, 3.2)
    box(c, '#ffffff', 15, 7, 1.5, 1)
  },
  // Wiaderka z farbą i pędzle
  faworytka(c) {
    line(c, WOOD[2], 24, 18, 27, 7, 1)
    disc(c, '#5aa9e6', 27.5, 5, 1.5, 2.5)
    line(c, WOOD[2], 22, 18, 22.5, 6, 1)
    disc(c, '#ffd257', 23, 4, 1.5, 2.5)
    for (const [x, y, color] of [[4, 9, '#e8476a'], [12, 7, '#b77be0'], [18.5, 11, '#ffd257']] as const) {
      box(c, '#aeb7c4', x, y + 1, 7, 10)
      box(c, '#dfe5ee', x + 0.5, y + 1, 2, 10)
      disc(c, mix(color, INK, 0.25), x + 3.5, y + 1, 3.5, 1.5)
      disc(c, color, x + 3.5, y + 0.7, 3, 1)
      box(c, color, x + 4, y + 1, 1.5, 5)
      box(c, color, x + 6, y + 1, 1, 3)
    }
  },
  // Książki, zwój i pióro
  konferencja(c) {
    line(c, '#ffffff', 25, 15, 28, 4, 1.5)
    line(c, '#c9d2ea', 26.5, 14, 28.5, 5, 0.5)
    for (const [x, y, w, color] of [[4, 15, 19, '#c4483c'], [6, 11.5, 16, '#3f9a5b'], [5, 8, 15, '#5468cf']] as const) {
      box(c, color, x, y, w, 3.5)
      box(c, '#fff6dc', x + w - 2, y + 0.5, 2, 2.5)
      box(c, mix(color, '#ffffff', 0.35), x + 0.5, y, w - 3, 0.5)
      box(c, '#ffd257', x + 3, y + 0.5, 1, 3)
    }
    box(c, '#f3e2b8', 7, 4.5, 11, 3.5)
    box(c, '#fff6dc', 7, 4.5, 11, 1.5)
    disc(c, '#d9c08c', 7, 6.2, 1.3, 1.8)
    box(c, '#c4483c', 12, 4.5, 1.5, 3.5)
  },
  // Ziemia, kiełki i kwiatek
  pestka(c) {
    disc(c, '#5b3826', 16, 19, 12, 6)
    disc(c, '#7a4f35', 15, 18, 10, 4)
    for (const [x, y] of [[9, 16], [14, 15], [19, 17], [23, 17]]) box(c, '#a57450', x, y, 1, 0.5)
    for (const [x, top] of [[10, 8], [22, 10]]) {
      line(c, '#2f8f4e', x, 16, x, top, 1)
      disc(c, '#74d17a', x - 2, top, 2.5, 1.5)
      disc(c, '#53c07a', x + 2.5, top - 1, 2.5, 1.5)
    }
    line(c, '#2f8f4e', 16, 15, 16, 6, 1)
    for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) disc(c, '#ff9ccf', 16.5 + dx, 5 + dy, 1.7)
    disc(c, '#ffd257', 16.5, 5, 1.5)
  }
}

function build(id: PearId): HTMLCanvasElement {
  const c = layer(32 + PAD * 2, 40 + PAD * 2, FINE)
  c.translate(PAD, PAD)
  LOADS[id](c)
  // Noga i rama z uchwytem
  line(c, WOOD[0], 9, 29, 7, 36, 2)
  line(c, WOOD[0], 6, 36.5, 9.5, 36.5, 1)
  line(c, WOOD[0], 0, 28, 22, 31, 2)
  line(c, WOOD[2], 0, 27.5, 21, 30.5, 1)
  box(c, '#5a3422', 0, 27, 3.5, 2.5)
  // Skrzynia: szersza u góry, z zaokrąglonym dnem
  const color = TUB[id]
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

const carts = remember<PearId, HTMLCanvasElement>()

/** Taczka bez koła: z paczki albo narysowana. */
export function cartArt(id: PearId): HTMLCanvasElement {
  let image = carts.get(id)
  if (!image) carts.set(id, (image = skin()?.images[cartFile(id)] ?? build(id)))
  return image
}

/** Taczka: x to koniec uchwytu, y to góra miejsca gruszki. rolled: ile przejechała, od tego kręci się koło. */
export function drawCart(ctx: Ctx, id: PearId, x: number, y: number, rolled: number, bounce: number): void {
  // outlined() liczy bez przesunięcia, więc margines jest już w obrazku
  blit(ctx, cartArt(id), x - PAD, y - PAD + bounce)
  if (skin()?.noWheel.includes(id)) return
  const [cx, cy, r] = [x + WHEEL.x, y + WHEEL.y, WHEEL.r]
  const wheel = skin()?.images[WHEEL_FILE]
  if (wheel) {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(rolled / r)
    blit(ctx, wheel, -6, -6)
    ctx.restore()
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
