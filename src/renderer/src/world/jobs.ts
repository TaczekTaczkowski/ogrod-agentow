import type { AgentId } from '../../../shared/types'
import { art, box, disc, line, type Ctx } from './pixel'
import { gleam, own, prop, rod, sleek, within } from './prop'

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  gravity: number
  life: number
  color: string
  size: number
}
export type Emit = (particle: Partial<Particle> & { x: number; y: number }) => void

interface Scene {
  ctx: Ctx
  /** Środek miejsca pracy i poziom ziemi. */
  x: number
  foot: number
  /** Koniec ręki gruszki. */
  hand: { x: number; y: number }
  t: number
  /** Postęp jednego kawałka pracy, 0-1. */
  progress: number
  emit: Emit
}

const PAINTS = ['#e8476a', '#ffd257', '#5aa9e6', '#b77be0', '#53c07a']
const rand = (from: number, to: number) => from + Math.random() * (to - from)

/** Obraz Faworytki: niebo, słońce, wzgórza i gruszkowe drzewo. */
const PICTURE = ['bbbbbbbbbyyb', 'bwwbbbbbyyyy', 'wwwwbggbbyyb', 'bbbbggggbbbb', 'bbbggpgggbbb', 'bbbggggpgbbb', 'vvbbgggGbvvv', 'vvvvvntvvvvv', 'GgggGnnGgggG', 'gggpggggpggg']
const TINT: Record<string, string> = { b: '#8fd0ff', w: '#ffffff', y: '#ffd257', g: '#53c07a', G: '#2f8f4e', p: '#f7b733', v: '#b77be0', n: '#8a5a34', t: '#6d4432' }

/** Każda gruszka pracuje po swojemu. x to środek miejsca pracy, szerokiego na ok. 28 jednostek. */
const JOBS: Record<AgentId, (scene: Scene) => void> = {
  // Klapsa muruje domek: cegły, okno, drzwi i dach z chorągiewką
  klapsa({ ctx, x, foot, hand, t, progress, emit }) {
    const rows = Math.min(6, Math.ceil(progress * 7.5))
    const top = foot - rows * 3.5
    const tall = progress > 0.86 ? 46 : rows * 3.8
    const built = !!own('rekwizyty/dom.png')
    within(ctx, x - 14, foot - tall, 30, tall, () => prop(ctx, 'dom', x - 13, foot - 46))
    if (!built) {
    for (let i = 0; i < rows; i++) {
      const y = foot - 3.5 - i * 3.5
      box(ctx, '#3a2117', x - 11.5, y - 0.5, 25, 4.5)
      box(ctx, '#e6c9a8', x - 10.5, y, 23, 3.5)
      for (let j = 0; j < 5; j++) {
        const from = Math.max(x - 10.5, x - 10.5 + j * 5 - (i % 2 ? 2.5 : 0))
        const wide = Math.min(4.5, x + 12.5 - from)
        box(ctx, (i + j) % 3 ? '#d98b5f' : '#c5714a', from, y, wide, 3)
        box(ctx, '#f0b083', from, y, wide, 0.5)
      }
    }
    if (rows > 3) {
      box(ctx, '#3a2117', x - 8, foot - 11, 7, 11)
      box(ctx, '#4d62c9', x - 7, foot - 10, 5, 10)
      box(ctx, '#ffd257', x - 3.5, foot - 5.5, 1, 1)
    }
    if (rows > 4) {
      box(ctx, '#3a2117', x + 2, foot - 16, 8, 7)
      box(ctx, '#bfeaff', x + 3, foot - 15, 6, 5)
      box(ctx, '#3a2117', x + 5.5, foot - 15, 1, 5)
    }
    if (progress > 0.86) {
      for (let dy = 0; dy < 10; dy += 0.5) {
        const w = 1 + dy * 1.4
        box(ctx, '#3a2117', x + 1 - w - 1, top - 10 + dy, w * 2 + 2, 0.5)
        box(ctx, dy % 3 < 1 ? '#a8304c' : '#d9485f', x + 1 - w, top - 10 + dy, w * 2, 0.5)
      }
      box(ctx, '#3a2117', x + 0.5, top - 19, 1, 10)
      box(ctx, '#ffd257', x + 1.5, top - 19 + Math.sin(t * 8) * 0.6, 7, 4)
    }
    }
    const down = Math.sin(t * 8) > 0
    const [hx, hy] = down ? [hand.x + 7, Math.max(top - 3, hand.y - 12)] : [hand.x + 1, hand.y - 14]
    // Młotek z paczki ma własny trzonek i obraca się w dłoni
    const swing = Math.atan2(hy - hand.y, hx - hand.x) + Math.PI / 2
    if (!prop(ctx, 'mlotek', hand.x, hand.y, { px: 8, py: 11.5, kx: 1.25, turn: swing })) {
      line(ctx, '#8a5a34', hand.x, hand.y, hx, hy, 2)
      box(ctx, '#3a2117', hx - 3, hy - 4, 10, 7)
      box(ctx, '#aeb7c4', hx - 2, hy - 3, 8, 5)
      box(ctx, '#eef1fa', hx - 2, hy - 3, 8, 1)
    }
    if (down && Math.random() < 0.5) for (let i = 0; i < 2; i++) emit({ x: hx + 5, y: hy + 3, vx: rand(-18, 18), vy: rand(-26, -8), color: i ? '#ffe27a' : '#e6c9a8' })
  },

  // Lukasówka tropi wielkiego robaka lupą i zamyka go w słoiku
  lukasowka({ ctx, x, foot, hand, t, progress, emit }) {
    const caught = progress > 0.8
    const bugX = caught ? x + 3 : x + 1 + Math.sin(t * 1.7) * 9
    const bug = (bx: number, by: number, k: number) => {
      if (prop(ctx, 'robak', bx, by + Math.sin(t * 16) * 0.25, { kx: k, px: 8, py: 7.4 })) return
      const step = Math.sin(t * 16) * 0.7
      for (const side of [-1, 1]) for (const dx of [-0.6, 0, 0.6]) line(ctx, '#3a2117', bx + dx * 5 * k, by, bx + (dx * 7 + side * 1.4 + step * side) * k, by + 3.5 * k, 1)
      disc(ctx, '#3a2117', bx, by - k, 5.5 * k, 4 * k)
      disc(ctx, '#e8476a', bx, by - k, 4.6 * k, 3.2 * k)
      box(ctx, '#3a2117', bx - 0.5, by - 4 * k, 1, 6 * k)
      for (const [dx, dy] of [[-2.5, -1.5], [2.5, -1.5], [-2, 1], [2.3, 1]]) disc(ctx, '#3a2117', bx + dx * k, by - k + dy * k, 0.9 * k)
      disc(ctx, '#3a2117', bx + 5 * k, by - k, 2 * k)
      box(ctx, '#ffffff', bx + 5 * k, by - 1.8 * k, 1, 1)
    }
    // Ślady stóp robaka
    if (!sleek(ctx)) for (let i = 0; i < 6; i++) box(ctx, '#3a2117', x - 12 + i * 4.5, foot - 0.5 - (i % 2), 1.5, 1)
    bug(bugX, foot - 4, 1)
    if (caught) {
      if (!prop(ctx, 'sloj', x - 9, foot - 22)) {
        ctx.globalAlpha = 0.45
        box(ctx, '#d9f4ff', x - 7, foot - 17, 20, 17)
        ctx.globalAlpha = 1
        for (const [bx, w] of [[x - 8, 1], [x + 13, 1]]) box(ctx, '#3a2117', bx, foot - 17, w, 17)
        box(ctx, '#3a2117', x - 8, foot - 20, 22, 4)
        box(ctx, '#f2c14e', x - 7, foot - 19, 20, 2)
        box(ctx, '#ffffff', x - 5, foot - 14, 1.5, 8)
      }
      if (!prop(ctx, 'znak-6', x + 3, foot - 28 + Math.sin(t * 5), { px: 6, py: 6, kx: 0.9 })) art(ctx, ['......g', '.....gg', 'g...gg.', 'gg.gg..', '.ggg...', '..g....'], { g: '#35b558' }, x, foot - 30 + Math.sin(t * 5))
      if (Math.random() < 0.3) emit({ x: x + rand(-6, 12), y: foot - 20, vx: rand(-12, 12), vy: rand(-20, -6), color: '#ffe27a' })
      return
    }
    const [lx, ly] = [bugX + 1, foot - 19 + Math.sin(t * 3) * 1.5]
    if (own('rekwizyty/lupa.png')) {
      // Przez lupę robak jest ogromny, a jej rączka celuje w dłoń
      ctx.save()
      ctx.beginPath()
      ctx.arc(lx, ly, 8, 0, 7)
      ctx.clip()
      disc(ctx, '#17495a', lx, ly, 9)
      bug(lx - 1, ly + 2, 1.6)
      ctx.restore()
      prop(ctx, 'lupa', lx, ly, { px: 9, py: 9, kx: 1.35, turn: Math.atan2(hand.y - ly, hand.x - lx) - Math.atan2(14, 13) })
      return
    }
    line(ctx, '#3a2117', hand.x, hand.y, lx - 6, ly + 7, 3)
    line(ctx, '#8a5a34', hand.x + 0.5, hand.y + 0.5, lx - 6, ly + 7, 2)
    disc(ctx, '#3a2117', lx, ly, 11)
    disc(ctx, '#f2c14e', lx, ly, 10)
    disc(ctx, '#3a2117', lx, ly, 8.5)
    disc(ctx, '#d9f4ff', lx, ly, 8)
    // Przez lupę robak jest ogromny
    ctx.save()
    ctx.beginPath()
    ctx.arc(lx, ly, 7.5, 0, 7)
    ctx.clip()
    bug(lx - 1, ly + 2, 1.5)
    ctx.restore()
    line(ctx, '#ffffff', lx - 5, ly - 2, lx - 2, ly - 5, 1)
  },

  // Faworytka maluje na sztaludze
  faworytka({ ctx, x, foot, hand, t, progress, emit }) {
    const easel = !!own('rekwizyty/sztaluga.png')
    const [left, top] = [x - 11, foot - (easel ? 36.5 : 38)]
    prop(ctx, 'sztaluga', left - 5, top - 9.5)
    // Sztaluga
    if (!easel) for (const [from, to] of [[x - 12, x - 2], [x + 14, x + 4]]) {
      line(ctx, '#3a2117', from - 0.5, foot - 1.5, to - 0.5, top - 5, 3)
      line(ctx, '#a8703f', from, foot - 1, to, top - 4, 2)
    }
    if (!easel) {
      box(ctx, '#3a2117', x - 14, foot - 14, 31, 4)
      box(ctx, '#c98b52', x - 13, foot - 13, 29, 2)
      box(ctx, '#3a2117', left - 2, top - 2, 28, 27)
      box(ctx, '#e9c46a', left - 1, top - 1, 26, 25)
      box(ctx, '#fff9ec', left, top, 24, 23)
    }
    // Obraz powstaje pasek po pasku, ruchem pędzla tam i z powrotem
    const done = Math.min(1, progress * 1.12) * 120
    const picture = own('rekwizyty/obraz.png')
    if (picture) {
      const whole = Math.floor(Math.min(120, done) / 12)
      const part = (Math.min(120, done) % 12) * 2
      within(ctx, left, top, 24, whole * 2.3, () => prop(ctx, 'obraz', left, top))
      within(ctx, whole % 2 ? left + 24 - part : left, top + whole * 2.3, part, 2.3, () => prop(ctx, 'obraz', left, top))
    } else for (let i = 0; i < done; i++) {
      const row = Math.floor(i / 12)
      const column = row % 2 ? 11 - (i % 12) : i % 12
      box(ctx, TINT[PICTURE[row][column]], left + column * 2, top + row * 2.3, 2, 2.5)
    }
    const at = Math.min(119, Math.floor(done))
    const row = Math.floor(at / 12)
    const paint = done < 120 ? TINT[PICTURE[row][row % 2 ? 11 - (at % 12) : at % 12]] : PAINTS[Math.floor(t) % PAINTS.length]
    const [bx, by] = done < 120 ? [left + 1 + (row % 2 ? 11 - (at % 12) : at % 12) * 2, top + 1 + row * 2.3 + Math.sin(t * 13)] : [hand.x + 5, hand.y - 10 + Math.sin(t * 4) * 2]
    // Słoiki z farbą
    if (!easel) PAINTS.slice(0, 3).forEach((color, i) => {
      box(ctx, '#3a2117', x - 7 + i * 6, foot - 6, 6, 6)
      box(ctx, color, x - 6 + i * 6, foot - 5, 4, 4)
      box(ctx, '#ffffff', x - 6 + i * 6, foot - 5, 1, 2)
    })
    line(ctx, '#3a2117', hand.x - 0.5, hand.y - 0.5, bx - 0.5, by - 0.5, 2)
    line(ctx, '#c98b52', hand.x, hand.y, bx, by, 1)
    if (!sleek(ctx)) disc(ctx, '#3a2117', bx, by, 2.5)
    disc(ctx, paint, bx, by, sleek(ctx) ? 1.2 : 1.9)
    if (Math.random() < 0.3) emit({ x: bx, y: by, vx: rand(-14, 14), vy: rand(-18, 0), color: paint, size: 2 })
    if (done >= 120 && Math.random() < 0.25) emit({ x: x + rand(-14, 16), y: top + rand(0, 20), vy: -6, gravity: 0, color: '#ffffff', size: 2 })
  },

  // Konferencja pisze wielką księgę gęsim piórem
  konferencja({ ctx, x, foot, hand, t, progress, emit }) {
    const real = prop(ctx, 'ksiega', x - 16, foot - 36)
    if (real) {
      // Pismo odsłania się linijka po linijce: najpierw lewa strona, potem prawa
      const lines = Math.min(1, progress * 1.1) * 14
      const ink = (row: number, wide: number) => within(ctx, x - 16 + (row < 7 ? 2.6 : 17.8), foot - 36 + 3.1 + (row % 7) * 2.2, wide, 2.2, () => prop(ctx, 'pismo', x - 16, foot - 36))
      for (let row = 0; row < Math.floor(lines); row++) ink(row, 13.4)
      const [row, along] = [Math.min(13, Math.floor(lines)), lines >= 14 ? 12 : (lines % 1) * 12.5]
      if (lines < 14) ink(row, along + 0.8)
      const [nx, ny] = [x - 16 + (row < 7 ? 3.4 : 18.6) + along, foot - 36 + 4.3 + (row % 7) * 2.2 + Math.sin(t * 20) * 0.4]
      prop(ctx, 'pioro', nx, ny, { px: 1, py: 19.4, turn: Math.sin(t * 9) * 0.06 })
      if (Math.random() < 0.12) emit({ x: x + rand(-8, 12), y: foot - 33, vx: rand(-7, 7), vy: rand(-18, -9), gravity: 0, life: 1.8, color: '#4a4f78', size: 2 })
      return
    }
    box(ctx, '#3a2117', x - 3, foot - 15, 8, 15)
    box(ctx, '#8a5a34', x - 2, foot - 15, 6, 14)
    box(ctx, '#3a2117', x - 8, foot - 3, 18, 3)
    box(ctx, '#a8703f', x - 7, foot - 2.5, 16, 2)
    box(ctx, '#3a2117', x - 14, foot - 33, 30, 19)
    box(ctx, '#c4483c', x - 13, foot - 32, 28, 17)
    box(ctx, '#fff6dc', x - 12, foot - 32, 12.5, 15)
    box(ctx, '#fff6dc', x + 1.5, foot - 32, 12.5, 15)
    box(ctx, '#d9c08c', x, foot - 32, 2, 15)
    const written = Math.floor(Math.min(1, progress * 1.1) * 119)
    const spot = (i: number) => [(i < 60 ? x - 11 : x + 3) + (i % 10), foot - 30 + Math.floor((i % 60) / 10) * 2.2]
    for (let i = 0; i < written; i++) if (i % 7 !== 4) box(ctx, i % 60 < 10 ? '#c4483c' : '#4a4f78', spot(i)[0], spot(i)[1], 1, 1)
    const [qx, qy] = [spot(written)[0], spot(written)[1] + (Math.sin(t * 20) > 0 ? 0 : -1)]
    line(ctx, '#3a2117', hand.x, hand.y, qx - 1, qy)
    // Pióro
    line(ctx, '#3a2117', qx, qy, qx + 3, qy - 5, 1)
    for (let i = 0; i < 14; i += 0.5) {
      const w = Math.sin((i / 14) * Math.PI) * 2.6
      box(ctx, '#3a2117', qx + 2.5 + i * 0.55 - w - 0.5, qy - 5 - i, w * 2 + 1, 0.5)
      box(ctx, i % 3 < 1 ? '#c9d2ea' : '#ffffff', qx + 2.5 + i * 0.55 - w, qy - 5 - i, w * 2, 0.5)
    }
    // Kałamarz
    box(ctx, '#3a2117', x + 9, foot - 7, 8, 7)
    box(ctx, '#4d62c9', x + 10, foot - 6, 6, 5)
    box(ctx, '#3a2117', x + 11, foot - 9, 4, 2)
    if (Math.random() < 0.12) emit({ x: x + rand(-8, 12), y: foot - 33, vx: rand(-7, 7), vy: rand(-18, -9), gravity: 0, life: 1.8, color: '#fff6dc', size: 4 })
  },

  // Pestka podlewa pomysł, a z niego wyrasta kwiat
  pestka({ ctx, x, foot, hand, t, progress, emit }) {
    const height = 3 + Math.min(1, progress * 1.2) * 27
    const [px, sway] = [x + 5, Math.sin(t * 2) * (height / 14)]
    if (!prop(ctx, 'ziemia', px - 12, foot - 7)) {
      disc(ctx, '#3a2117', px, foot - 1, 11, 3.5)
      disc(ctx, '#6b432b', px, foot - 1.5, 10, 2.8)
    }
    line(ctx, '#1f5f35', px - 1, foot - 2, px - 1 + sway, foot - 2 - height, 3)
    line(ctx, '#53c07a', px, foot - 2, px + sway, foot - 2 - height, 1)
    for (let i = 6; i < height - 2; i += 6) {
      const side = i % 12 ? 1 : -1
      const lx = px + (sway * i) / height + side * 5
      if (prop(ctx, 'lisc', px + (sway * i) / height, foot - 3 - i, { kx: side * 0.95, ky: 0.95, py: 3.2, turn: side * (-0.25 + Math.sin(t * 2 + i) * 0.08) })) continue
      disc(ctx, '#1f5f35', lx, foot - 3 - i, 5, 2.4)
      disc(ctx, '#74d17a', lx, foot - 3.5 - i, 4, 1.5)
    }
    const [fx, fy] = [px + sway, foot - 5 - height]
    const bloom = Math.max(0, Math.min(1, (progress - 0.6) * 4))
    if (bloom && own('rekwizyty/kwiat.png')) prop(ctx, 'kwiat', fx, fy, { kx: bloom * 0.95, px: 11, py: 11, turn: Math.sin(t * 1.3) * 0.15 })
    else if (bloom) {
      for (const [r, color] of [[4.2, '#3a2117'], [3.4, '#ff7fae'], [2, '#ffb3d0']] as const) {
        for (let i = 0; i < 6; i++) disc(ctx, color, fx + Math.cos(i * 1.047 + t * 0.3) * 5 * bloom, fy + Math.sin(i * 1.047 + t * 0.3) * 5 * bloom, r * bloom)
      }
      disc(ctx, '#3a2117', fx, fy, 3.4 * bloom)
      disc(ctx, '#ffd257', fx, fy, 2.6 * bloom)
    } else disc(ctx, '#ff7fae', fx, fy, 2, 2.5)
    // Konewka
    const [cx, cy] = [hand.x - 1, hand.y - 13 + Math.sin(t * 3)]
    const can = prop(ctx, 'konewka', cx - 9, cy - 8)
    if (!can) {
    line(ctx, '#3a2117', hand.x, hand.y, cx - 2, cy + 4, 2)
    line(ctx, '#3a2117', cx + 4, cy + 3, cx + 11, cy - 4, 3)
    line(ctx, '#5aa9e6', cx + 4, cy + 3, cx + 11, cy - 4, 1.5)
    box(ctx, '#3a2117', cx - 6, cy - 5, 12, 11)
    box(ctx, '#5aa9e6', cx - 5, cy - 4, 10, 9)
    box(ctx, '#a5d8ff', cx - 5, cy - 4, 2, 9)
    box(ctx, '#3a2117', cx + 10, cy - 7, 4, 5)
    }
    for (let i = 0; i < 2; i++) emit({ x: cx + 14, y: cy - 4 + i, vx: rand(1, 10), vy: rand(-4, 5), gravity: 80, life: 0.75, color: i ? '#a5e1ff' : '#5aa9e6', size: 2 })
  }
}

type Job = (scene: Scene) => void

/** Druga czynność każdej gruszki, na zmianę z pierwszą. */
const MORE: Record<AgentId, Job> = {
  // Klapsa piłuje kłodę na koźle, aż spadnie kawałek
  klapsa({ ctx, x, foot, hand, t, progress, emit }) {
    const cut = Math.min(1, progress * 1.15)
    const drop = Math.max(0, Math.min(1, (progress - 0.87) * 12))
    const real = !!own('rekwizyty/kloda-lewa.png')
    prop(ctx, 'koziol', x - 16, foot - 16)
    if (!real) for (const dx of [-8, 6]) {
      line(ctx, '#3a2117', x + dx - 4, foot - 2, x + dx + 3, foot - 13, 3)
      line(ctx, '#3a2117', x + dx + 3, foot - 2, x + dx - 4, foot - 13, 3)
      line(ctx, '#c98b52', x + dx - 3.5, foot - 1.5, x + dx + 3.5, foot - 12.5, 2)
      line(ctx, '#c98b52', x + dx + 3.5, foot - 1.5, x + dx - 3.5, foot - 12.5, 2)
    }
    const log = (from: number, to: number, y: number) => {
      box(ctx, '#3a2117', from - 1, y - 1, to - from + 2, 10)
      box(ctx, '#8a5a34', from, y, to - from, 8)
      box(ctx, '#b07a48', from, y, to - from, 2)
      for (let i = from + 2; i < to - 3; i += 5) box(ctx, '#6d4432', i, y + 3 + (i % 2) * 2, 3, 0.5)
      disc(ctx, '#3a2117', to, y + 4, 2.6, 5)
      disc(ctx, '#f0cd94', to, y + 4, 1.8, 4)
      disc(ctx, '#c98b52', to, y + 4, 0.8, 1.8)
    }
    if (real) {
      prop(ctx, 'kloda-lewa', x - 14, foot - 21)
      prop(ctx, 'kloda-prawa', x + 0.5 + drop * 3, foot - 21 + drop * 11, { turn: drop * 0.12 })
    } else if (drop) {
      log(x - 13, x + 3, foot - 20)
      log(x + 5, x + 14, foot - 20 + drop * 11)
    } else log(x - 13, x + 14, foot - 20)
    if (drop) {
      if (Math.random() < 0.3) emit({ x: x + rand(-8, 14), y: foot - 22, vx: rand(-12, 12), vy: -16, color: '#ffe27a' })
      if (!prop(ctx, 'pila', hand.x, hand.y, { px: 4, py: 6, kx: 0.8, turn: -1.1 })) line(ctx, '#aeb7c4', hand.x + 1, hand.y, hand.x + 6, hand.y - 14, 3)
      return
    }
    // Piła chodzi tam i z powrotem i schodzi coraz niżej
    const pull = Math.sin(t * 11) * 4
    const y = foot - 25 + cut * 8
    const saw = prop(ctx, 'pila', x - 16 + pull, y - 5.5)
    if (!saw) {
    box(ctx, '#3a2117', x - 11 + pull, y - 1, 25, 6)
    box(ctx, '#d5dbe6', x - 10 + pull, y, 23, 3)
    box(ctx, '#ffffff', x - 10 + pull, y, 23, 0.5)
    for (let i = 0; i < 11; i++) box(ctx, '#aeb7c4', x - 9.5 + pull + i * 2, y + 3, 1, 1)
    box(ctx, '#3a2117', x - 16 + pull, y - 3, 7, 9)
    box(ctx, '#e8476a', x - 15 + pull, y - 2, 5, 7)
    }
    line(ctx, '#3a2117', hand.x, hand.y, x - 14 + pull, y + 2, 2)
    for (let i = 0; i < 2; i++) emit({ x: x + 4 + rand(-1, 1), y: foot - 11, vx: rand(-10, 10), vy: rand(-6, 4), color: i ? '#f0cd94' : '#d9a566', life: 0.6 })
  },

  // Lukasówka łączy poszlaki czerwoną nitką na tablicy
  lukasowka({ ctx, x, foot, hand, t, progress, emit }) {
    if (prop(ctx, 'tablica', x - 16.5, foot - 42)) {
      // Poszlaki przybywają od lewej do prawej
      within(ctx, x - 16.5, foot - 42, 34 * Math.min(1, progress * 1.3), 30, () => prop(ctx, 'tablica-pelna', x - 16.5, foot - 42))
      const solved = progress * 1.3 > 1
      const [ex, ey] = solved ? [hand.x + 5, hand.y - 8] : [x - 16.5 + 34 * progress * 1.3, foot - 28 + Math.sin(t * 5) * 6]
      rod(ctx, '#3a2117', '#a56c40', hand.x, hand.y, ex, ey, 1.3)
      if (!solved) return
      gleam(ctx, '255, 190, 90', x + 0.5, foot - 27, 12 + Math.sin(t * 6))
      prop(ctx, 'znak-6', x + 0.5, foot - 27, { px: 6, py: 6, kx: 1.3 + Math.sin(t * 6) * 0.08 })
      if (Math.random() < 0.3) emit({ x: x + rand(-12, 12), y: foot - 38, vx: rand(-12, 12), vy: rand(-18, -6), color: '#ffe27a' })
      return
    }
    for (const dx of [-10, 10]) box(ctx, '#3a2117', x + dx, foot - 14, 3, 14)
    box(ctx, '#3a2117', x - 15, foot - 40, 31, 28)
    box(ctx, '#8a5a34', x - 14, foot - 39, 29, 26)
    box(ctx, '#e0b98c', x - 12, foot - 37, 25, 22)
    for (let i = 0; i < 22; i++) box(ctx, '#c99a68', x - 11 + ((i * 7) % 23), foot - 36 + ((i * 11) % 20), 1, 0.5)
    const pins = [[-7, -32], [5, -34], [-3, -23], [8, -24], [0, -29]]
    const shown = Math.min(5, Math.floor(progress * 7))
    for (let i = 0; i < shown; i++) {
      const [px, py] = [x + pins[i][0], foot + pins[i][1]]
      if (i === 4) continue
      box(ctx, '#3a2117', px - 3.5, py - 2.5, 8, 8)
      box(ctx, '#fffdf4', px - 2.5, py - 1.5, 6, 6)
      if (i % 2) {
        box(ctx, '#8b8fae', px - 1.5, py, 4, 0.5)
        box(ctx, '#8b8fae', px - 1.5, py + 1.5, 3, 0.5)
      } else {
        disc(ctx, '#3a2117', px + 0.5, py + 1.5, 2, 1.6)
        disc(ctx, '#e8476a', px + 0.5, py + 1.5, 1.4, 1.1)
      }
    }
    for (let i = 1; i < Math.min(4, shown); i++) line(ctx, '#d92f4b', x + pins[i - 1][0] + 0.5, foot + pins[i - 1][1] - 2, x + pins[i][0] + 0.5, foot + pins[i][1] - 2, 0.5)
    for (let i = 0; i < Math.min(4, shown); i++) disc(ctx, '#d92f4b', x + pins[i][0] + 0.5, foot + pins[i][1] - 2, 1)
    if (shown > 4) {
      // Zagadka rozwiązana
      const k = 1 + Math.sin(t * 6) * 0.08
      disc(ctx, '#3a2117', x + 0.5, foot - 27, 8 * k)
      disc(ctx, '#35b558', x + 0.5, foot - 27, 7 * k)
      line(ctx, '#ffffff', x - 3.5, foot - 27, x - 1, foot - 24.5, 2)
      line(ctx, '#ffffff', x - 1, foot - 24.5, x + 3.5, foot - 30, 2)
      if (Math.random() < 0.3) emit({ x: x + rand(-12, 12), y: foot - 38, vx: rand(-12, 12), vy: rand(-18, -6), color: '#ffe27a' })
    }
    const goal = pins[Math.min(3, shown)]
    const [px, py] = shown > 4 ? [hand.x + 3, hand.y - 5] : [x + goal[0] - 4, foot + goal[1] + 2 + Math.sin(t * 7)]
    line(ctx, '#3a2117', hand.x - 0.5, hand.y - 0.5, px, py, 2)
    line(ctx, '#fff6e8', hand.x, hand.y, px, py, 1)
  },

  // Faworytka toczy i zdobi wazon na kole garncarskim
  faworytka({ ctx, x, foot, hand, t, progress, emit }) {
    const wheel = prop(ctx, 'garncarstwo', x - 13, foot - 16)
    if (!wheel) {
    box(ctx, '#3a2117', x - 3, foot - 12, 8, 12)
    box(ctx, '#8a5a34', x - 2, foot - 12, 6, 11)
    disc(ctx, '#3a2117', x + 1, foot - 2, 11, 2.5)
    disc(ctx, '#a8703f', x + 1, foot - 2.3, 10, 1.7)
    disc(ctx, '#3a2117', x + 1, foot - 13, 13, 3)
    disc(ctx, '#c9b8a0', x + 1, foot - 13.5, 12, 2)
    for (let i = 0; i < 3; i++) box(ctx, '#8f7f6a', x + 1 + Math.cos(t * 9 + i * 2.1) * 10, foot - 13.5 + Math.sin(t * 9 + i * 2.1) * 1.3, 1.5, 0.5)
    }
    const grown = Math.min(1, progress * 2)
    const tall = 7 + grown * 17
    const width = (p: number) => {
      const lump = 8 * Math.sqrt(Math.max(0, 1 - p * p * 0.8))
      const vase = p > 0.88 ? 5.5 : p > 0.72 ? 3.4 : 4.5 + Math.sin(Math.min(1, p / 0.72) * Math.PI) * 5
      return lump + (vase - lump) * grown
    }
    const pot = own('rekwizyty/wazon.png')
    if (pot) {
      const [kx, ky, base] = [1.2 - grown * 0.2 + Math.sin(t * 9) * 0.01, tall / 27, foot - 14.3]
      const at = { kx, ky, px: 11, py: 27.6 }
      prop(ctx, 'wazon', x + 1, base, at)
      const coat = Math.max(0, Math.min(1, (progress - 0.5) / 0.38)) * (tall + 1)
      within(ctx, x - 12, base - coat, 26, coat + 1, () => prop(ctx, 'wazon-malowany', x + 1, base, at))
    } else for (const [color, extra] of [['#3a2117', 1], ['', 0]] as const) {
      for (let dy = extra ? -1 : 0; dy < tall; dy += 0.5) {
        const p = Math.max(0, dy / tall)
        const w = width(p) + extra
        // Od połowy pracy zjawiają się malowane pasy
        const drawn = progress > 0.5 + p * 0.38
        const stripe = p < 0.16 ? '#5aa9e6' : p < 0.32 ? '#ffd257' : p < 0.55 ? '#e8476a' : p < 0.72 ? '#53c07a' : '#b77be0'
        box(ctx, color || (drawn ? stripe : '#d98b5f'), x + 1 - w, foot - 15 - dy, w * 2, 0.5)
        if (!extra) {
          box(ctx, drawn ? '#fff6e0' : '#f0b083', x + 1 - w * 0.6, foot - 15 - dy, 1.5, 0.5)
          if (drawn && p > 0.38 && p < 0.48) for (let i = 0; i < 4; i++) box(ctx, '#ffffff', x + 1 + Math.sin(t * 2 + i * 1.57) * w * 0.8, foot - 15 - dy, 1, 0.5)
        }
      }
    }
    if (grown === 1 && !pot) box(ctx, '#3a2117', x - 3, foot - 15 - tall, 8, 1)
    const p = progress < 0.5 ? 0.5 + Math.sin(t * 3) * 0.3 : Math.min(0.9, (progress - 0.5) / 0.38)
    const [bx, by] = [x + 1 - width(p) - 1, foot - 15 - tall * p]
    line(ctx, '#3a2117', hand.x - 0.5, hand.y - 0.5, bx - 0.5, by - 0.5, 2)
    line(ctx, '#c98b52', hand.x, hand.y, bx, by, 1)
    if (progress > 0.5) disc(ctx, PAINTS[Math.floor(p * 5) % 5], bx, by, 1.7)
    if (Math.random() < 0.3) emit({ x: bx, y: by, vx: rand(-14, 4), vy: rand(-16, 0), color: progress > 0.5 ? PAINTS[Math.floor(rand(0, 5))] : '#d98b5f' })
    if (progress > 0.92 && Math.random() < 0.3) emit({ x: x + rand(-10, 12), y: foot - rand(16, 38), vy: -6, gravity: 0, color: '#ffffff', size: 2 })
  },

  // Konferencja stuka na maszynie do pisania
  konferencja({ ctx, x, foot, hand, t, progress, emit }) {
    const real = !!own('rekwizyty/maszyna.png')
    if (!real) {
      box(ctx, '#3a2117', x - 14, foot - 13, 30, 4)
      box(ctx, '#a8703f', x - 13, foot - 12, 28, 2)
      for (const dx of [-12, 11]) box(ctx, '#3a2117', x + dx, foot - 9, 3, 9)
    }
    const line_ = Math.min(7, Math.floor(progress * 8))
    const column = Math.floor((progress * 8 - line_) * 12)
    const slide = 5 - Math.min(11, column) * 0.8
    // Kartka wysuwa się w górę z każdą linijką
    const tall = 6 + line_ * 2.4
    const tap = Math.floor(t * 14)
    if (real) {
      const from = foot - 27 - tall
      within(ctx, x - 12, from, 30, tall, () => prop(ctx, 'wydruk', x - 6 + slide, from))
      prop(ctx, 'maszyna', x - 15, foot - 37)
      rod(ctx, '#3a2117', '#a56c40', hand.x, hand.y, x - 8 + (tap % 5) * 2, foot - 20 + (tap % 2) * 2, 1.6)
      if (Math.random() < 0.15) emit({ x: x + rand(-6, 8), y: foot - 32, vx: rand(-8, 8), vy: rand(-22, -12), gravity: 6, life: 1.2, color: '#4a4f78' })
      return
    }
    box(ctx, '#3a2117', x - 7 + slide, foot - 27 - tall, 16, tall + 3)
    box(ctx, '#fffdf4', x - 6 + slide, foot - 26 - tall, 14, tall + 2)
    for (let i = 0; i <= line_; i++) {
      const wide = i === line_ ? Math.min(11, column) : 11 - ((i * 5) % 4)
      box(ctx, i ? '#4a4f78' : '#c4483c', x - 4.5 + slide, foot - 24 - tall + i * 2.4, wide, 1)
    }
    box(ctx, '#3a2117', x - 11 + slide * 0.6, foot - 28, 24, 5)
    box(ctx, '#5b5f7d', x - 10 + slide * 0.6, foot - 27, 22, 3)
    box(ctx, '#3a2117', x - 11, foot - 24, 24, 12)
    box(ctx, '#3f9a8b', x - 10, foot - 23, 22, 10)
    box(ctx, '#6ed3c3', x - 10, foot - 23, 22, 1.5)
    for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) disc(ctx, (row * 6 + i) === (tap * 5) % 12 ? '#ffd257' : '#fff6e8', x - 7 + i * 3.2 + row, foot - 19 + row * 3.4, 1.1)
    line(ctx, '#3a2117', hand.x, hand.y, x - 8 + (tap % 5) * 2, foot - 18 + (tap % 2) * 2, 2)
    if (column > 10 && Math.random() < 0.5) emit({ x: x + 13, y: foot - 29, vx: rand(4, 16), vy: -14, color: '#ffe27a' })
    if (Math.random() < 0.15) emit({ x: x + rand(-6, 8), y: foot - 28, vx: rand(-8, 8), vy: rand(-22, -12), gravity: 6, life: 1.2, color: '#4a4f78' })
  },

  // Pestka miesza pomysły w kotle, aż wyskoczy gwiazda
  pestka({ ctx, x, foot, hand, t, progress, emit }) {
    const brew = ['#53c07a', '#5aa9e6', '#b77be0', '#ff7fae'][Math.min(3, Math.floor(progress * 4.4))]
    const pot = own('rekwizyty/kociol.png')
    if (pot) {
      gleam(ctx, '255, 90, 20', x + 1, foot - 3, 17 + Math.sin(t * 9) * 1.5, 7)
      prop(ctx, 'kociol', x - 14, foot - 40)
      gleam(ctx, '70, 200, 70', x + 1, foot - 25, 12 + Math.sin(t * 4), 4)
      for (let i = 0; i < 4; i++) {
        const life = (t * 0.7 + i / 4) % 1
        prop(ctx, 'banka', x - 7 + i * 5, foot - 26 - life * 7, { px: 10, py: 10, kx: (0.6 + life * 1.3) / 9.5 })
      }
    } else for (let i = 0; i < 5; i++) {
      const tall = 3 + Math.abs(Math.sin(t * 9 + i * 1.7)) * 4
      box(ctx, '#ff8a3c', x - 7 + i * 3.6, foot - tall, 3, tall)
      box(ctx, '#ffd257', x - 6.5 + i * 3.6, foot - tall * 0.5, 2, tall * 0.5)
    }
    if (!pot) {
    disc(ctx, '#3a2117', x + 1, foot - 13, 13, 9.5)
    disc(ctx, '#4a4766', x + 1, foot - 13, 12, 8.5)
    disc(ctx, '#77749a', x - 5, foot - 14, 2, 4)
    disc(ctx, '#3a2117', x + 1, foot - 21, 13, 3.6)
    disc(ctx, brew, x + 1, foot - 21, 11.5, 2.5)
    for (let i = 0; i < 4; i++) {
      const life = (t * 0.9 + i / 4) % 1
      disc(ctx, '#ffffff', x - 6 + i * 4.6, foot - 21 - life * 2, 0.6 + life)
      disc(ctx, brew, x - 6 + i * 4.6, foot - 21 - life * 2, 0.2 + life * 0.8)
    }
    }
    const stir = Math.cos(t * 4) * 6
    line(ctx, '#3a2117', hand.x, hand.y - 1, x + 1 + stir - 5, foot - 31, 2)
    line(ctx, '#3a2117', x - 4 + stir, foot - 33, x + 1 + stir, foot - 21, 3)
    line(ctx, '#c98b52', x - 3.5 + stir, foot - 32.5, x + 1.5 + stir, foot - 21, 1.5)
    if (Math.random() < 0.4) emit({ x: x + rand(-8, 10), y: foot - 24, vx: rand(-5, 5), vy: rand(-20, -10), gravity: 0, life: 1, color: brew, size: 2 })
    const star = Math.max(0, Math.min(1, (progress - 0.82) * 8))
    if (star) {
      const y = foot - 24 - star * 16 + Math.sin(t * 4)
      if (pot) gleam(ctx, '255, 200, 90', x + 4, y, 13 * star)
      if (!prop(ctx, 'znak-6', x + 4, y, { px: 6, py: 6, kx: 1.4 * star, turn: Math.sin(t * 3) * 0.2 })) for (const [color, k] of [['#3a2117', 1.2], ['#ffd257', 1]] as const) {
        for (let dy = -7; dy < 7; dy += 0.5) {
          const w = dy < -2 ? (dy + 7) * 0.45 : dy < 1 ? 7 - (dy + 2) * 1.1 : 3.4 + (dy - 1) * 0.35
          box(ctx, color, x + 4 - w * k * star, y + dy * k * star, w * 2 * k * star, 1)
        }
      }
      if (Math.random() < 0.5) emit({ x: x + 4 + rand(-9, 9), y: y + rand(-8, 8), vy: -4, gravity: 0, color: '#fff6c8', size: 2 })
    }
  }
}

/** Czynności w pracy, po kolei. */
export const WORK = Object.fromEntries((Object.keys(JOBS) as AgentId[]).map((id) => [id, [JOBS[id], MORE[id]]])) as Record<AgentId, Job[]>

type Rest = (scene: Omit<Scene, 'progress'>) => void

/** Odpoczynek po pracy, też każda inaczej. */
export const RESTS: Record<AgentId, Rest> = {
  // Drzemka: literki Z
  klapsa({ ctx, x, foot, t }) {
    for (let i = 0; i < 3; i++) {
      const at = (t * 0.45 + i / 3) % 1
      ctx.globalAlpha = 1 - at
      const [zx, zy] = [x - 6 + at * 10 + Math.sin(at * 9) * 2, foot - 30 - at * 16]
      if (sleek(ctx)) for (const [ax, ay, bx, by] of [[0, 0, 3, 0], [3, 0, 0, 4], [0, 4, 3, 4]]) line(ctx, '#ffffff', zx + ax, zy + ay, zx + bx, zy + by, 0.6)
      else art(ctx, ['www', '..w', '.w.', 'w..', 'www'].slice(0, 5), { w: '#ffffff' }, zx, zy)
      ctx.globalAlpha = 1
    }
  },
  // Herbatka
  lukasowka({ ctx, hand, t }) {
    const lift = Math.sin(t * 0.9) > 0.5 ? 4 : 0
    const [x, y] = [hand.x - lift, hand.y - 4 - lift]
    if (!prop(ctx, 'herbata', x - 1.5, y - 3)) {
      box(ctx, '#3a2117', x - 1, y - 1, 9, 7)
      box(ctx, '#fff6e8', x, y, 6, 5)
      box(ctx, '#b86b3a', x, y, 6, 1)
    }
    for (let i = 0; i < 3; i++) box(ctx, '#ffffff', x + 2 + Math.sin(t * 3 + i) * 1.5, y - 4 - i * 2)
  },
  // Wąchanie kwiatka
  faworytka({ ctx, hand, t, emit }) {
    const [x, y] = [hand.x + 1, hand.y - 10]
    if (!prop(ctx, 'kwiatek', hand.x, hand.y, { px: 5, py: 13.8, turn: Math.sin(t) * 0.08 })) {
      line(ctx, '#2f8f4e', hand.x, hand.y, hand.x + 1, hand.y - 8)
      for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) box(ctx, '#ff7fae', x + dx - 1, y + dy - 1, 2, 2)
      box(ctx, '#ffd257', x - 1, y - 1, 2, 2)
    }
    if (Math.random() < 0.05) emit({ x, y: y - 3, vx: rand(-4, 4), vy: -9, gravity: 0, life: 1.6, color: '#ff9ccf', size: 2 })
    if (Math.sin(t) > 0.99) emit({ x, y, color: '#ffffff' })
  },
  // Lektura
  konferencja({ ctx, hand, t }) {
    const [x, y] = [hand.x - 5, hand.y - 6]
    if (prop(ctx, 'ksiazka', x - 2.5, y - 2)) return
    const turn = t % 4 < 0.4
    box(ctx, '#3a2117', x - 1, y - 1, 15, 10)
    box(ctx, '#4d62c9', x, y, 13, 8)
    box(ctx, '#fff6dc', x + 1, y, 5, 7)
    box(ctx, '#fff6dc', x + 7, y - (turn ? 3 : 0), 5, 7)
    for (let i = 1; i < 6; i += 2) box(ctx, '#8b8fae', x + 2, y + i, 3, 1)
  },
  // Opalanie z motylem na listku
  pestka({ ctx, x, foot, t }) {
    const open = Math.sin(t * 5) > 0 ? 3 : 1
    const [bx, by] = [x - 9, foot - 37]
    if (prop(ctx, 'motyl', bx, by, { kx: 0.25 + Math.abs(Math.sin(t * 5)) * 0.35, ky: 0.6, px: 8, py: 6 })) return
    box(ctx, '#ffb27a', bx - open, by, open, 3)
    box(ctx, '#ffb27a', bx + 1, by, open, 3)
    box(ctx, '#3a2117', bx, by, 1, 3)
  }
}

const BUBBLE = { b: '#3a2117', w: '#fffdf4' }
const FRAME = ['.bbbbbbbbb.', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', '.bbbwwbbbb.', '...bwb.....', '....b......']
const ICONS: Record<string, [string[], string]> = {
  '!': [['.xx.', '.xx.', '.xx.', '....', '.xx.'], '#e8476a'],
  '…': [['.....', '.....', 'x.x.x'], '#5b5f7d'],
  '♪': [['..xxx', '..x.x', '..x.x', 'xxxxx', 'xx.xx'], '#6b62c9'],
  '♥': [['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..'], '#e8476a'],
  '?': [['.xx.', 'x..x', '..x.', '....', '..x.'], '#3a7bd5'],
  '★': [['..x..', '.xxx.', 'xxxxx', '.xxx.', '.x.x.'], '#e0a52c']
}

/** Kolejność znaków w paczce: znak-1.png to wykrzyknik. */
const SIGNS = ['!', '…', '♪', '♥', '?', '★']

export function emote(ctx: Ctx, icon: string, x: number, y: number): void {
  const [rows, color] = ICONS[icon]
  if (sleek(ctx) && own(`rekwizyty/znak-${SIGNS.indexOf(icon) + 1}.png`)) {
    gleam(ctx, '214, 190, 150', x + 5.5, y - 6, 9)
    prop(ctx, `znak-${SIGNS.indexOf(icon) + 1}`, x - 0.5, y - 12)
    return
  }
  art(ctx, FRAME, BUBBLE, x, y - 11)
  art(ctx, rows, { x: color }, x + Math.round((11 - rows[0].length) / 2), y - 9)
}
