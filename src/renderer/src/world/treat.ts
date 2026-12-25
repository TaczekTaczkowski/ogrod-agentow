import { exact } from './palette'
import { box, disc, line, turned, type Ctx } from './pixel'
import { own, prop } from './prop'

/** Nagroda po dobrej robocie: gruszki zjadają żelkowe robaki, a Jesion dostaje wodę. Paczka może podmienić jedno i drugie. */
const INK = '#3a2117'
/** Jeden kęs: spada, wierzga, znika w buzi i jest gryziony. */
const BITE = { fall: 0.5, stuck: 0.95, gone: 1.15, end: 1.55 }
const BITES = 3
/** Ile sekund trwa jedzenie, a ile razem z radością. */
export const EATEN = BITE.end * BITES
export const MEAL = EATEN + 1.6
export const DRINK = 5.6

const WORMS = [['#ef6a50', '#ffcb47'], ['#76bd4a', '#ffe391'], ['#57aee0', '#ff8f70']]

/** Średni kolor kropli z paczki. Null: zwykła woda i zwykłe okruszki. */
const colors = new WeakMap<HTMLCanvasElement, [number, number, number]>()
function sap(): [number, number, number] | null {
  const image = own('rekwizyty/kropla.png')
  if (!image) return null
  let color = colors.get(image)
  if (!color) {
    const { data } = image.getContext('2d')!.getImageData(0, 0, image.width, image.height)
    const sum = [0, 0, 0, 0]
    for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 200) for (let k = 0; k < 4; k++) sum[k] += k < 3 ? data[i + k] : 1
    color = [0, 1, 2].map((k) => Math.round(sum[k] / Math.max(1, sum[3]))) as [number, number, number]
    colors.set(image, color)
  }
  return color
}
const hex = (rgb: number[]) => exact(`#${rgb.map((value) => value.toString(16).padStart(2, '0')).join('')}`)
export const waterColors = (): string[] => {
  const color = sap()
  return color ? [hex(color), hex(color.map((value) => Math.round(value * 0.6)))] : ['#57aee0', '#8fd6f2']
}

/** Żelkowy robak w dwóch kolorach. x: środek, y: dolny koniec. */
function worm(ctx: Ctx, [head, tail]: string[], x: number, y: number, t: number): void {
  const sway = (up: number) => Math.sin(up * 0.55 + t * 11) * 1.5
  for (const grow of [0.8, 0])
    for (let up = 0; up <= 15; up += 0.5) disc(ctx, grow ? INK : up > 7 ? head : tail, x + sway(up), y - up, 2 + grow)
  for (let up = 2; up < 14; up += 3) box(ctx, '#fffaea', x + sway(up) - 1, y - up, 0.5, 1)
  for (const side of [-1, 1]) box(ctx, INK, x + sway(15) + side - 0.25, y - 15.5, 0.5, 1)
}

/** Co się dzieje w tej chwili jedzenia. */
export function bite(age: number): { index: number; at: number; chews: boolean; joy: boolean } {
  const index = Math.floor(age / BITE.end)
  const at = age % BITE.end
  return { index, at, chews: at > BITE.gone, joy: index >= BITES }
}

export const crumbs = (index: number): string[] => (sap() ? waterColors() : WORMS[index % WORMS.length])

/** Przysmak nad buzią. Znika, gdy ją mija, więc wygląda na połykanego. */
export function drawBite(ctx: Ctx, index: number, at: number, x: number, mouth: number, t: number): void {
  if (at > BITE.gone) return
  const tall = 16
  const part = Math.min(1, at / BITE.fall)
  const gulp = Math.max(0, (at - BITE.stuck) / (BITE.gone - BITE.stuck))
  // Najpierw wpada do pasa i wierzga, a potem znika cały
  const y = mouth - 34 + part * part * 40 + gulp * tall
  ctx.save()
  ctx.beginPath()
  ctx.rect(x - 30, mouth - 80, 60, 80)
  ctx.clip()
  const name = `przysmak-${(index % 3) + 1}`
  const flip = Math.floor(t * 7) % 2 ? -1 : 1
  if (!prop(ctx, name, x, y, { px: 7, py: 21, kx: 0.78 * flip, ky: 0.78, turn: Math.sin(t * 17) * 0.13 })) worm(ctx, WORMS[index % WORMS.length], x, y, t)
  ctx.restore()
}

/** Konewka z dzióbkiem w lewo. Woda leci z punktu 14 na lewo i 6 w górę od środka. */
function can(ctx: Ctx, x: number, y: number): void {
  line(ctx, INK, x - 5, y + 3, x - 14, y - 5, 4)
  line(ctx, '#3a7fb8', x - 5, y + 3, x - 14, y - 5, 2.4)
  disc(ctx, INK, x - 14.5, y - 5.5, 2.6, 3.4)
  disc(ctx, '#8fd6f2', x - 14.8, y - 5.5, 1.6, 2.4)
  for (let i = 0; i <= 16; i++) {
    const angle = -1.4 + (i / 16) * 2.8
    disc(ctx, INK, x + 7 + Math.cos(angle) * 6, y + Math.sin(angle) * 6, 1.4)
  }
  for (let i = 0; i <= 16; i++) {
    const angle = -1.4 + (i / 16) * 2.8
    disc(ctx, '#57aee0', x + 7 + Math.cos(angle) * 6, y + Math.sin(angle) * 6, 0.7)
  }
  box(ctx, INK, x - 8, y - 8, 16, 17)
  box(ctx, '#57aee0', x - 7, y - 7, 14, 15)
  box(ctx, '#8fd6f2', x - 7, y - 7, 3, 15)
  box(ctx, '#3a7fb8', x + 4, y - 7, 3, 15)
  box(ctx, '#ffcb47', x - 7, y - 2, 14, 2)
  box(ctx, '#cdeffa', x - 6, y - 6, 1, 4)
}

const ease = (value: number) => {
  const part = Math.max(0, Math.min(1, value))
  return part * part * (3 - 2 * part)
}

/** Gdy pije kolorowy napój z paczki, świecą mu nim oczy. */
export function glowOf(age: number): { color: string; power: number } | null {
  const color = sap()
  return color && { color: color.map((value, i) => (i ? Math.round(value * 0.6) : Math.min(255, value + 70))).join(', '), power: ease((age - 1.6) / 1.4) * ease((DRINK + 1 - age) / 1) }
}

/** Podlewanie Jesiona, w jednostkach sceny. x: środek pnia, foot: ziemia. Zwraca miejsce plusku albo null. */
export function drawWatering(ctx: Ctx, x: number, foot: number, age: number, t: number): { x: number; y: number } | null {
  const here = ease(age / 0.7) * ease((DRINK - age) / 0.7)
  const pour = ease((age - 0.6) / 0.4) * ease((DRINK - 1.2 - age) / 0.4)
  const wet = ease((age - 1.2) / 1.6) * ease((DRINK - age) / 1.2)
  const [cx, cy] = [x + 47 + (1 - here) * 26, foot - 60 - (1 - here) * 10 + Math.sin(t * 2.4)]
  const [main, light] = waterColors()
  const drop = { x: x + 21, y: foot + 5 }
  if (wet > 0.02) {
    if (!prop(ctx, 'kaluza', x + 8, foot + 6, { px: 30, py: 6, kx: 1.1 * wet, ky: 0.8 * wet })) {
      disc(ctx, main, x + 8, foot + 6, 32 * wet, 4 * wet)
      disc(ctx, light, x + 4, foot + 5.4, 20 * wet, 1.8 * wet)
    }
  }
  if (pour > 0) {
    const [fromX, fromY] = [cx - 20, cy + 1]
    const thick = !!own('rekwizyty/kropla.png')
    const flow = (part: number, spread: number) => [fromX + (drop.x - fromX) * part + spread * part, fromY + (drop.y - fromY) * (part * part * 0.8 + part * 0.2)]
    // Gęsty napój z paczki leci ciągłą strużką, a woda kroplami
    if (thick)
      for (let i = 0; i < 24; i++) {
        const wave = (k: number) => Math.sin(k * 0.7 - t * 14) * 0.5
        const [[ax, ay], [bx, by]] = [flow(i / 24, wave(i)), flow((i + 1) / 24, wave(i + 1))]
        line(ctx, light, ax, ay, bx, by, 2.2 * pour)
        line(ctx, main, ax - 0.3, ay, bx - 0.3, by, 1.3 * pour)
      }
    const count = thick ? 7 : 26
    for (let i = 0; i < count; i++) {
      const part = (t * 1.5 + i / count) % 1
      const [px, py] = flow(part, Math.sin(i * 5) * (thick ? 4 : 1.6))
      if (!prop(ctx, 'kropla', px, py, { px: 3, py: 4, kx: 0.6 * pour })) disc(ctx, i % 3 ? main : light, px, py, 1.1 * pour, 1.8 * pour)
    }
  }
  if (here > 0) {
    ctx.save()
    ctx.globalAlpha = Math.min(1, here * 1.6)
    if (!prop(ctx, 'konewka', cx, cy, { px: 9, py: 9, kx: -1.4, ky: 1.4, turn: -0.55 * pour })) turned(ctx, -0.5 * pour, cx, cy, (c) => can(c, cx, cy))
    ctx.restore()
  }
  return pour > 0.5 && age > 1.3 ? drop : null
}
