import { THEMES } from './backdrop'
import { art, blit, box, disc, INK, layer, line, mix, noise, outlined, type Ctx, PX, RES } from './pixel'
import { dryLeaf, gleam, sleek } from './prop'
import { treeFile } from '../../../shared/packs'
import { remember, skin } from './skin'

/** Jesion: stare, mądre drzewo świata z twarzą wyrzeźbioną w korze. Od najciemniejszego do najjaśniejszego liścia. */
const LEAVES = [
  ['#1f4a33', '#2f6b38', '#4a9640', '#76bd4a', '#a9d65c'],
  ['#7d4c2e', '#c9761d', '#f0a52c', '#ffcb47', '#ffe391'],
  ['#113240', '#17495a', '#1f6a78', '#2e949b', '#56c2bd']
]
/** Mech na brwiach i brodzie. */
const MOSS = [
  ['#2f6b38', '#76bd4a', '#a9d65c', '#dff0a0'],
  ['#7d4c2e', '#e6c48a', '#f6deb0', '#fdf0d0'],
  ['#1f6a78', '#56c2bd', '#9be3d8', '#d8f6ee']
]
const BARK = ['#3a2117', '#5a3422', '#7d4c2e', '#a56c40', '#cc9558']
const RUNES = [
  ['x...x', 'x.x.x', '.xxx.', '..x..', '..x..', '..x..'],
  ['..x..', '.x.x.', 'x...x', '.x.x.', '..x..', '.x.x.'],
  ['x....', 'xxx..', 'x..x.', 'xxx..', 'x.x..', 'x..x.'],
  ['..x..', '.xxx.', 'x.x.x', '..x..', '..x..', '..x..']
]
const W = 200
const H = 140
const CX = W / 2
const FOOT = H - 16
/** Linia oczu nad ziemią. */
const EYES = 36

export type AshMood = 'idle' | 'talk' | 'laugh' | 'dance' | 'yawn' | 'think'

interface Parts {
  ground: HTMLCanvasElement
  trunk: HTMLCanvasElement
  back: HTMLCanvasElement
  front: HTMLCanvasElement
  beard: HTMLCanvasElement
}
const parts = remember<number, Parts>()

/** Kępa liści: ciemny spód, jasny wierzch od strony słońca i postrzępiony brzeg. */
export function foliage(c: Ctx, x: number, y: number, rx: number, ry: number, tones: string[], seed: number, leaf = 1): void {
  const px = 1 / (c.res ?? RES)
  disc(c, tones[0], x, y, rx * 0.94, ry * 0.94)
  const count = Math.round((rx * ry * 4.2) / leaf ** 2)
  for (let i = 0; i < count; i++) {
    const [angle, far] = [noise(i + seed) * Math.PI * 2, Math.sqrt(noise(i + seed + 0.37)) * 1.03]
    const [a, b] = [Math.cos(angle) * far, Math.sin(angle) * far]
    const light = -0.42 * a - 0.62 * b + 0.55 * Math.sqrt(Math.max(0, 1 - far * far)) + (noise(i * 1.3 + seed) - 0.5) * 0.34
    const color = tones[light > 0.86 ? 4 : light > 0.6 ? 3 : light > 0.22 ? 2 : light > -0.2 ? 1 : 0]
    const [lx, ly, side] = [x + a * rx, y + b * ry, i % 2 ? 1 : -1]
    // Listek: trzy schodki w dół, raz w lewo, raz w prawo
    box(c, color, lx - leaf, ly, 1.8 * leaf, px)
    box(c, color, lx - leaf + side * px, ly + px, 1.8 * leaf, px)
    box(c, color, lx - leaf * 0.5 + side * px * 2, ly + px * 2, 0.9 * leaf, px)
  }
}

function crown(clumps: number[][], tones: string[], seed: number): HTMLCanvasElement {
  const c = layer(W, 100)
  clumps.forEach(([x, up, rx, ry], i) => foliage(c, CX + x, 100 - up, rx, ry, tones, seed + i * 37))
  return outlined(c, mix(tones[0], INK, 0.55), PX)
}

/** Połowa szerokości pnia. Lewa i prawa strona trochę się różnią, bo to stare drzewo. */
const girth = (up: number, side: number) =>
  19.5 + 9 * Math.exp(-up / 8) + Math.max(0, up - 46) ** 1.5 * 0.1 + Math.sin(up * 0.17 + side) * 1.1 + Math.sin(up * 0.41 + side * 2) * 0.5

const hill = (dx: number, dy: number, x: number, y: number, sx: number, sy: number) => Math.exp(-(((dx - x) / sx) ** 2) - ((dy - y) / sy) ** 2)

/** Wypukłość pnia w danym miejscu. Rysy twarzy są jego częścią, a nie naklejką. */
function relief(x: number, up: number): number {
  const wide = girth(up, x < 0 ? -1 : 1)
  const u = Math.max(-0.99, Math.min(0.99, x / wide))
  const [dx, dy] = [Math.abs(x), EYES - up]
  const face = Math.exp(-((x / 14) ** 4) - ((dy - 4) / 15) ** 4)
  // Bruzdy kory płyną w dół i omijają twarz
  const flow = u * 15 + Math.sin(up * 0.13 + u * 3) * 1.3 + Math.sin(up * 0.31) * 0.35
  let z = wide * 0.62 * Math.sqrt(1 - u * u) + (Math.abs(Math.sin(flow)) * 1.7 - 0.8) * (1 - face * 0.88)
  z += 3 * hill(dx, dy, 7, -5.2, 6, 2.2) // łuki brwiowe
  z -= 3.4 * hill(dx, dy, 7, 0, 4.6, 3)
  z += 3.2 * hill(dx, dy, 10, 7, 4.2, 3.4) // policzki
  z += 3.4 * hill(dx, dy, 0, 2, 2.4, 6.5) // nos
  z += 4 * hill(dx, dy, 0, 8, 3.6, 2.8)
  z += 1.6 * hill(dx, dy, 3.4, 8.8, 1.7, 1.6)
  z -= 0.7 * hill(dx, dy, 5, -10, 9, 0.8) + 0.7 * hill(dx, dy, 4, -13, 8, 0.8) // zmarszczki na czole
  return z
}

/** Korzenie: skąd wychodzą z pnia, dokąd sięgają, jak nisko schodzą i jak są grube. */
const ROOTS = [[-17, -60, 0, 7], [17, 59, 1, 7], [-17, -45, 6, 7], [17, 45, 7, 7], [-9, -25, 10, 6.5], [10, 28, 10, 6.5], [1, 3, 9, 6]]
/** Najniżej, dokąd sięgają korzenie. */
const DEEP = 14

interface Joint {
  x: number
  up: number
  size: number
  z: number
}

/** Każdy korzeń zaczyna się wysoko w pniu, spływa po nim i dopiero przy ziemi skręca na bok. */
const joints: Joint[][] = ROOTS.map(([from, end, drop, thick]) =>
  Array.from({ length: 61 }, (_, i) => {
    const p = i / 60
    return {
      x: from + (end - from) * p ** 1.45 + Math.sin(p * 7 + end) * 0.9 * p,
      up: 25 * (1 - p) ** 2.2 - drop * p ** 1.2,
      size: thick * (1 - p) ** 0.6 * (0.25 + 0.75 * Math.min(1, p * 2.6)) + 0.5,
      z: 12.5 * (1 - p) ** 1.3 + 1
    }
  })
)

/** Wypukłość całej bryły: pień i korzenie zlewają się bez szwu. Zwraca null tam, gdzie drzewa nie ma. */
function shape(x: number, up: number): number | null {
  const wide = girth(up, x < 0 ? -1 : 1)
  // Dół pnia zanika między korzeniami, więc nigdzie nie ma prostej krawędzi
  let z = Math.abs(x) < wide && up > 2 ? relief(x, up) - Math.max(0, 9 - up) ** 2 * 0.16 : null
  if (up > 28) return z
  for (const root of joints) {
    let near = 1
    let best: Joint | null = null
    for (const joint of root) {
      const far = Math.hypot(x - joint.x, up - joint.up) / joint.size
      if (far < near) [near, best] = [far, joint]
    }
    if (!best) continue
    const across = ((x - best.x) * 0.7 + (up - best.up)) / best.size
    const top = best.z + best.size * (Math.sqrt(1 - near * near) - 0.35) + Math.sin(across * 5) * 0.35
    // Miękkie łączenie wypukłości
    z = z === null ? top : Math.max(z, top) + Math.max(0, 2.6 - Math.abs(z - top)) ** 2 / 10.4
  }
  return z
}

/** Rzeźbi drzewo światłem z lewej góry, w pięciu odcieniach kory. */
function carve(c: Ctx): void {
  const [cols, rows] = [Math.round(W / PX), Math.round((74 + DEEP) / PX)]
  const grid = new Float32Array(cols * rows).fill(NaN)
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) grid[j * cols + i] = shape(i * PX - CX, 74 - j * PX) ?? NaN
  const read = (i: number, j: number, other: number) => {
    const z = i < 0 || i >= cols || j < 0 || j >= rows ? NaN : grid[j * cols + i]
    return Number.isNaN(z) ? other : z
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const z = grid[j * cols + i]
      if (Number.isNaN(z)) continue
      const sx = (read(i + 1, j, z) - read(i - 1, j, z)) / (PX * 2)
      const sy = (read(i, j + 1, z) - read(i, j - 1, z)) / (PX * 2)
      const up = 74 - j * PX
      const shade = (sx * 0.5 + sy * 0.62 + 0.62) / Math.hypot(sx, sy, 1) - Math.max(0, up - 50) * 0.03
      box(c, BARK[shade > 0.86 ? 4 : shade > 0.56 ? 3 : shade > 0.16 ? 2 : shade > -0.28 ? 1 : 0], i * PX, FOOT - up, PX, PX)
    }
  }
}

/** Konar: zwężająca się, zaokrąglona gałąź. */
function limb(c: Ctx, at: (p: number) => [number, number, number]): void {
  for (const [color, dx, dy, thick] of [[BARK[1], 0, 0, 1], [BARK[2], -0.3, -0.18, 0.78], [BARK[3], -0.35, -0.42, 0.45], [BARK[4], -0.3, -0.62, 0.14]] as const) {
    for (let i = 0; i <= 90; i++) {
      const [x, y, size] = at(i / 90)
      if (size * thick > 0.3) disc(c, color, x + dx * size, y + dy * size, size * thick)
    }
  }
}

function build(theme: number): Parts {
  let made = parts.get(theme)
  if (made) return made
  const leaves = LEAVES[theme]
  const moss = MOSS[theme]
  const { grass } = THEMES[theme]
  const t = layer(W, H)
  for (const [x, up, size] of [[-60, 62, 6.5], [59, 63, 6.5], [-32, 72, 6], [31, 73, 6]]) {
    limb(t, (p) => [CX + Math.sign(x) * 10 + (x - Math.sign(x) * 10) * p, FOOT - 52 - (up - 52) * p ** 0.7 + Math.sin(p * 6 + x) * 1.2, size * (1 - p * 0.55)])
  }
  carve(t)
  // Mech na korzeniach i na zgrubieniach pnia
  for (const [x, up, rx, ry] of [[-33, 5, 4.5, 1.6], [36, 4.5, 5, 1.6], [-19, 21, 2.4, 3.6], [20, 17, 2.2, 3.2], [20, 50, 2.6, 5]]) foliage(t, CX + x, FOOT - up, rx, ry, leaves, x + 300, 0.7)

  const g = layer(W, 44)
  g.globalAlpha = 0.5
  disc(g, grass[1], CX, 22, 86, 15)
  g.globalAlpha = 1
  disc(g, grass[1], CX, 22, 68, 11)
  // Kwiatki między korzeniami
  for (const [x, y] of [[-49, 28], [-34, 33], [-12, 35], [14, 36], [36, 34], [51, 28]]) {
    for (const [dx, dy] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) box(g, '#fffaea', CX + x + dx, y + dy, 0.8, 0.8)
    box(g, '#ffcb47', CX + x, y, 0.8, 0.8)
  }

  // Broda z mchu: długie pasma, każde kończy się w innym miejscu
  const b = layer(30, 30)
  for (let x = -11; x < 11; x += PX) {
    const lock = Math.sin(x * 1.45 + 0.6)
    const long = 23 * Math.max(0, 1 - (x / 11.4) ** 2) ** 0.62 - Math.abs(lock) * 2.2
    for (let y = 0; y < long; y += PX) {
      const v = Math.sin(x * 1.45 + 0.6 + Math.sin(y * 0.28) * 0.5) - x * 0.035
      box(b, moss[v > 0.72 ? 3 : v > 0 ? 2 : v > -0.8 ? 1 : 0], 15 + x * (1 - y * 0.012), 1 + y, PX, PX)
    }
  }

  const back = [[-74, 62, 14, 11], [73, 63, 14, 11], [-58, 74, 18, 14], [57, 75, 18, 14], [-36, 84, 20, 14], [36, 85, 20, 14], [0, 86, 24, 13], [-24, 68, 18, 11], [24, 68, 18, 11], [0, 66, 18, 10]]
  const front = [[-81, 50, 9, 8], [80, 52, 9, 8], [-66, 55, 13, 10], [66, 56, 13, 10], [-46, 58, 13, 9], [47, 59, 13, 9], [-52, 69, 15, 11], [50, 70, 15, 11], [-29, 61, 12, 8], [29, 62, 12, 8], [-26, 75, 17, 12], [27, 76, 17, 12], [-9, 66, 13, 7], [11, 66, 13, 7], [1, 80, 19, 12]]
  made = {
    ground: g.canvas,
    trunk: outlined(t, INK, PX),
    beard: outlined(b, mix(moss[0], INK, 0.6), PX),
    back: crown(back, [leaves[0], leaves[0], leaves[1], leaves[1], leaves[2]], 10),
    front: crown(front, leaves, 500)
  }
  parts.set(theme, made)
  return made
}

export interface AshPose {
  mood: AshMood
  /** Światło w oczach drzewa z paczki, od 0 do 1. */
  glow?: { color: string; power: number } | null
  blink: boolean
  lookX: number
  lookY: number
  still: boolean
  /** Pod drzewem leży śnieg. */
  snow?: boolean
}

/** x: środek pnia, foot: poziom ziemi. Oczy są 36 jednostek nad ziemią. */
export function drawAsh(ctx: Ctx, x: number, foot: number, t: number, theme: number, pose: AshPose): void {
  const { mood } = pose
  const own = skin()?.images
  const tree = own?.[treeFile('drzewo.png')]
  if (own && tree) {
    // Drzewo z paczki jest jednym obrazkiem: oczy chodzą za kursorem pod korą, a pień ledwo widocznie oddycha.
    const eyeballs = own[treeFile('oczy.png')]
    const open = mood === 'talk' || mood === 'laugh' || mood === 'yawn'
    const face = open ? own[treeFile('drzewo-krzyk.png')] : pose.blink ? own[treeFile('drzewo-mrugniecie.png')] : tree
    ctx.save()
    ctx.translate(x, foot)
    ctx.scale(1, 1 + Math.sin(t * 1.1) * 0.004)
    if (eyeballs) blit(ctx, eyeballs, -CX + pose.lookX * 1.4, -FOOT + pose.lookY)
    if (eyeballs && pose.glow) {
      // Pod korą, więc widać je tylko w dziurach na oczy
      ctx.globalAlpha = pose.glow.power * (0.8 + Math.sin(t * 5) * 0.2)
      gleam(ctx, pose.glow.color, 0, -EYES, 20, 12, 'source-over')
      ctx.globalAlpha = 1
    }
    blit(ctx, face ?? tree, -CX, -FOOT)
    ctx.restore()
    return
  }
  const { ground, trunk, back, front, beard } = build(theme)
  const wind = Math.sin(t * 0.7) * 0.8 + (mood === 'dance' ? Math.sin(t * 3.2) * 2 : 0)
  const chuckle = mood === 'laugh' ? Math.sin(t * 16) * 0.4 : 0
  const top = foot - 100

  if (pose.snow) {
    disc(ctx, '#57aee0', x, foot + 2, 70, 11)
    disc(ctx, '#8fd6f2', x, foot + 1, 66, 9)
  } else blit(ctx, ground, x - CX, foot - 20)
  blit(ctx, back, x - CX - wind * 0.6, top + 1)
  blit(ctx, trunk, x - CX, foot - FOOT)
  drawFace(ctx, x, foot - EYES, t, theme, pose, beard, chuckle)
  drawVines(ctx, x + wind, foot, t, theme)
  blit(ctx, front, x - CX + wind, top + Math.sin(t * 0.6) * 0.5)
  drawPears(ctx, x + wind, foot, t)
  drawMagic(ctx, x, foot, t, theme)
  if (mood === 'think') drawRunes(ctx, x, foot, t, theme)
}

/** Gdy Jesion myśli, runy krążą nad jego głową. */
function drawRunes(ctx: Ctx, x: number, foot: number, t: number, theme: number): void {
  const color = ['#fffaea', '#fffaea', '#ffe391'][theme]
  for (let i = 0; i < 6; i++) {
    const angle = t * 1.2 + (i * Math.PI) / 3
    ctx.globalAlpha = 0.55 + Math.sin(angle) * 0.4
    art(ctx, RUNES[i % 4], { x: color }, x - 2 + Math.cos(angle) * 40, foot - 70 + Math.sin(angle) * 8)
  }
  ctx.globalAlpha = 1
}

/** Świetliki i pojedyncze liście, które powoli opadają. */
function drawMagic(ctx: Ctx, x: number, foot: number, t: number, theme: number): void {
  for (let i = 0; i < 9; i++) {
    if (Math.sin(t * 1.7 + i * 2.1) < -0.2) continue
    const [fx, fy] = [x + (noise(i + 40) - 0.5) * 120 + Math.sin(t * 0.5 + i) * 6, foot - 6 - noise(i + 60) * 44 + Math.sin(t * 0.8 + i * 1.7) * 4]
    box(ctx, '#ffe391', fx - PX, fy, PX * 4, PX * 2)
    box(ctx, '#ffe391', fx, fy - PX, PX * 2, PX * 4)
    box(ctx, '#fffaea', fx, fy, PX * 2, PX * 2)
  }
  for (let i = 0; i < 5; i++) {
    const life = (t * 0.09 + noise(i + 7)) % 1
    const [lx, ly] = [x + (noise(i + 80) - 0.5) * 130 + Math.sin(life * 14 + i) * 5, foot - 52 + life * 54]
    if (sleek(ctx)) {
      dryLeaf(ctx, i, lx, ly, life * 14 + i)
      continue
    }
    box(ctx, LEAVES[theme][3], lx, ly, 1.6, 0.8)
    box(ctx, LEAVES[theme][2], lx + 0.4, ly + 0.8, 1.6, PX)
  }
}

function drawFace(ctx: Ctx, x: number, y: number, t: number, theme: number, pose: AshPose, beard: HTMLCanvasElement, chuckle: number): void {
  const { mood, blink, lookX, lookY } = pose
  const moss = MOSS[theme]
  const happy = mood === 'laugh' || mood === 'dance'
  const shut = blink || mood === 'yawn'
  for (const side of [-1, 1]) {
    const ex = x + side * 7
    if (happy || shut) {
      // Zamknięte powieki: łuk w górę, gdy się cieszy, w dół, gdy odpoczywa
      for (let dx = -3.6; dx <= 3.6; dx += PX) box(ctx, INK, ex + dx, y + 0.6 + (happy ? 1 : -1) * ((dx / 3.6) ** 2 * 1.8 - 0.9), PX, PX * 2)
    } else {
      // Spokojne, bursztynowe oczy pod ciężką powieką
      disc(ctx, INK, ex, y, 4.2, 3)
      disc(ctx, '#fdf0d0', ex, y + 0.2, 3.6, 2.4)
      const [px, py] = mood === 'think' ? [0.8, -0.5] : [lookX * 1.2, lookY * 0.5]
      disc(ctx, '#c9761d', ex + px, y + 0.2 + py, 2.1, 2.1)
      disc(ctx, INK, ex + px, y + 0.2 + py, 1.2, 1.4)
      box(ctx, '#fffaea', ex + px - 1.2, y - 0.8 + py, 0.8, 0.8)
      for (let dy = -3; dy < -1.6; dy += PX) {
        const half = 4.4 * Math.sqrt(Math.max(0, 1 - (dy / 3.2) ** 2))
        box(ctx, dy > -2.1 ? INK : BARK[3], ex - half, y + dy, half * 2, PX)
      }
    }
    // Krzaczaste brwi z mchu, na zewnątrz łagodnie opadają
    const lift = mood === 'talk' ? Math.sin(t * 4) * 0.5 + 0.3 : mood === 'think' && side > 0 ? 1.4 : happy ? 1 : 0
    for (const [grow, dy] of [[PX, 0], [0, 0]] as const) {
      for (let i = 0; i <= 10; i += 0.5) {
        const [bx, by, size] = [ex + side * (i - 4.6), y - 5.6 - lift + (i / 10) ** 2 * 1.7 - Math.sin(i * 0.4) * 0.5, 1.7 - Math.abs(i - 4) * 0.12]
        disc(ctx, grow ? mix(moss[0], INK, 0.6) : moss[1], bx, by + dy, size + grow)
      }
    }
    for (let i = 1; i < 10; i += 1.6) box(ctx, moss[i % 3 > 1.4 ? 3 : 2], ex + side * (i - 4.6) - 0.4, y - 6.4 - lift + (i / 10) ** 2 * 2.4, 1.2, 0.8)
    disc(ctx, '#ef6a50', x + side * 12, y + 7.2, 2, 1)
  }

  // Broda kołysze się tym mocniej, im niżej
  const [bw, bh] = [beard.width, beard.height]
  const slice = 5
  for (let sy = 0; sy < bh; sy += slice) {
    const at = sy / bh
    const sway = Math.sin(t * 1.1 - at * 1.4) * at * 1.6 + chuckle * at * 2
    const high = Math.min(slice, bh - sy)
    ctx.drawImage(beard, 0, sy, bw, high, Math.round((x - 15 + sway) * RES) / RES, Math.round((y + 13) * RES) / RES + sy / RES, bw / RES, high / RES)
  }
  // Małe, ciepłe usta między wąsami a brodą
  const open = mood === 'talk' ? 0.6 + Math.abs(Math.sin(t * 8)) * 1.6 : mood === 'yawn' ? 2.6 : happy ? 1.7 : 0
  if (open) {
    disc(ctx, INK, x, y + 16.2, 3.2, open + 0.8)
    disc(ctx, '#c94c3a', x, y + 16.6, 2.2, open * 0.6)
  } else for (let dx = -3.4; dx <= 3.4; dx += PX) box(ctx, INK, x + dx, y + 16.8 - (dx / 3.4) ** 2 * 1.9, PX, PX * 2)
  // Wąsy
  for (const [color, grow] of [[mix(moss[0], INK, 0.6), PX], [moss[1], 0], [moss[2], -0.8]] as const) {
    for (const side of [-1, 1]) {
      for (let p = 0; p <= 1; p += 0.05) {
        const size = 1.9 * Math.sin(0.5 + p * 2.4) + grow
        if (size > 0.2) disc(ctx, color, x + side * (1 + p * 11), y + 12.4 + p * p * 4.4 - Math.sin(p * 3.1) * 0.8 + (color === moss[2] ? -0.4 : 0) - (happy ? p : 0), size)
      }
    }
  }
}

/** Zwisające pnącza z drobnymi listkami. */
function drawVines(ctx: Ctx, x: number, foot: number, t: number, theme: number): void {
  const leaves = LEAVES[theme]
  for (const [dx, up, long] of [[-75, 50, 17], [-54, 54, 12], [-36, 56, 20], [35, 57, 14], [55, 54, 21], [74, 50, 13]]) {
    for (let i = 0; i < long; i += PX) {
      const vx = x + dx + Math.sin(t * 0.9 + dx + i * 0.08) * i * 0.07
      box(ctx, leaves[0], vx, foot - up + i, PX, PX)
      if (Math.round(i / PX) % 6 === 0) {
        const side = Math.round(i / PX) % 12 ? 1 : -1.6
        box(ctx, leaves[2], vx + side, foot - up + i, 1.2, 0.8)
        box(ctx, leaves[3], vx + side, foot - up + i, 0.8, PX)
      }
    }
  }
}

/** Złote gruszki w koronie. */
function drawPears(ctx: Ctx, x: number, foot: number, t: number): void {
  const spots = [[-66, 48, 5], [-45, 52, 5], [46, 52, 6], [67, 48, 4], [-30, 78, 3], [31, 80, 3], [2, 86, 3], [-56, 72, 3], [57, 73, 3]]
  spots.forEach(([dx, up, rope], i) => {
    const [lx, ly] = [x + dx + Math.sin(t * 1.3 + i * 1.3) * 0.9, foot - up + rope]
    line(ctx, BARK[1], x + dx, foot - up, lx, ly, PX)
    disc(ctx, INK, lx, ly + 3.2, 2.9)
    disc(ctx, INK, lx, ly + 0.6, 1.8)
    disc(ctx, '#ffcb47', lx, ly + 3.2, 2.4)
    disc(ctx, '#ffcb47', lx, ly + 0.6, 1.3)
    disc(ctx, '#fffaea', lx - 0.8, ly + 2.6, 0.8)
  })
}

const minis = remember<number, HTMLCanvasElement>()
export const MINI_W = 46
export const MINI_H = 50
/** Gdzie mały Jesion ma oczy. */
export const MINI_EYES = { side: 3.2, y: 33 }

/** Mały Jesion: na planecie, w biurze i w dłoniach Gruszko BOGA. */
export function miniAsh(theme: number, res = RES): HTMLCanvasElement {
  const own = skin()?.images[treeFile('maly.png')]
  if (own) return own
  const px = 1 / res
  const key = theme + res * 100
  let mini = minis.get(key)
  if (mini) return mini
  const [leaves, moss] = [LEAVES[theme], MOSS[theme]]
  const c = layer(MINI_W, MINI_H, res)
  const [mid, ground] = [MINI_W / 2, MINI_H - 2]
  for (const side of [-1, 1]) for (let p = 0; p <= 1; p += 0.03) disc(c, BARK[2], mid + side * (4 + p * 10), 28 - p * 8, 2.4 - p)
  for (let up = 0; up < 26; up += px) {
    const half = 7.2 + 6 * Math.exp(-up / 2.6) + Math.sin(up * 0.6) * 0.3
    for (let x = -half; x < half; x += px) {
      const u = x / half
      const light = 0.62 - u * 0.55 - Math.abs(u) ** 3 * 0.35 + Math.sin(u * 13 + up * 0.18) * 0.17
      box(c, BARK[light > 0.95 ? 4 : light > 0.62 ? 3 : light > 0.25 ? 2 : 1], mid + x, ground - up, px, px)
    }
  }
  for (const [i, [dx, y, rx, ry]] of [[-15, 21, 6.5, 5], [15, 20, 6.5, 5], [-17, 15, 5, 4.5], [16, 14, 5.5, 5], [-9, 12, 8, 6.5], [9, 11, 8, 6.5], [0, 8, 9, 6], [-7, 20, 6.5, 4], [7, 20, 6.5, 4], [0, 16, 8, 5]].entries()) foliage(c, mid + dx, y, rx, ry, leaves, 50 + i * 21, 0.65)
  for (const [dx, y] of [[-15, 22], [15, 20], [-6, 11], [8, 14]]) {
    disc(c, INK, mid + dx, y, 1.7)
    disc(c, '#ffcb47', mid + dx, y, 1.2)
  }
  const { side: gap, y: ey } = MINI_EYES
  for (const side of [-1, 1]) {
    disc(c, INK, mid + side * gap, ey, 1.8, 1.4)
    disc(c, '#fdf0d0', mid + side * gap, ey + 0.2, 1.4, 1)
    disc(c, INK, mid + side * gap, ey + 0.2, 0.8, 1)
    for (let p = 0; p <= 1; p += 0.1) disc(c, moss[p < 0.6 ? 2 : 1], mid + side * (1.4 + p * 4), ey - 2.6 + p * p * 1.2, 0.8)
  }
  disc(c, BARK[4], mid, ey + 2.4, 1.4, 1.2)
  // Broda i wąsy
  for (let x = -4.6; x < 4.6; x += px) {
    const long = 9 * Math.max(0, 1 - (x / 4.8) ** 2) ** 0.6 - Math.abs(Math.sin(x * 2)) * 0.8
    if (long > 0) box(c, moss[Math.sin(x * 3.4) > 0.3 ? 2 : 1], mid + x, ey + 4.4, px, long)
  }
  for (const side of [-1, 1]) for (let p = 0; p <= 1; p += 0.1) disc(c, moss[3], mid + side * (0.6 + p * 4.2), ey + 4.2 + p * p * 1.4, 0.9 - p * 0.4)
  box(c, INK, mid - 1, ey + 5.8, 2, px)
  mini = outlined(c, INK, px)
  minis.set(key, mini)
  return mini
}
