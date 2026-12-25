import { cartFile, WHEEL_FILE } from '../../../shared/packs'
import { barrow } from './rpg'
import type { PearId } from './tone'
import { blit, box, disc, INK, layer, line, mix, outlined, type Ctx, FINE } from './pixel'
import { remember, skin } from './skin'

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
