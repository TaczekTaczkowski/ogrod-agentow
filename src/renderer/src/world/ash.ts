import { THEMES } from './backdrop'
import { art, blit, box, disc, INK, layer, line, mix, noise, outlined, type Ctx } from './pixel'

/** Jesion: ogromne radosne drzewo świata. Liście zmieniają się z porą dnia. */
const LEAVES = [
  ['#24784f', '#3fa862', '#74d17a', '#d6f59a'],
  ['#9c3f45', '#d96b3f', '#ffa84c', '#ffe59a'],
  ['#1a4f70', '#2b8596', '#58cdbb', '#cffff1']
]
const BARK = ['#5d3b29', '#83573a', '#a9774c', '#caa06a']
const RUNES = [
  ['x...x', 'x.x.x', '.xxx.', '..x..', '..x..', '..x..'],
  ['..x..', '.x.x.', 'x...x', '.x.x.', '..x..', '.x.x.'],
  ['x....', 'xxx..', 'x..x.', 'xxx..', 'x.x..', 'x..x.'],
  ['..x..', '.xxx.', 'x.x.x', '..x..', '..x..', '..x..']
]
const W = 164
const H = 134
const CX = W / 2
const FOOT = H - 14

export type AshMood = 'idle' | 'talk' | 'laugh' | 'dance' | 'yawn' | 'think'

interface Parts {
  ground: HTMLCanvasElement
  bark: string[]
  trunk: HTMLCanvasElement
  back: HTMLCanvasElement
  front: HTMLCanvasElement
}
const parts = new Map<number, Parts>()

/** Połowa szerokości pnia na danej wysokości nad ziemią. */
const girth = (up: number) => 15.5 + 11 * Math.exp(-up / 5) + Math.max(0, up - 40) * 0.35 + Math.sin(up * 0.22) * 0.8

function crown(discs: number[][], colors: string[], seed: number, count: number): HTMLCanvasElement {
  const c = layer(W, 84)
  for (const [x, y, r] of discs) disc(c, colors[0], CX + x, 44 + y + 1.5, r + 1, r * 0.86 + 1)
  for (const [x, y, r] of discs) disc(c, colors[1], CX + x - 0.5, 44 + y - 0.5, r, r * 0.84)
  for (const [x, y, r] of discs) disc(c, mix(colors[1], colors[2], 0.55), CX + x - r * 0.22, 44 + y - r * 0.28, r * 0.68, r * 0.52)
  const { data, width } = c.getImageData(0, 0, c.canvas.width, c.canvas.height)
  for (let i = 0; i < count; i++) {
    const [x, y] = [noise(i + seed) * W, noise(i + seed + 0.5) * 84]
    if (!data[(Math.floor(y * 2) * width + Math.floor(x * 2)) * 4 + 3]) continue
    // U góry jaśniej, u dołu ciemniej
    const light = noise(i * 1.7 + seed) + (38 - y) * 0.022
    const color = light > 0.95 ? colors[3] : light > 0.45 ? colors[2] : colors[0]
    box(c, color, x, y, 2, 0.5)
    box(c, color, x + 0.5, y + 0.5, 1.5, 0.5)
  }
  return outlined(c, mix(colors[0], INK, 0.65), 0.5)
}

function build(theme: number): Parts {
  let made = parts.get(theme)
  if (made) return made
  const leaves = LEAVES[theme]
  const { grass, sky, hills } = THEMES[theme]
  // Kora i liście biorą trochę koloru z otoczenia
  const bark = BARK.map((color) => mix(color, [grass[1], sky[1], '#2c3f7a'][theme], [0.1, 0.2, 0.35][theme]))
  const t = layer(W, H)
  // Pień
  for (let up = 0; up < 66; up += 0.5) {
    const half = girth(up)
    const y = FOOT - up
    box(t, bark[0], CX - half, y, half * 2, 0.5)
    box(t, bark[1], CX - half + 1.5, y, half * 2 - 7, 0.5)
    box(t, bark[2], CX - half + 3, y, half * 0.75, 0.5)
  }
  // Zaokrąglona podstawa, żeby między korzeniami nie było prostej krawędzi
  disc(t, bark[0], CX, FOOT, 22, 5)
  disc(t, bark[1], CX - 0.5, FOOT - 1, 20, 4.5)
  // Korzenie: zwężają się i wchodzą w ziemię
  const roots = [[-50, 0, -14, 5], [48, 1, 14, 5], [-37, 5, -13, 5.5], [38, 6, 13, 5.5], [-20, 9, -9, 5], [21, 9, 10, 5], [2, 8, 2, 4.5]]
  for (const [end, drop, from, size] of roots) {
    for (let i = 0; i <= 60; i++) {
      const at = i / 60
      const [x, y] = [CX + from + (end - from) * at, FOOT - 11 * (1 - at) ** 2.2 + drop * at + Math.sin(at * 7 + end) * 0.8]
      const width = size * (1 - at) ** 0.75 + 0.6
      disc(t, bark[0], x, y, width)
      disc(t, bark[1], x - 0.5, y - width * 0.25, width * 0.75)
      if (at < 0.85) disc(t, bark[2], x - 0.5, y - width * 0.55, width * 0.35)
    }
  }
  // Konary w koronie
  for (const [x, y, size] of [[-40, 74, 7], [38, 76, 7], [-20, 88, 6], [19, 90, 6]]) line(t, bark[1], CX - 3 + x * 0.2, FOOT - 58, CX + x, FOOT - y, size)
  // Rysy kory
  for (let i = 0; i < 70; i++) {
    const up = noise(i + 3) * 62
    const x = (noise(i + 90) * 2 - 1) * (girth(up) - 2)
    line(t, i % 3 ? bark[0] : bark[3], CX + x, FOOT - up, CX + x * 0.96, FOOT - up - 2 - noise(i) * 4, 0.5)
  }
  // Cień korony na pniu
  for (let up = 40; up < 66; up += 0.5) {
    t.globalAlpha = Math.min(0.42, (up - 40) * 0.022)
    box(t, mix(leaves[0], INK, 0.55), CX - girth(up), FOOT - up, girth(up) * 2, 0.5)
  }
  t.globalAlpha = 1
  // Ziemia pod drzewem: cień korony, plamki światła i wydeptana ziemia
  const g = layer(W + 20, 40)
  const [gx, gy] = [(W + 20) / 2, 20]
  for (let i = 0; i < 5; i++) {
    g.globalAlpha = 0.09
    disc(g, '#0f2a35', gx, gy, 88 - i * 9, 17 - i * 1.8)
  }
  g.globalAlpha = 0.5
  disc(g, mix(grass[1], bark[0], 0.55), gx, gy, 45, 8)
  g.globalAlpha = 0.6
  disc(g, mix(grass[1], bark[0], 0.75), gx, gy - 1, 33, 5)
  g.globalAlpha = 1

  const trunk = layer(W, H)
  blit(trunk, outlined(t, mix(bark[0], INK, 0.6), 0.5), 0, 0)
  const backDiscs = [[-58, 2, 14], [58, 2, 14], [-44, -12, 17], [44, -12, 17], [-22, -22, 18], [22, -22, 18], [0, -24, 19], [-30, 6, 16], [30, 6, 16], [0, 0, 22]]
  const frontDiscs = [[-52, 9, 10], [52, 9, 10], [-39, 2, 13], [39, 2, 13], [-22, -9, 15], [21, -10, 15], [0, -14, 16], [-26, 12, 9], [25, 12, 9], [-10, 5, 12], [11, 5, 12]]
  made = {
    ground: g.canvas,
    bark,
    trunk: trunk.canvas,
    back: crown(backDiscs, leaves.map((color) => mix(mix(color, leaves[0], 0.3), theme === 1 ? sky[2] : hills[0], 0.22)), 10, 1500),
    front: crown(frontDiscs, leaves, 500, 1700)
  }
  parts.set(theme, made)
  return made
}

export interface AshPose {
  mood: AshMood
  blink: boolean
  lookX: number
  lookY: number
  still: boolean
}

/** x: środek pnia, foot: poziom ziemi. Twarz jest ok. 32 jednostki nad ziemią. */
export function drawAsh(ctx: Ctx, x: number, foot: number, t: number, theme: number, pose: AshPose): void {
  const { ground, bark, trunk, back, front } = build(theme)
  const { mood } = pose
  const wind = Math.sin(t * 0.8)
  const dance = mood === 'dance' ? Math.sin(t * 5) * 1.5 : 0
  const shake = mood === 'laugh' ? Math.sin(t * 24) * 0.5 : 0
  const left = x - CX
  const top = foot - FOOT

  blit(ctx, ground, x - (W + 20) / 2, foot - 16)
  blit(ctx, back, left - wind * 0.5 - dance, top + 1)
  blit(ctx, trunk, left + shake, top)
  drawArms(ctx, x + shake, foot, t, mood, bark)
  drawFace(ctx, x + shake, foot, t, pose, bark)
  blit(ctx, front, left + wind + dance, top + Math.sin(t * 0.6) * 0.5)
  if (mood === 'think') drawRunes(ctx, x, foot, t, theme)
  drawLanterns(ctx, x + wind + dance, foot, t, theme)
}

/** Gdy Jesion myśli, runy krążą nad jego głową. */
function drawRunes(ctx: Ctx, x: number, foot: number, t: number, theme: number): void {
  const color = ['#eafffa', '#ffe9a0', '#7ffbe4'][theme]
  for (let i = 0; i < 6; i++) {
    const angle = t * 1.6 + (i * Math.PI) / 3
    ctx.globalAlpha = 0.55 + Math.sin(angle) * 0.4
    art(ctx, RUNES[i % 4], { x: color }, x - 2 + Math.cos(angle) * 34, foot - 66 + Math.sin(angle) * 7)
  }
  ctx.globalAlpha = 1
}

function drawArms(ctx: Ctx, x: number, foot: number, t: number, mood: AshMood, bark: string[]): void {
  const edge = mix(bark[0], INK, 0.6)
  const wave = Math.sin(t * 8)
  for (const side of [-1, 1]) {
    const shoulder = [x + side * 15, foot - 29]
    let elbow = [x + side * 25, foot - 23]
    let hand = [x + side * 31, foot - 28 + Math.sin(t * 1.4 + side) * 1.5]
    if (mood === 'dance') {
      elbow = [x + side * 25, foot - 34]
      hand = [x + side * (29 + wave * 2), foot - 45 + wave * side * 4]
    } else if (mood === 'talk' && side === 1) {
      elbow = [x + 26, foot - 32]
      hand = [x + 31 + wave * 3, foot - 44]
    } else if (mood === 'laugh') {
      elbow = [x + side * 23, foot - 20]
      hand = [x + side * 12, foot - 13]
    } else if (mood === 'think' && side === -1) {
      elbow = [x - 24, foot - 16]
      hand = [x - 8, foot - 17]
    }
    for (const [color, grow] of [[edge, 1], [bark[1], 0], [bark[2], -1.5]] as const) {
      line(ctx, color, shoulder[0] - 2.5 - grow / 2, shoulder[1] - grow / 2, elbow[0] - 2 - grow / 2, elbow[1] - grow / 2, 4 + grow)
      line(ctx, color, elbow[0] - 1.5 - grow / 2, elbow[1] - grow / 2, hand[0] - 1.5 - grow / 2, hand[1] - grow / 2, 3 + grow)
    }
    // Dłoń z gałązek
    for (const [dx, dy] of [[-3.5, -3], [-0.5, -5], [2.8, -3.6]]) {
      line(ctx, edge, hand[0] - 1, hand[1] - 1, hand[0] - 1 + dx, hand[1] - 1 + dy, 2.5)
    }
    for (const [dx, dy] of [[-3.5, -3], [-0.5, -5], [2.8, -3.6]]) {
      line(ctx, bark[1], hand[0] - 0.5, hand[1] - 0.5, hand[0] - 0.5 + dx, hand[1] - 0.5 + dy, 1.5)
      box(ctx, bark[3], hand[0] - 0.5 + dx, hand[1] - 0.5 + dy, 0.5, 0.5)
    }
    disc(ctx, bark[1], hand[0], hand[1], 1.8)
  }
}

function drawFace(ctx: Ctx, x: number, foot: number, t: number, pose: AshPose, bark: string[]): void {
  const { mood, blink, lookX, lookY } = pose
  const y = foot - 33
  const shut = blink || mood === 'yawn'
  for (const side of [-1, 1]) {
    const ex = x + side * 7
    if (mood === 'laugh' || mood === 'dance') {
      line(ctx, INK, ex - 3.5, y + 1, ex, y - 2, 1)
      line(ctx, INK, ex, y - 2, ex + 3.5, y + 1, 1)
    } else if (shut) {
      // Powieka z kory z rzęsą u dołu
      disc(ctx, mix(bark[0], INK, 0.5), ex, y, 5, 5)
      disc(ctx, bark[1], ex, y - 0.5, 4.5, 4.5)
      line(ctx, INK, ex - 4, y + 1, ex - 1.5, y + 2.5, 1)
      line(ctx, INK, ex - 1.5, y + 2.5, ex + 1.5, y + 2.5, 1)
      line(ctx, INK, ex + 1.5, y + 2.5, ex + 3.5, y + 1, 1)
    }
    else {
      disc(ctx, INK, ex, y, 5, 5)
      disc(ctx, '#fffdf4', ex, y, 4.5, 4.5)
      const [px, py] = mood === 'think' ? [1, -1.5] : [lookX * 1.5, lookY]
      disc(ctx, '#b5722a', ex + px, y + py + 0.5, 2.5)
      disc(ctx, INK, ex + px, y + py + 0.5, 1.5)
      box(ctx, '#ffffff', ex + px - 1.5, y + py - 1.5, 1.5, 1.5)
    }
    // Brwi z kory
    const lift = mood === 'talk' ? Math.sin(t * 6) * 0.7 : mood === 'think' && side > 0 ? 1.5 : 0
    // Jedna ciemna, lekko opadająca na zewnątrz kreska
    line(ctx, mix(bark[0], INK, 0.55), ex - side * 3.5 - 0.5, y - 7.5 - lift, ex + side * 4.5 - 0.5, y - 6.5 - lift, 1.5)
    ctx.globalAlpha = 0.55
    disc(ctx, '#ff9a8b', x + side * 12, y + 6.5, 2.5, 1.5)
    ctx.globalAlpha = 1
  }
  // Nos jak sęk
  disc(ctx, bark[0], x, y + 5, 3, 2.5)
  disc(ctx, bark[3], x - 0.5, y + 4.5, 2, 1.5)

  // Broda wyrzeźbiona w pniu: jedna gładka bryła ze słojami, bez niczego nałożonego
  const sway = Math.sin(t * 1.2) * 0.8
  const beard = (dy: number) => 10.5 * Math.sqrt(1 - (dy / 21) ** 1.7)
  for (const [grow, color] of [[1, mix(bark[0], INK, 0.45)], [0, bark[1]]] as const) {
    for (let dy = 0; dy < 21 + grow; dy += 0.5) {
      const w = beard(Math.min(21, dy)) + grow
      box(ctx, color, x - w + (sway * dy) / 20, y + 9 + dy, w * 2, 0.5)
    }
  }
  for (let dy = 0; dy < 20.5; dy += 0.5) {
    const [mid, w] = [x + (sway * dy) / 20, beard(dy)]
    for (const at of [-0.62, -0.22, 0.22, 0.62]) box(ctx, mix(bark[0], INK, 0.2), mid + at * w, y + 9 + dy, 0.5, 0.5)
    box(ctx, bark[2], mid - w * 0.5, y + 9 + dy, w * 0.2, 0.5)
    box(ctx, bark[2], mid - w * 0.08, y + 9 + dy, w * 0.2, 0.5)
  }
  // Wąsy
  for (const side of [-1, 1]) {
    line(ctx, mix(bark[0], INK, 0.35), x - 1.5, y + 7.5, x + side * 9 - 1.5, y + 9 + Math.sin(t * 2) * 0.5, 3)
    line(ctx, bark[3], x - 0.5, y + 7.5, x + side * 8 - 0.5, y + 8.5 + Math.sin(t * 2) * 0.5, 1)
  }
  // Usta: szeroki uśmiech, płaski u góry i okrągły u dołu
  const open = mood === 'laugh' || mood === 'dance' ? 6.5 : mood === 'yawn' ? 6 : mood === 'talk' ? 3 + Math.abs(Math.sin(t * 9)) * 3 : 4.5
  smile(ctx, INK, x, y + 10, 8, open + 1)
  smile(ctx, '#8c2f3f', x, y + 10.5, 7, open)
  smile(ctx, '#f0788a', x, y + 10.5 + open * 0.6, 4, open * 0.4)
  box(ctx, '#fffdf4', x - 6, y + 10.5, 12, 1)
}

function smile(ctx: Ctx, color: string, x: number, y: number, width: number, depth: number): void {
  for (let dy = 0; dy < depth; dy += 0.5) {
    const half = width * Math.sqrt(Math.max(0, 1 - (dy / depth) ** 2))
    box(ctx, color, x - half, y + dy, half * 2, 0.5)
  }
}

function drawLanterns(ctx: Ctx, x: number, foot: number, t: number, theme: number): void {
  // Złote gruszki świecące w koronie
  const spots = [[-58, -66, 7], [-43, -61, 10], [-27, -62, 6], [28, -62, 7], [44, -61, 11], [59, -66, 6], [-14, -93, 4], [15, -96, 4], [-36, -86, 4], [37, -87, 4]]
  spots.forEach(([dx, dy, rope], i) => {
    const swing = Math.sin(t * 1.5 + i * 1.3) * 1.2
    const [lx, ly] = [x + dx + swing, foot + dy + rope]
    line(ctx, '#4a3426', x + dx, foot + dy, lx, ly, 0.5)
    ctx.globalAlpha = (theme ? 0.26 : 0.14) + Math.sin(t * 2.3 + i) * 0.06
    disc(ctx, '#ffe27a', lx, ly + 3, 7)
    ctx.globalAlpha = 1
    disc(ctx, INK, lx, ly + 3.5, 3.5)
    disc(ctx, INK, lx, ly + 0.5, 2)
    disc(ctx, '#f7b733', lx, ly + 3.5, 3)
    disc(ctx, '#f7b733', lx, ly + 0.5, 1.5)
    disc(ctx, '#ffe98f', lx - 1, ly + 3, 1.2)
  })
}

const minis = new Map<number, HTMLCanvasElement>()
export const MINI_W = 46
export const MINI_H = 50

/** Mały Jesion: na planecie i przy rozmowie. */
export function miniAsh(theme: number): HTMLCanvasElement {
  let mini = minis.get(theme)
  if (mini) return mini
  const leaves = LEAVES[theme]
  const c = layer(MINI_W, MINI_H)
  const mid = MINI_W / 2
  for (let up = 0; up < 26; up += 0.5) {
    const half = 5 + 6 * Math.exp(-up / 3)
    box(c, BARK[0], mid - half, MINI_H - 2 - up, half * 2, 0.5)
    box(c, BARK[1], mid - half + 1, MINI_H - 2 - up, half * 2 - 3, 0.5)
    box(c, BARK[2], mid - half + 1.5, MINI_H - 2 - up, half * 0.7, 0.5)
  }
  const discs = [[-13, 19, 8], [13, 19, 8], [-8, 11, 9], [8, 11, 9], [0, 9, 9], [0, 18, 10]]
  for (const [dx, y, r] of discs) disc(c, leaves[0], mid + dx, y + 1, r)
  for (const [dx, y, r] of discs) disc(c, leaves[1], mid + dx, y - 0.5, r - 0.5, r - 1)
  for (const [dx, y, r] of discs) disc(c, leaves[2], mid + dx - 1.5, y - 2.5, r * 0.55, r * 0.4)
  for (let i = 0; i < 40; i++) {
    const angle = noise(i) * 6.28
    box(c, i % 2 ? leaves[3] : leaves[0], mid + Math.cos(angle) * noise(i + 9) * 17, 15 + Math.sin(angle) * noise(i + 9) * 10, 1, 0.5)
  }
  for (const [dx, y] of [[-14, 24], [13, 25], [-6, 14], [8, 12]]) {
    disc(c, '#f7b733', mid + dx, y, 1.5)
    box(c, '#fff0b0', mid + dx - 1, y - 1, 0.5, 0.5)
  }
  for (const side of [-1, 1]) {
    disc(c, '#fffdf4', mid + side * 2.5, 32, 1.8)
    disc(c, INK, mid + side * 2.5, 32.5, 0.9)
  }
  smile(c, INK, mid, 35.5, 3.5, 2.5)
  smile(c, '#c94a5c', mid, 36, 2.5, 1.5)
  for (const [dx, length] of [[-2.5, 3], [0, 5], [2.5, 3]]) line(c, BARK[3], mid + dx - 0.5, 39, mid + dx - 0.5, 39 + length, 1.5)
  mini = outlined(c, INK, 0.5)
  minis.set(theme, mini)
  return mini
}
