import type { AgentId } from '../../../shared/types'
import { art, box, disc, line, type Ctx } from './pixel'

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

/** Każda gruszka pracuje po swojemu. */
export const JOBS: Record<AgentId, (scene: Scene) => void> = {
  // Klapsa muruje wieżyczkę
  klapsa({ ctx, x, foot, hand, t, progress, emit }) {
    const rows = Math.min(6, Math.ceil(progress * 7))
    for (let i = 0; i < rows; i++) {
      const y = foot - 3 - i * 3
      box(ctx, '#23202e', x - 7, y - 1, 14, 4)
      box(ctx, '#d98b5f', x - 6, y, 12, 2)
      box(ctx, '#a85f3d', x - 6 + (i % 2 ? 3 : 6), y, 1, 2)
      box(ctx, '#f0b083', x - 6, y, 12, 1)
    }
    if (progress > 0.88) {
      box(ctx, '#23202e', x, foot - 28, 1, 8)
      box(ctx, '#ffd257', x + 1, foot - 28 + Math.round(Math.sin(t * 8) * 0.6), 5, 3)
    }
    const down = Math.sin(t * 11) > 0
    const [hx, hy] = down ? [hand.x + 5, hand.y - 1] : [hand.x + 1, hand.y - 10]
    line(ctx, '#8a5a34', hand.x, hand.y, hx, hy, 2)
    box(ctx, '#23202e', hx - 2, hy - 4, 7, 6)
    box(ctx, '#aeb7c4', hx - 1, hy - 3, 5, 4)
    if (down && Math.random() < 0.5) emit({ x: x - 3, y: foot - 3 - rows * 3, vx: rand(-14, 14), vy: rand(-24, -10), color: '#ffe27a' })
  },

  // Lukasówka tropi robaka lupą
  lukasowka({ ctx, x, foot, hand, t, progress, emit }) {
    const caught = progress > 0.85
    const bugX = x + Math.sin(t * 1.9) * 7
    if (!caught) {
      const step = Math.floor(t * 9) % 2
      disc(ctx, '#23202e', bugX, foot - 3, 4, 3)
      disc(ctx, '#e8476a', bugX, foot - 3, 3, 2)
      box(ctx, '#23202e', bugX, foot - 5, 1, 4)
      for (const dx of [-3, 0, 2]) box(ctx, '#23202e', bugX + dx + step, foot - 1, 1, 1)
    } else if (Math.random() < 0.5) emit({ x: bugX, y: foot - 4, vx: rand(-16, 16), vy: rand(-20, -4), color: '#ffffff', size: 2 })
    const [lx, ly] = [bugX - 1, foot - 13 + Math.sin(t * 3)]
    line(ctx, '#8a5a34', hand.x, hand.y, lx - 4, ly + 4, 2)
    disc(ctx, '#23202e', lx, ly, 7)
    disc(ctx, '#f2c14e', lx, ly, 6)
    disc(ctx, '#d9f4ff', lx, ly, 4)
    box(ctx, '#ffffff', lx - 2, ly - 2, 2, 1)
    if (!caught) disc(ctx, '#e8476a', lx, ly + 1, 2)
    else art(ctx, ['....g', '...gg', 'g.gg.', 'ggg..', '.g...'], { g: '#2f9e55' }, lx - 2, ly - 2)
  },

  // Faworytka maluje obraz
  faworytka({ ctx, x, foot, hand, t, progress, emit }) {
    line(ctx, '#6d4432', x - 6, foot - 1, x - 1, foot - 26)
    line(ctx, '#6d4432', x + 8, foot - 1, x + 3, foot - 26)
    box(ctx, '#23202e', x - 8, foot - 24, 19, 16)
    box(ctx, '#fff9ec', x - 7, foot - 23, 17, 14)
    const cells = Math.floor(progress * 72)
    for (let i = 0; i < cells; i++) {
      const [cx, cy] = [i % 8, Math.floor(i / 8)]
      const sun = (cx - 5) ** 2 + (cy - 2) ** 2 < 4
      const color = sun ? '#ffd257' : cy > 5 ? '#53c07a' : cy > 4 && cx < 4 ? '#b77be0' : '#8fd0ff'
      box(ctx, color, x - 7 + cx * 2, foot - 23 + cy * 1.5, 2, 2)
    }
    const [bx, by] = [x - 5 + (Math.sin(t * 6) + 1) * 5, foot - 20 + progress * 10 + Math.sin(t * 13) * 2]
    const paint = PAINTS[Math.floor(t) % PAINTS.length]
    line(ctx, '#c98b52', hand.x, hand.y, bx, by, 1)
    box(ctx, paint, bx, by - 1, 3, 3)
    if (Math.random() < 0.25) emit({ x: bx, y: by, vx: rand(-12, 12), vy: rand(-16, 0), color: paint })
  },

  // Konferencja pisze wielką księgę
  konferencja({ ctx, x, foot, hand, t, progress, emit }) {
    box(ctx, '#23202e', x - 2, foot - 10, 6, 10)
    box(ctx, '#8a5a34', x - 1, foot - 10, 4, 9)
    box(ctx, '#23202e', x - 9, foot - 21, 20, 12)
    box(ctx, '#c4483c', x - 8, foot - 20, 18, 10)
    box(ctx, '#fff6dc', x - 7, foot - 20, 7, 9)
    box(ctx, '#fff6dc', x + 1, foot - 20, 8, 9)
    const written = Math.floor(progress * 48)
    for (let i = 0; i < written; i++) {
      const page = i < 24 ? x - 6 : x + 2
      box(ctx, '#6a6f8f', page + (i % 6), foot - 18 + Math.floor((i % 24) / 6) * 2, i % 5 ? 1 : 0, 1)
    }
    const [qx, qy] = [(written < 24 ? x - 6 : x + 2) + (written % 6), foot - 18 + Math.floor((written % 24) / 6) * 2 + (Math.sin(t * 20) > 0 ? 0 : -1)]
    line(ctx, '#23202e', qx, qy, qx + 2, qy - 3)
    line(ctx, '#ffffff', qx + 2, qy - 4, qx + 6, qy - 11, 2)
    line(ctx, '#23202e', hand.x, hand.y, qx, qy - 3)
    if (Math.random() < 0.12) emit({ x: x + rand(-6, 8), y: foot - 21, vx: rand(-5, 5), vy: rand(-16, -9), gravity: 0, life: 1.6, color: '#fff6dc', size: 3 })
  },

  // Pestka podlewa pomysły
  pestka({ ctx, x, foot, hand, t, progress, emit }) {
    const height = Math.round(2 + progress * 17)
    disc(ctx, '#6b432b', x + 3, foot - 1, 8, 2)
    line(ctx, '#2f8f4e', x + 3, foot - 2, x + 3 + Math.sin(t * 2) * (height / 12), foot - 2 - height, 2)
    for (let i = 5; i < height; i += 5) box(ctx, '#53c07a', x + (i % 2 ? -1 : 5), foot - 2 - i, 4, 2)
    if (progress > 0.7) {
      const [fx, fy] = [x + 4 + Math.sin(t * 2) * 1.4, foot - 4 - height]
      for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) disc(ctx, '#ff9ccf', fx + dx, fy + dy, 2)
      disc(ctx, '#ffd257', fx, fy, 2)
    }
    const [cx, cy] = [hand.x, hand.y - 6 + Math.sin(t * 3)]
    box(ctx, '#23202e', cx - 5, cy - 3, 9, 8)
    box(ctx, '#5aa9e6', cx - 4, cy - 2, 7, 6)
    line(ctx, '#23202e', cx + 4, cy + 1, cx + 7, cy - 3, 2)
    emit({ x: cx + 8, y: cy - 3, vx: rand(2, 9), vy: rand(-3, 5), gravity: 70, life: 0.6, color: '#a5e1ff' })
  }
}

type Rest = (scene: Omit<Scene, 'progress'>) => void

/** Odpoczynek po pracy, też każda inaczej. */
export const RESTS: Record<AgentId, Rest> = {
  // Drzemka: literki Z
  klapsa({ ctx, x, foot, t }) {
    for (let i = 0; i < 3; i++) {
      const at = (t * 0.45 + i / 3) % 1
      ctx.globalAlpha = 1 - at
      art(ctx, ['www', '..w', '.w.', 'w..', 'www'].slice(0, 5), { w: '#ffffff' }, x - 6 + at * 10 + Math.sin(at * 9) * 2, foot - 30 - at * 16)
      ctx.globalAlpha = 1
    }
  },
  // Herbatka
  lukasowka({ ctx, hand, t }) {
    const lift = Math.sin(t * 0.9) > 0.5 ? 4 : 0
    const [x, y] = [hand.x - lift, hand.y - 4 - lift]
    box(ctx, '#23202e', x - 1, y - 1, 9, 7)
    box(ctx, '#fff6e8', x, y, 6, 5)
    box(ctx, '#b86b3a', x, y, 6, 1)
    for (let i = 0; i < 3; i++) box(ctx, '#ffffff', x + 2 + Math.sin(t * 3 + i) * 1.5, y - 4 - i * 2)
  },
  // Wąchanie kwiatka
  faworytka({ ctx, hand, t, emit }) {
    line(ctx, '#2f8f4e', hand.x, hand.y, hand.x + 1, hand.y - 8)
    const [x, y] = [hand.x + 1, hand.y - 10]
    for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) box(ctx, '#ff7fae', x + dx - 1, y + dy - 1, 2, 2)
    box(ctx, '#ffd257', x - 1, y - 1, 2, 2)
    if (Math.random() < 0.05) emit({ x, y: y - 3, vx: rand(-4, 4), vy: -9, gravity: 0, life: 1.6, color: '#ff9ccf', size: 2 })
    if (Math.sin(t) > 0.99) emit({ x, y, color: '#ffffff' })
  },
  // Lektura
  konferencja({ ctx, hand, t }) {
    const [x, y] = [hand.x - 5, hand.y - 6]
    const turn = t % 4 < 0.4
    box(ctx, '#23202e', x - 1, y - 1, 15, 10)
    box(ctx, '#4d62c9', x, y, 13, 8)
    box(ctx, '#fff6dc', x + 1, y, 5, 7)
    box(ctx, '#fff6dc', x + 7, y - (turn ? 3 : 0), 5, 7)
    for (let i = 1; i < 6; i += 2) box(ctx, '#8b8fae', x + 2, y + i, 3, 1)
  },
  // Opalanie z motylem na listku
  pestka({ ctx, x, foot, t }) {
    const open = Math.sin(t * 5) > 0 ? 3 : 1
    const [bx, by] = [x - 9, foot - 37]
    box(ctx, '#ffb27a', bx - open, by, open, 3)
    box(ctx, '#ffb27a', bx + 1, by, open, 3)
    box(ctx, '#23202e', bx, by, 1, 3)
  }
}

const BUBBLE = { b: '#23202e', w: '#fffdf4' }
const FRAME = ['.bbbbbbbbb.', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', 'bwwwwwwwwwb', '.bbbwwbbbb.', '...bwb.....', '....b......']
const ICONS: Record<string, [string[], string]> = {
  '!': [['.xx.', '.xx.', '.xx.', '....', '.xx.'], '#e8476a'],
  '…': [['.....', '.....', 'x.x.x'], '#5b5f7d'],
  '♪': [['..xxx', '..x.x', '..x.x', 'xxxxx', 'xx.xx'], '#6b62c9'],
  '♥': [['.x.x.', 'xxxxx', 'xxxxx', '.xxx.', '..x..'], '#e8476a'],
  '?': [['.xx.', 'x..x', '..x.', '....', '..x.'], '#3a7bd5'],
  '★': [['..x..', '.xxx.', 'xxxxx', '.xxx.', '.x.x.'], '#e0a52c']
}

export function emote(ctx: Ctx, icon: string, x: number, y: number): void {
  const [rows, color] = ICONS[icon]
  art(ctx, FRAME, BUBBLE, x, y - 11)
  art(ctx, rows, { x: color }, x + Math.round((11 - rows[0].length) / 2), y - 9)
}
