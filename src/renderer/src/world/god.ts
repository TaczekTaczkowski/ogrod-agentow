import { MINI_EYES, MINI_H, MINI_W, miniAsh } from './ash'
import { Clay, type Fired } from './clay'
import { emote } from './jobs'
import { half } from './pear'
import { blit, box, disc, FINE, fit, GRID, INK, layer, line, noise, outlined, pen, PX, RES, SCALE, tint, type Ctx } from './pixel'
import { ctxAlpha, Scene } from './space'
import { GOD_IMAGES, treeFile } from '../../../shared/packs'
import { gleam, own, sleek, stamp } from './prop'
import { density, remember, sizeOf, skin } from './skin'

/** Rzeźba ma 700 na 770 jednostek, środek postaci to x = 0. */
const WIDE = 700
const TALL = 770
const PLANET_Y = 572
const WRIST = [190, 580]
const ORBIT = { y: 470, x: 330, tall: 70 }

/** Gruszka z zaokrąglonym spodem: połowa szerokości na danej wysokości, od 7,5 do 34,4. */
const pear = (u: number) => (u < 29 ? half(u) : 11.95 * Math.sqrt(Math.max(0, 1 - ((u - 29) / 5.4) ** 2)))

interface Statue {
  s: number
  cape: Fired
  body: Fired
  head: Fired
  beard: Fired
  hands: Fired[]
  halo: HTMLCanvasElement
  aura: HTMLCanvasElement
  /** Tylko z paczki: gałki leżą pod głową i widać je przez otwory. */
  eyes?: Fired
  blink?: Fired
  shout?: Fired
}

/** Czy paczka ma całego Gruszko BOGA. Z pojedynczych części nie da się go złożyć. */
const posed = (): boolean => GOD_IMAGES.every((path) => own(path))

function sculptBody(s: number): Fired {
  const c = new Clay(-330, 225, 660, TALL - 225, s)
  // Szyja, kaptury i klatka piersiowa
  c.limb('skin', [0, 228, 37, -16], [0, 296, 46, -20])
  for (const m of [-1, 1]) c.limb('skin', [m * 22, 262, 30, -24], [m * 140, 312, 42, -26], 30)
  c.ball('skin', 0, 385, 140, 130, 58, -34, 30)
  c.ball('skin', 0, 510, 101, 150, 48, -30, 26)
  // Tylko największe mięśnie i miękkie przejścia: ma być bohaterski, a nie anatomiczny
  for (const m of [-1, 1]) {
    c.swell(m * 14, 304, m * 118, 293, 12, 3)
    c.swell(m * 46, 348, m * 92, 344, 56, 20)
    c.swell(m * 26, 392, m * 100, 388, 17, -5)
    for (const y of [424, 460]) c.swell(m * 24, y, m * 26, y, 24, 6)
  }
  c.swell(0, 322, 0, 520, 13, -5)
  // Szata przez ramię, z fałdami wzdłuż skosu
  const top = (x: number) => 292 + (138 - x) * 0.72 + Math.sin(x * 0.03) * 7
  c.press([-150, 260, 165, 560], (x, y) => (y < top(x) ? NaN : 8 + Math.sin((y - top(x)) * 0.125 + Math.sin(x * 0.016)) * 4.4), (x, y) => (y < top(x) + 11 ? 'gold' : 'cloth'))
  c.field([-260, 520, 260, TALL], 'cloth', (x, y) => {
    const wide = 104 + (y - 520) * 0.56 + Math.sin(y * 0.03) * 5
    const n = x / wide
    if (Math.abs(n) > 1) return NaN
    const loose = Math.min(1, (y - 520) / 90)
    return -20 + Math.sqrt(1 - n * n) * 62 + Math.sin(n * 14 + y * 0.012) * 7 * loose
  })
  c.press([-120, 520, 120, 545], (_x, y) => (y > 541 ? NaN : 5), () => 'gold')
  for (const m of [-1, 1]) {
    // Ręka: jeden ciągły kontur od barku do nadgarstka
    c.lock('skin', [[m * 158, 318, 49, -16], [m * 184, 344, 50, -8], [m * 212, 400, 43, -2], [m * 239, 452, 35, 4], [m * 252, 482, 34, 10], [m * 236, 520, 33, 22], [m * 210, 556, 24, 36], [m * WRIST[0], WRIST[1], 20, 44]], 22, 18)
    c.swell(m * 176, 304, m * 194, 344, 46, 10)
    c.swell(m * 150, 368, m * 226, 374, 15, -5)
    c.swell(m * 198, 402, m * 226, 440, 27, 10)
    c.swell(m * 222, 466, m * 250, 474, 12, -4)
    c.swell(m * 252, 490, m * 230, 526, 22, 6)
    // Wąskie bransolety, żeby było widać mięśnie i nadgarstek
    c.limb('gold', [m * 203, 379, 48, 4], [m * 207, 387, 47.5, 4], 0, true)
    c.limb('gold', [m * 214, 551, 28.5, 34], [m * 205, 563, 26.5, 39], 0, true)
    c.ball('gem', m * 209, 557, 6, 7, 6, 63)
  }
  return c.fire()
}

function sculptCape(s: number): Fired {
  const c = new Clay(-320, 255, 640, TALL - 255, s)
  c.field([-320, 255, 320, TALL], 'cosmos', (x, y) => {
    const down = (y - 255) / (TALL - 255)
    const wide = 150 + 160 * down ** 0.8 + Math.sin(y * 0.024) * 7
    const n = x / wide
    if (Math.abs(n) > 1 || y < 262 + 30 * n * n) return NaN
    return Math.sin(n * 19 + Math.sin(y * 0.011) * 1.6) * (5 + 10 * down) + Math.sin(n * 41 + y * 0.01) * 3 * down
  })
  c.press([-320, 255, 320, TALL], (x, y) => (Math.abs(x) > 143 + 160 * ((y - 255) / (TALL - 255)) ** 0.8 + Math.sin(y * 0.024) * 7 ? 5 : NaN), () => 'gold')
  return c.fire()
}

function sculptHead(s: number): Fired {
  const c = new Clay(-140, 14, 280, 260, s)
  // Prawdziwa gruszka: wąska góra, szeroki dół
  const shape = (y: number) => pear(7.5 + (y - 70) / 6.9) * 6.7
  c.field([-90, 70, 90, 256], 'skin', (x, y) => {
    const w = shape(y)
    return Math.sqrt(w * w - x * x) * 0.72
  })
  for (const m of [-1, 1]) c.swell(m * 48, 204, m * 52, 206, 30, 7)
  c.swell(0, 72, 0, 74, 14, -9)
  c.lock('stem', [[0, 82, 9, 6], [2, 58, 6.5, 8], [13, 30, 8, 10]], 3)
  c.field([10, 14, 96, 64], 'leaf', (x, y) => {
    const [u, v] = [(x - 14) * 0.95 + (y - 48) * -0.31, (x - 14) * 0.31 + (y - 48) * 0.95]
    const w = Math.sin((Math.max(0, Math.min(76, u)) / 76) * Math.PI) ** 0.8 * 17
    return u < 0 || u > 76 || Math.abs(v) > w ? NaN : 16 - Math.abs(v) * 0.75 + Math.sin(u * 0.5 + Math.abs(v) * 0.6) * 0.9
  })
  for (const m of [-1, 1]) c.lock('hair', [[m * 13, 154, 5, 58], [m * 30, 149, 6.5, 56], [m * 49, 147, 3, 46]], 2, 14)
  // Diadem z klejnotem
  c.field([-80, 96, 80, 136], 'gold', (x, y) => {
    const w = shape(y) + 4
    const v = y - (112 + 8 * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)))
    return Math.abs(v) > 6.5 || Math.abs(x) > w ? NaN : Math.sqrt(w * w - x * x) * 0.72 + 8 - Math.abs(v) * 0.5 + (Math.abs(v) > 4 ? 2 : 0)
  })
  c.ball('gold', 0, 118, 14, 17, 10, 42).ball('gem', 0, 118, 9.5, 12.5, 11, 47)
  return c.fire()
}

/** Krótka broda: węższa od policzków, żeby było widać całą gruszkę. */
function sculptBeard(s: number): Fired {
  const c = new Clay(-70, 185, 140, 150, s)
  for (let i = 4; i >= 0; i--) {
    for (const m of i ? [-1, 1] : [1]) {
      c.lock('hair', [
        [m * i * 9, 232 - i * i * 0.9, 7, 54 - i * 2],
        [m * (i * 9.6 + 1), 252 - i, 11, 58 - i * 3],
        [m * i * 7.6, 280 - i * 3.6, 9.5, 56 - i * 3],
        [m * i * 3.2, 324 - i * 13, 1.6, 48 - i * 3]
      ], 3, 14)
    }
  }
  return c.fire()
}

/** Dłoń od grzbietu, kciukiem do góry. Punkty liczymy od nadgarstka. */
function sculptHand(m: number, s: number): Fired {
  const c = new Clay(m > 0 ? 35 : -225, 470, 190, 180, s)
  const size = 1.2
  const at = ([x, y, r, z]: number[]) => [m * (WRIST[0] + (x - 170) * size), WRIST[1] + (y - 580) * size, r * size, z]
  const groove = (a: number[], b: number[], r: number, h: number) => {
    const [[ax, ay], [bx, by]] = [at([...a, 0, 0]), at([...b, 0, 0])]
    c.swell(ax, ay, bx, by, r * size, h)
  }
  const fingers = [
    [[118, 567, 11.5, 50], [93, 551, 9.4, 60], [77, 538, 8.2, 60], [67, 526, 6.8, 54]],
    [[110, 585, 11.8, 54], [82, 574, 9.6, 65], [66, 563, 8.4, 64], [57, 553, 7, 57]],
    [[112, 603, 11.2, 52], [87, 600, 9.2, 62], [72, 593, 8, 61], [63, 584, 6.7, 54]],
    [[121, 619, 10, 47], [101, 623, 8, 55], [88, 620, 7, 55], [79, 613, 5.9, 49]]
  ]
  // Grzbiet dłoni: promienie od nadgarstka do kostek zlane w jedną powierzchnię
  c.limb('skin', at([171, 579, 16.7, 44]), at([150, 582, 20, 44]), 14)
  for (const [knuckle] of fingers) c.limb('skin', at([156, 583 + (knuckle[1] - 583) * 0.35, 17, 42]), at([knuckle[0] + 3, knuckle[1], 12.4, knuckle[3] - 2]), 16)
  c.lock('skin', [at([154, 570, 15, 44]), at([141, 547, 12.4, 54]), at([128, 526, 10.2, 60]), at([117, 510, 8, 58])], 12, 16)
  for (const joints of [...fingers].reverse()) c.lock('skin', joints.map(at), 5, 16)
  fingers.forEach((joints, i) => {
    const [k, p] = joints
    if (i) groove([k[0] + 5, k[1] - 9.5], [k[0] + 18, k[1] - 7 + i], 6, -2.5)
    groove(p, p, 9, 1.4)
  })
  groove([134, 566], [146, 556], 9, -3)
  return c.fire()
}

function forgeHalo(s: number): HTMLCanvasElement {
  const size = Math.ceil(400 * s)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const image = new ImageData(size, size)
  const colors = ['#7d4c2e', '#f0a52c', '#ffcb47', '#ffe391', '#fffaea'].map((color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)))
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const [x, y] = [(i + 0.5) / s - 200, (j + 0.5) / s - 200]
      const r = Math.hypot(x, y)
      const turn = (Math.atan2(y, x) / (Math.PI * 2) + 1) * 24
      const [ray, odd] = [Math.abs((turn % 1) - 0.5) * 2, Math.floor(turn) % 2]
      const reach = odd ? 190 : 168
      let tone = -1
      if (Math.abs(r - 128) < 6) tone = r < 124 ? 1 : r > 132 ? 0 : 3
      else if (Math.abs(r - 112) < 1.6) tone = 2
      else if (Math.abs(r - 120) < 3 && ray < 0.35) tone = 4
      else if (r > 137 && r < reach && ray < 0.62 * (1 - (r - 137) / (reach - 137))) tone = (turn % 1) > 0.5 ? 1 : 3
      if (tone >= 0) image.data.set([...colors[tone], 255], (j * size + i) * 4)
    }
  }
  canvas.getContext('2d')!.putImageData(image, 0, 0)
  return canvas
}

/** Równy, twardy obrys wokół całej postaci: ink, krem i miód. */
function forgeAura(parts: Fired[], s: number): HTMLCanvasElement {
  const base = layer((WIDE + 200) * s, (TALL + 60) * s, 1)
  for (const part of parts) base.drawImage(part.image, Math.round((part.x + (WIDE + 200) / 2) * s), Math.round((part.y + 30) * s))
  const out = layer(base.canvas.width, base.canvas.height, 1)
  for (const [r, color] of [[10, INK], [8, '#f0a52c'], [5, '#ffe391']] as const) {
    const ring = layer(base.canvas.width, base.canvas.height, 1)
    for (let i = 0; i < 24; i++) ring.drawImage(base.canvas, Math.round(Math.cos((i * Math.PI) / 12) * r), Math.round(Math.sin((i * Math.PI) / 12) * r))
    ring.globalCompositeOperation = 'source-in'
    ring.fillStyle = tint(color)
    ring.fillRect(0, 0, base.canvas.width, base.canvas.height)
    out.drawImage(ring.canvas, 0, 0)
  }
  return out.canvas
}

/** Miękka łuna wokół postaci z paczki, w tym samym rozmiarze co twardy obrys. */
function glowAround(parts: Fired[], s: number): HTMLCanvasElement {
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.ceil((WIDE + 200) * s), height: Math.ceil((TALL + 60) * s) })
  const c = canvas.getContext('2d')!
  for (const [blur, color] of [[34, '#8a3a12'], [14, '#d08a30'], [5, '#ffd890']] as const) {
    c.shadowColor = color
    c.shadowBlur = blur * s
    for (const part of parts) c.drawImage(part.image, Math.round((part.x + (WIDE + 200) / 2) * s), Math.round((part.y + 30) * s))
  }
  return canvas
}

const statues = remember<number, Statue>()

function statue(s: number): Statue {
  let made = statues.get(s)
  if (made) return made
  if (posed()) {
    // Części z paczki leżą dokładnie tam, gdzie rzeźbione. Zmniejszamy je raz, żeby każda klatka była szybka.
    const cut = (name: string, x: number, y: number): Fired => {
      const source = own(`bog/${name}.png`)!
      const { w, h } = sizeOf(source)!
      const image = Object.assign(document.createElement('canvas'), { width: Math.ceil(w * s), height: Math.ceil(h * s) })
      const c = image.getContext('2d')!
      c.imageSmoothingQuality = 'high'
      c.drawImage(source, 0, 0, w * s, h * s)
      return { image, x, y }
    }
    const [cape, body, head, beard] = [cut('peleryna', -320, 255), cut('cialo', -330, 225), cut('glowa', -140, 14), cut('broda', -70, 185)]
    made = {
      s, cape, body, head, beard,
      hands: [cut('dlon-lewa', -225, 470), cut('dlon-prawa', 35, 470)],
      halo: cut('aureola', 0, 0).image,
      aura: glowAround([cape, body, head], s),
      eyes: cut('oczy', -140, 14),
      blink: own('bog/glowa-mrugniecie.png') && cut('glowa-mrugniecie', -140, 14),
      shout: own('bog/glowa-krzyk.png') && cut('glowa-krzyk', -140, 14)
    }
    if (statues.size > 2) statues.clear()
    statues.set(s, made)
    return made
  }
  const [cape, body, head, beard] = [sculptCape(s), sculptBody(s), sculptHead(s), sculptBeard(s)]
  const hands = [sculptHand(-1, s), sculptHand(1, s)]
  made = { s, cape, body, head, beard, hands, halo: forgeHalo(s), aura: forgeAura([cape, body, head], s) }
  // Przy zmianie wielkości okna nie trzymamy wszystkich poprzednich.
  if (statues.size > 2) statues.clear()
  statues.set(s, made)
  return made
}

/** Pędzel w jednostkach rzeźby, ale zawsze równo do pikseli ekranu. */
function dot(ctx: Ctx, s: number, color: string, x: number, y: number, rx: number, ry = rx): void {
  if (sleek(ctx)) {
    ctx.fillStyle = tint(color)
    ctx.beginPath()
    ctx.ellipse(x * s, y * s, Math.max(0.6, rx * s), Math.max(0.6, ry * s), 0, 0, 7)
    ctx.fill()
    return
  }
  // Bez półcieni: iskra świeci albo gaśnie
  if (ctx.globalAlpha < 0.45) return
  ctx.globalAlpha = 1
  ctx.fillStyle = tint(color)
  const [cx, cy, a, b] = [Math.round(x * s), Math.round(y * s), Math.max(0.5, rx * s), Math.max(0.5, ry * s)]
  for (let j = -Math.ceil(b); j < b; j++) {
    const wide = Math.round(a * Math.sqrt(Math.max(0, 1 - ((j + 0.5) / b) ** 2)))
    if (wide > 0) ctx.fillRect(cx - wide, cy + j, wide * 2, 1)
  }
}

interface Face {
  open: number
  glow: number
  talk: number
  x: number
  y: number
}

function eyes(ctx: Ctx, s: number, { open, glow, talk, x, y }: Face): void {
  for (const m of [-1, 1]) {
    const [ex, ey] = [m * 29 + x * 4, 176 + y * 2]
    ctxAlpha(ctx, 1, () => dot(ctx, s, '#ff8f70', m * 52, 204, 11, 6))
    if (open < 0.3) {
      dot(ctx, s, INK, ex, ey + 4, 13, 2)
      continue
    }
    if (glow) dot(ctx, s, '#d8f6ee', ex, ey, 17, 18)
    // Oczy jak u gruszek z ogrodu, ze spokojnie opuszczoną powieką
    dot(ctx, s, glow ? '#49c3f7' : INK, ex, ey, 11.5, 14)
    if (glow) dot(ctx, s, '#ffffff', ex, ey + 1, 8.5, 11)
    else {
      dot(ctx, s, '#7d4c2e', ex + 1, ey + 8, 7, 4)
      dot(ctx, s, '#ffffff', ex - 4, ey - 1, 3.6, 4)
      dot(ctx, s, '#ffffff', ex + 4, ey + 6, 1.8)
    }
    const lid = Math.round((12 - Math.min(1.1, open) * 6) * s)
    ctx.fillStyle = tint('#ffcb47')
    ctx.fillRect(Math.round((ex - 14) * s), Math.round((ey - 15) * s), Math.round(28 * s), lid)
    ctx.fillStyle = tint(INK)
    ctx.fillRect(Math.round((ex - 13) * s), Math.round((ey - 15) * s) + lid, Math.round(26 * s), Math.max(1, Math.round(2.6 * s)))
  }
  // Uśmieszek, wyżej z jednej strony
  if (talk > 0.05) {
    dot(ctx, s, '#7a2038', 1, 212, 10, 2.5 + talk * 7)
    dot(ctx, s, '#ff8c9b', 1, 214 + talk * 3, 6, 1 + talk * 3)
  } else for (let i = -14; i <= 17; i++) dot(ctx, s, '#6b2a1c', i, 214 - ((i + 6) / 9) ** 2 * (i > -6 ? 1.35 : 2), 1.5)
}

const EARTH = [['#4a9640', '#a9d65c'], ['#c9761d', '#ffcb47'], ['#1f6a78', '#56c2bd']]
const [TREE_W, TREE_H] = [56, 70]
const TREE_FOOT = 51

/** Wyspa pod drzewem ogrodu. */
function island(c: Ctx, theme: number): void {
  const [dark, light] = EARTH[theme]
  if (stamp(c, 'rekwizyty/wyspa.png', 0, 0)) return
  const mid = TREE_W / 2
  for (let dy = 0; dy < 13; dy += PX) {
    const w = 23 * Math.sqrt(1 - dy / 13)
    box(c, INK, mid - w - PX, TREE_FOOT + 2 + dy, w * 2 + PX * 2, PX * 2)
    box(c, '#7d4c2e', mid - w, TREE_FOOT + 2 + dy, w * 2, PX)
    box(c, '#a56c40', mid - w * 0.8, TREE_FOOT + 2 + dy, w * 0.5, PX)
  }
  disc(c, INK, mid, TREE_FOOT + 2, 26, 4.4)
  disc(c, dark, mid, TREE_FOOT + 2, 25.6, 4)
  disc(c, light, mid, TREE_FOOT + 1.4, 24, 2.8)
}

const islands = remember<number, HTMLCanvasElement>()
function islandImage(theme: number, dense: number): HTMLCanvasElement {
  let image = islands.get(theme)
  if (!image) {
    const c = layer(TREE_W, TREE_H, RES, dense)
    island(c, theme)
    islands.set(theme, (image = c.canvas))
  }
  return image
}

const minis = remember<string, HTMLCanvasElement>()

/** Drzewko innego ogrodu na orbicie: ten sam rysunek, od razu narysowany w mniejszym rozmiarze. */
function mini(theme: number, near: boolean, dense: number): HTMLCanvasElement {
  const res = near ? 1.3 : 1.1
  let image = minis.get(theme + '|' + res)
  if (image) return image
  if (dense > 1) {
    const c = layer(MINI_W, MINI_H + 16, res, dense)
    const k = (MINI_W + 2) / TREE_W
    stamp(c, 'rekwizyty/wyspa.png', MINI_W / 2, MINI_H - 2, { px: TREE_W / 2, py: TREE_FOOT + 1, kx: k })
    blit(c, miniAsh(theme, res), 0, 0)
    minis.set(theme + '|' + res, (image = c.canvas))
    return image
  }
  const c = layer(MINI_W, MINI_H + 8, res)
  const [dark, light] = EARTH[theme]
  for (let dy = 0; dy < 8; dy += 1 / res) box(c, '#7d4c2e', MINI_W / 2 - 14 * Math.sqrt(1 - dy / 8), MINI_H - 2 + dy, 28 * Math.sqrt(1 - dy / 8), 1 / res)
  disc(c, dark, MINI_W / 2, MINI_H - 2, 16, 3)
  disc(c, light, MINI_W / 2, MINI_H - 2.5, 14.5, 2)
  blit(c, miniAsh(theme, res), 0, 0)
  minis.set(theme + '|' + res, (image = outlined(c, INK, 1 / res)))
  return image
}

export interface HeavenWorld {
  theme: number
  working: boolean
  asks: boolean
  mission: boolean
}

export type Touched = { kind: 'planet' } | { kind: 'world'; index: number } | { kind: 'god' } | null

function geometry(width: number, height: number) {
  // Skok co 0,05, żeby drobna zmiana okna nie rzeźbiła wszystkiego od nowa.
  const s = Math.max(0.6, Math.min(1.7, Math.floor(Math.min(height / TALL, width / (WIDE - 40)) * 20) / 20))
  return { s, cx: Math.round(width / 2), top: Math.round(height - TALL * s) }
}

/** Miejsca przycisków w pikselach ekranu. */
export function heavenLayout(width: number, height: number) {
  const { s, cx, top } = geometry(width, height)
  const reach = Math.min(318 * s, width / 2 - 38)
  return { cx, planetY: top + PLANET_Y * s, planetW: 136 * s, planetH: 158 * s, labelY: top + 664 * s, left: cx - reach, right: cx + reach, bubbleY: top + 250 * s, headX: cx + 118 * s }
}

const SWAP = 0.7
const ease = (t: number) => 1 - (1 - t) ** 3

/** Gruszko BÓG: ogromna postać z drzewem ogrodu między dłońmi. Osobne płótno ma dwa razy gęstsze piksele niż reszta świata. */
export class HeavenScene extends Scene {
  private readonly front: Ctx
  private list: HeavenWorld[] = []
  private held = 0
  private from: { index: number; theme: number; dir: number; at: number } | null = null
  private busy = false
  private talking = false
  private asking = false
  private tree = layer(TREE_W, TREE_H)
  private t = 0
  private lean = 0
  private push = 0
  private look = { x: 0, y: 0, tx: 0, ty: 0 }
  private over: Touched = null
  private blessed = -99
  private size = { width: 1, height: 1 }

  constructor(back: HTMLCanvasElement, front: HTMLCanvasElement) {
    super(back)
    this.front = pen(front, 1)
  }

  override resize(width: number, height: number): void {
    this.size = { width, height }
    // Rzeźba z kodu ma piksele gry, a obrazki z paczki pełną ostrość ekranu.
    const dense = posed() ? density() : 1
    fit(this.front, width, height, dense)
    if (this.tree.dense !== dense) this.tree = layer(TREE_W, TREE_H, RES, dense)
    super.resize(width, height)
  }

  protected override backdrop(): string {
    return 'bog/niebo.jpg'
  }

  update(list: HeavenWorld[], held: number, busy: boolean, talking: boolean, asking: boolean): void {
    if (held !== this.held && list.length === this.list.length && !this.still) {
      const around = (held - this.held + list.length) % list.length
      this.from = { index: this.held, theme: this.list[this.held]?.theme ?? 0, dir: around <= list.length / 2 ? 1 : -1, at: this.t }
    }
    Object.assign(this, { list, held, busy, talking, asking })
    this.redraw()
  }

  /** Gdzie jest kursor: tam patrzy Gruszko BÓG. */
  point(x: number, y: number): Touched {
    const { s, cx, top } = geometry(this.size.width, this.size.height)
    this.look.tx = Math.max(-1, Math.min(1, (x - cx) / (320 * s)))
    this.look.ty = Math.max(-1, Math.min(1, (y - top - 167 * s) / (330 * s)))
    return (this.over = this.touch(x, y))
  }

  drag(dx: number): void {
    this.push = Math.max(-16, Math.min(16, this.push * 0.6 + dx * 0.5))
    this.redraw()
  }

  /** Błogosławieństwo: fala światła i deszcz złotych gruszek. */
  bless(): void {
    this.blessed = this.t
  }

  /** Czubek barku, na którym siada bożek. Unosi się razem z postacią. */
  shoulder(): { x: number; y: number } {
    const { s, cx, top } = geometry(this.size.width, this.size.height)
    return { x: cx + 192 * s, y: top + (283 + Math.sin(this.t * 0.55) * 5 - Math.sin(this.t * 1.15) * 2) * s }
  }

  touch(x: number, y: number): Touched {
    const { s, cx, top } = geometry(this.size.width, this.size.height)
    const [u, v] = [(x - cx) / s, (y - top) / s]
    if (this.list.length && Math.abs(u) < 68 && Math.abs(v - PLANET_Y) < 82) return { kind: 'planet' }
    for (const place of this.orbit(this.t)) if (Math.hypot(u - place.x, v - place.y) < 34) return { kind: 'world', index: place.index }
    const inside = v > 40 && (v < 290 ? Math.abs(u) < 110 : Math.abs(u) < 250)
    return inside ? { kind: 'god' } : null
  }

  private orbit(t: number): Array<{ index: number; x: number; y: number; near: number }> {
    const others = this.list.map((_, index) => index).filter((index) => index !== this.held)
    return others.map((index, i) => {
      const angle = t * 0.13 + (i / others.length) * Math.PI * 2
      return { index, x: Math.cos(angle) * ORBIT.x, y: ORBIT.y - 130 + Math.sin(angle) * ORBIT.tall - Math.cos(angle * 2) * 20, near: Math.sin(angle) }
    })
  }

  protected draw(t: number): void {
    const step = Math.min(0.1, Math.max(0, t - this.t))
    this.t = t
    this.look.x += (this.look.tx - this.look.x) * Math.min(1, step * 7)
    this.look.y += (this.look.ty - this.look.y) * Math.min(1, step * 7)
    this.push *= 0.94 ** (step * 24)
    this.lean += (this.push - this.lean) * Math.min(1, step * 9)
    this.heavens(t)
    this.figure(t)
  }

  /** Tło: płaskie promienie i gwiazdy. */
  private heavens(t: number): void {
    const { ctx } = this
    const { s, cx, top } = geometry(this.size.width, this.size.height)
    const [x, y, k] = [cx / SCALE, (top + 158 * s) / SCALE, s / SCALE]
    if (own('bog/niebo.jpg')) {
      // Smugi światła przebijają się przez chmury
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      const far = Math.hypot(this.w, this.h)
      const fade = ctx.createRadialGradient(x, y, 0, x, y, far * 0.8)
      for (const [at, alpha] of [[0, 0.1], [0.25, 0.05], [1, 0]]) fade.addColorStop(at, `rgba(255, 196, 120, ${alpha})`)
      ctx.fillStyle = fade
      for (let i = 0; i < 18; i++) {
        const [at, half] = [(i / 18) * Math.PI * 2 + t * 0.02 + noise(i) * 0.3, 0.02 + noise(i + 9) * 0.07 + Math.sin(t * 0.5 + i) * 0.012]
        // Kilka coraz węższych klinów daje miękki brzeg
        for (const k of [1.7, 1.4, 1.1, 0.8, 0.5, 0.25]) {
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x + Math.cos(at - half * k) * far, y + Math.sin(at - half * k) * far)
          ctx.lineTo(x + Math.cos(at + half * k) * far, y + Math.sin(at + half * k) * far)
          ctx.fill()
        }
      }
      ctx.restore()
      return
    }
    // Promienie wiersz po wierszu, żeby brzegi były schodkami, a nie rozmytą linią
    const rays = Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2 + t * 0.03)
    for (let row = 0; row < this.h; row += PX) {
      const dy = row - y || PX / 2
      for (const at of rays) {
        const [a, b] = [at - 0.075, at + 0.075]
        const [up, down] = [Math.sin(a) * dy > 0, Math.sin(b) * dy > 0]
        if (!up && !down) continue
        const far = (angle: number, hit: boolean) => (hit ? (Math.cos(angle) / Math.sin(angle)) * dy : Math.sign(Math.cos(at)) * 9999)
        const [from, to] = [far(a, up), far(b, down)]
        const [left, right] = [Math.max(0, x + Math.min(from, to)), Math.min(this.w, x + Math.max(from, to))]
        if (right > left) box(ctx, '#1f6a78', left, row, right - left, PX)
      }
    }
    for (let i = 0; i < 180; i++) {
      const far = 0.35 + Math.sqrt(noise(i)) * 0.95
      const angle = (i % 2) * Math.PI + far * 4.4 + (noise(i + 0.4) - 0.5) * 1.2 - t * 0.1
      const size = i % 7 ? PX : PX * 2
      box(ctx, ['#ffe391', '#9be3d8', '#ffb893', '#fffaea'][i % 4], x + Math.cos(angle) * far * 420 * k, y + 330 * k + Math.sin(angle) * far * 150 * k, size, size)
    }
  }

  private figure(t: number): void {
    const ctx = this.front
    const view = geometry(this.size.width, this.size.height)
    const [width, height] = [ctx.canvas.width, ctx.canvas.height]
    const dense = ctx.dense ?? 1
    const s = (view.s / GRID) * dense
    const [cx, top] = [Math.round((view.cx / GRID) * dense), Math.round((view.top / GRID) * dense)]
    const made = statue(s)
    const { cape, body, beard, hands, halo, aura } = made
    const px = (v: number) => Math.round(v * s)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.imageSmoothingEnabled = dense > 1
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    const blessing = t - this.blessed
    const grace = blessing < 2.4 ? 1 - blessing / 2.4 : 0
    const swap = this.from ? Math.min(1, (t - this.from.at) / SWAP) : 1
    if (swap >= 1) this.from = null
    const breath = Math.sin(t * 1.15)
    const float = Math.sin(t * 0.55) * 5
    ctx.translate(cx, top + px(float))

    // Aura: twardy obrys w paskach, które falują coraz mocniej ku górze
    const ring = 6 * dense
    for (let j = 0; j < aura.height; j += ring) {
      const wave = Math.sin((j / s) * 0.045 + t * 4) * 3 * dense * (1 - j / aura.height) * (this.busy || grace ? 2 : 1)
      ctx.drawImage(aura, 0, j, aura.width, ring, Math.round(-aura.width / 2 + wave), px(-30) + j, aura.width, ring)
    }

    const places = this.orbit(t)
    for (const place of places) if (place.near < 0) this.satellite(ctx, s, place, t)

    // Tarcza słoneczna obraca się za głową
    ctx.save()
    ctx.translate(px(this.look.x * 3), px(158 - breath * 2))
    ctx.rotate(t * (this.busy ? 0.22 : 0.07))
    ctx.drawImage(halo, -halo.width / 2, -halo.height / 2)
    ctx.restore()

    // Peleryna i szata falują od dołu, a pierś unosi się z oddechem
    const strips = (part: Fired, image: HTMLCanvasElement, sway: number, lift: number) => {
      const tall = 4 * dense
      for (let j = 0; j < image.height; j += tall) {
        const y = part.y + j / s
        const loose = Math.max(0, (y - 560) / 210)
        const dx = Math.sin(t * 1.3 + y * 0.022) * sway * loose
        const dy = -breath * lift * Math.max(0, Math.min(1, (520 - y) / 200))
        // Zakładka na dwa piksele zakrywa szpary, gdy paski się rozsuwają.
        const deep = Math.min(tall + 2, image.height - j)
        ctx.drawImage(image, 0, j, image.width, deep, px(part.x + dx), px(part.y) + j + px(dy), image.width, deep)
      }
    }
    strips(cape, cape.image, 16, 2)
    for (let i = 0; i < 46; i++) {
      const [x, y] = [(noise(i + 60) - 0.5) * 520, 420 + noise(i + 90) * 300]
      if (Math.abs(x) < 130 + (y - 420) * 0.35 || Math.abs(x) > 185 + (y - 420) * 0.3) continue
      ctxAlpha(ctx, 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i)), () => dot(ctx, s, i % 3 ? '#ffffff' : '#ffe27a', x, y, 1.3))
    }
    strips(body, body.image, 7, 3)

    // Głowa zwraca się za kursorem, broda i twarz trochę mocniej niż włosy
    const nod = { x: this.look.x * 5, y: this.look.y * 3 - breath * 3 }
    const blink = t % 5.2 < 0.16 || (t % 11.7 > 0.4 && t % 11.7 < 0.52) ? 0.1 : 1
    const glow = this.busy ? 0.85 + 0.15 * Math.sin(t * 5) : grace
    const shut = made.blink && blink < 0.3 && !grace
    const head = shut ? made.blink! : made.shout && ((this.talking && Math.sin(t * 13) > -0.1) || grace > 0.3) ? made.shout : made.head
    if (made.eyes && !shut) {
      // Gałki pod głową wodzą za kursorem. Ciemne tło zakrywa prześwit w oczodołach.
      for (const m of [-1, 1]) dot(ctx, s, '#3a2117', m * 29 + nod.x, 176 + nod.y, 17, 12)
      ctx.drawImage(made.eyes.image, px(made.eyes.x + nod.x + this.look.x * 5), px(made.eyes.y + nod.y + this.look.y * 3))
    }
    ctx.drawImage(head.image, px(head.x + nod.x), px(head.y + nod.y))
    const slice = 3 * dense
    for (let j = 0; j < beard.image.height; j += slice) {
      const down = j / beard.image.height
      const dx = nod.x * (1 + 0.25 * (1 - down)) + Math.sin(t * 1.2 + down * 3.4) * 7 * down * down
      const deep = Math.min(slice, beard.image.height - j)
      ctx.drawImage(beard.image, 0, j, beard.image.width, deep, px(beard.x + dx), px(beard.y + nod.y) + j, beard.image.width, deep)
    }
    ctx.save()
    ctx.translate(px(nod.x * 1.25), px(nod.y))
    if (made.eyes) {
      // Przy pracy i błogosławieństwie z oczu bije światło
      if (glow && !shut) for (const m of [-1, 1]) for (const r of [16, 46]) gleam(ctx, '255, 190, 90', px(m * 29 + this.look.x * 4), px(176 + this.look.y * 2), r * s * glow)
    } else eyes(ctx, s, { open: grace ? 1.1 : blink, glow, talk: this.talking ? Math.abs(Math.sin(t * 8.5)) : grace * 0.5, x: this.look.x, y: this.look.y })
    ctx.restore()

    this.planet(ctx, s, t, swap)
    // Dłonie krążą wokół drzewa, a przy zmianie projektu popychają ją dalej
    const flick = this.from ? Math.sin(swap * Math.PI) * this.from.dir : 0
    hands.forEach((hand, i) => {
      const m = i ? 1 : -1
      ctx.save()
      ctx.translate(px(m * WRIST[0]), px(WRIST[1]))
      ctx.rotate(m * (Math.sin(t * 1.4 + i * 1.9) * 0.05) - flick * 0.2)
      ctx.translate(px(-m * WRIST[0]), px(-WRIST[1]))
      ctx.drawImage(hand.image, px(hand.x), px(hand.y))
      ctx.restore()
    })
    this.power(ctx, s, t)
    for (const place of places) if (place.near >= 0) this.satellite(ctx, s, place, t)
    if (this.asking) this.mark(ctx, s, 88 + nod.x, 96 + Math.abs(Math.sin(t * 4)) * -5, '!')

    // Złoty pył unosi się z całej postaci
    for (let i = 0; i < 90; i++) {
      const life = (t * (0.06 + noise(i) * 0.09) + noise(i + 30)) % 1
      const x = (noise(i + 11) - 0.5) * 640 + Math.sin(t + i) * 12
      ctxAlpha(ctx, Math.sin(life * Math.PI) * 0.9, () => dot(ctx, s, i % 4 ? '#ffe27a' : '#ffffff', x, 740 - life * 720, 1.3))
    }
    if (grace) {
      for (let ring = 0; ring < 3; ring++) {
        const r = (blessing - ring * 0.18) * 520
        if (r < 0) continue
        ctx.fillStyle = tint(ring % 2 ? '#ffffff' : '#ffe27a')
        if (dense > 1) {
          ctx.strokeStyle = ctx.fillStyle
          ctx.lineWidth = 2 * dense
          ctxAlpha(ctx, grace * 0.6, () => {
            ctx.beginPath()
            ctx.arc(0, px(200), r * s, 0, 7)
            ctx.stroke()
          })
        } else for (let a = 0; a < Math.PI * 2; a += 0.008) ctx.fillRect(px(Math.cos(a) * r), px(200 + Math.sin(a) * r), 2, 2)
      }
      for (let i = 0; i < 34; i++) {
        const x = (noise(i + this.blessed) - 0.5) * 900
        const y = -80 + (blessing - noise(i + 4) * 0.7) * 520
        ctxAlpha(ctx, Math.min(1, grace * 2), () => {
          if (stamp(ctx, `rekwizyty/owoc-${(i % 4) + 1}.png`, px(x), px(y), { px: 5, py: 7, kx: 2.6 * s, turn: t * (1 + noise(i)) + i })) return
          dot(ctx, s, '#8a4a0e', x, y, 7, 8)
          dot(ctx, s, '#ffcf47', x, y + 1, 5.6, 6.4)
          dot(ctx, s, '#ffcf47', x, y - 6, 3.2, 4.5)
          dot(ctx, s, '#fffbd8', x - 2, y, 1.4, 2)
          dot(ctx, s, '#46a851', x + 3, y - 12, 3, 1.4)
        })
      }
    }
    ctx.globalAlpha = 1
    // Chmury u stóp
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    const cloud = own('bog/chmury.png')
    if (cloud) {
      for (const [row, tall] of [[0, 150], [1, 105]]) {
        const [high, wide] = [px(tall), (px(tall) * cloud.width) / cloud.height]
        const from = ((t * (row ? 14 : 7) * dense + row * wide * 0.4) % wide) - wide
        for (let x = from; x < width; x += wide) ctx.drawImage(cloud, x, height - high * 0.8, wide + 1, high)
      }
      return
    }
    for (const [row, color] of [[0, '#56c2bd'], [1, '#d8f6ee'], [2, '#fffaea']] as const) {
      for (let i = 0; i < 9; i++) {
        const x = (((noise(i + row * 13) + t * 0.006 * (row + 1)) % 1.2) - 0.1) * width
        dot(ctx, 1, color, x, height + 14 - row * 4, 60 + noise(i) * 34, 28 - row * 6 + Math.sin(t + i) * 2)
      }
    }
  }

  private planet(ctx: Ctx, s: number, t: number, swap: number): void {
    const px = (v: number) => Math.round(v * s)
    const now = this.list[this.held]
    if (!now) return
    const hot = this.over?.kind === 'planet'
    const image = (theme: number) => {
      const { tree } = this
      const mood = Math.abs(this.lean) > 2.5 ? 'laugh' : hot ? 'talk' : 'idle'
      tree.clearRect(0, 0, TREE_W, TREE_H)
      blit(tree, islandImage(theme, tree.dense ?? 1), 0, 0)
      blit(tree, miniAsh(theme), TREE_W / 2 - MINI_W / 2, TREE_FOOT - MINI_H + 3)
      // Mruga i śmieje się tak jak w ogrodzie
      if (!skin()?.images[treeFile('maly.png')] && (mood !== 'idle' || t % 4.3 < 0.15)) for (const side of [-1, 1]) {
        const [ex, ey] = [TREE_W / 2 + side * MINI_EYES.side, TREE_FOOT - MINI_H + 3 + MINI_EYES.y]
        disc(tree, '#a56c40', ex, ey, 2, 1.6)
        line(tree, INK, ex - 1.6, ey + PX, ex - PX / 2, ey - PX * 2, PX)
        line(tree, INK, ex - PX / 2, ey - PX * 2, ex + 1.2, ey + PX, PX)
      }
      return tree.canvas
    }
    const paint = (theme: number, x: number) => {
      const y = PLANET_Y + Math.sin(t * 1.3) * 4
      const picture = image(theme)
      const dense = ctx.dense ?? 1
      const step = 2 * dense
      const foot = Math.round((TREE_FOOT + 3) * RES) * dense
      ctx.save()
      ctx.translate(px(x), px(y + 54))
      // Potrząśnięte drzewo kołysze się od korony, wyspa zostaje w dłoniach
      for (let j = 0; j < picture.height; j += step) {
        const sway = Math.round(-this.lean * 0.018 * (j - foot))
        ctx.drawImage(picture, 0, j, picture.width, step, Math.round(-picture.width / 2) + (j < foot ? sway : 0), j - foot, picture.width, step)
      }
      ctx.restore()
    }
    if (this.from) {
      const at = ease(swap)
      // Stare drzewo odjeżdża za dłoń, nowe wjeżdża z drugiej strony
      if (at < 0.5) paint(this.from.theme, -this.from.dir * at * 300)
      else paint(now.theme, this.from.dir * (1 - at) * 300)
    } else paint(now.theme, 0)
    // Dwa pierścienie światła krążą wokół drzewa
    for (let ring = 0; ring < 2; ring++) {
      for (let i = 0; i < 46; i++) {
        const a = t * (ring ? -1.1 : 0.9) + i * 0.055
        const depth = Math.sin(a)
        if (depth < 0 && Math.abs(Math.cos(a)) < 0.72) continue
        const tilt = ring ? 0.32 : -0.32
        const [x, y] = [Math.cos(a) * 88, depth * 20]
        ctxAlpha(ctx, i / 46, () => dot(ctx, s, ring ? '#ffffff' : '#ffe27a', x, PLANET_Y + 12 + y + x * tilt, i > 40 ? 2.2 : 1.1))
      }
    }
    if (now.asks) this.mark(ctx, s, 58, PLANET_Y - 76 - Math.abs(Math.sin(t * 4)) * 6, '!')
    else if (now.working) this.mark(ctx, s, 58, PLANET_Y - 76 - Math.abs(Math.sin(t * 3)) * 3, '♪')
  }

  /** Iskry z palców, a podczas pracy pioruny do drzewa i do światów z rozkazem. */
  private power(ctx: Ctx, s: number, t: number): void {
    for (let i = 0; i < 40; i++) {
      const m = i % 2 ? 1 : -1
      const life = (t * 0.7 + noise(i)) % 1
      const from = [m * (66 + noise(i + 5) * 34), 520 + noise(i + 8) * 100]
      ctxAlpha(ctx, 1 - life, () => dot(ctx, s, i % 3 ? '#ffe88a' : '#ffffff', from[0] * (1 - life * 0.7), from[1] + (PLANET_Y - from[1]) * life + Math.sin(life * 6 + i) * 5, 1.6))
    }
    const bolt = (ax: number, ay: number, bx: number, by: number, seed: number) => {
      let [x, y] = [ax, ay]
      if (sleek(ctx)) {
        // Jedna łamana: szeroka łuna, a w niej cienki, biały rdzeń
        ctx.save()
        ctx.globalCompositeOperation = 'lighter'
        ctx.lineJoin = 'round'
        ctx.beginPath()
        ctx.moveTo(ax * s, ay * s)
        for (let n = 1; n <= 14; n++) {
          const shake = n < 14 ? 20 : 0
          ctx.lineTo((ax + ((bx - ax) * n) / 14 + (noise(seed + n) - 0.5) * shake) * s, (ay + ((by - ay) * n) / 14 + (noise(seed + n + 40) - 0.5) * shake) * s)
        }
        for (const [wide, color] of [[13, 'rgba(70, 120, 220, 0.16)'], [6, 'rgba(110, 170, 255, 0.35)'], [1.6, '#eaf6ff']] as const) {
          ctx.strokeStyle = color
          ctx.lineWidth = wide * s
          ctx.stroke()
        }
        ctx.restore()
        return
      }
      for (let n = 1; n <= 9; n++) {
        const at = n / 9
        const shake = n < 9 ? 20 : 0
        const [nx, ny] = [ax + (bx - ax) * at + (noise(seed + n) - 0.5) * shake, ay + (by - ay) * at + (noise(seed + n + 40) - 0.5) * shake]
        for (const [color, size] of [['#6fd8ff', 2.4], ['#ffffff', 1]] as const) for (let q = 0; q <= 8; q++) dot(ctx, s, color, x + ((nx - x) * q) / 8, y + ((ny - y) * q) / 8, size)
        ;[x, y] = [nx, ny]
      }
    }
    const beat = Math.floor(t * 9)
    if (this.busy && beat % 4 < 2) for (const m of [-1, 1]) bolt(m * 66, 548 + noise(beat) * 60, m * 34, PLANET_Y + (noise(beat + 3) - 0.5) * 70, beat * 3 + m)
    for (const place of this.orbit(t)) if (this.list[place.index].mission && (beat + place.index) % 5 < 2) bolt(Math.sign(place.x) * 118, 545, place.x, place.y, beat + place.index)
  }

  private satellite(ctx: Ctx, s: number, place: { index: number; x: number; y: number; near: number }, t: number): void {
    const item = this.list[place.index]
    const over = this.over?.kind === 'world' && this.over.index === place.index
    const image = mini(item.theme, place.near >= 0, ctx.dense ?? 1)
    ctx.drawImage(image, Math.round(place.x * s - image.width / 2), Math.round(place.y * s - image.height / 2) - (over ? 4 * (ctx.dense ?? 1) : 0))
    if (item.asks) this.mark(ctx, s, place.x + 14, place.y - 36 - Math.abs(Math.sin(t * 4)) * 5, '!')
    else if (item.working) this.mark(ctx, s, place.x + 14, place.y - 36, '♪')
  }

  private mark(ctx: Ctx, s: number, x: number, y: number, icon: string): void {
    ctx.save()
    ctx.translate(Math.round(x * s), Math.round(y * s))
    ctx.scale(FINE * (ctx.dense ?? 1), FINE * (ctx.dense ?? 1))
    ctx.res = FINE
    emote(ctx, icon, 0, 0)
    ctx.res = 1
    ctx.restore()
  }
}
