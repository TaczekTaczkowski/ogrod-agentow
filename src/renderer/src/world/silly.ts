import { fruit } from './idol'
import { emote, type Emit } from './jobs'
import type { Frame } from './hero'
import type { Pose } from './pear'
import { box, disc, INK, noise, type Ctx } from './pixel'
import { prop, within } from './prop'
import { ctxAlpha } from './space'

interface Stage {
  ctx: Ctx
  /** Środek gruszki i poziom ziemi. */
  mid: number
  foot: number
  /** Wymiary gruszki i środek jej taczki. */
  frame: Frame
  tub: number
  /** Czas od początku i do końca wygłupu, w sekundach. */
  at: number
  rest: number
  t: number
  pose: Pose
  emit: Emit
}

export interface Trick {
  dx?: number
  up?: number
  turn?: number
  /** Obrót wokół brzucha zamiast wokół stóp. */
  belly?: boolean
  /** Siedzi w taczce, więc taczka ją zasłania. */
  inCart?: boolean
  front?: () => void
}

const ease = (value: number) => Math.max(0, Math.min(1, value))

function steps(pose: Pose, beat: number): void {
  pose.left = Math.max(0, beat) * 3
  pose.right = Math.max(0, -beat) * 3
}

/** Wygłupy gruszek, które akurat nie mają pracy. Taczka zawsze stoi w miejscu. */
export const SILLY = {
  // Żongluje małymi gruszkami
  juggle: {
    length: 6,
    play({ ctx, mid, foot, frame, t, pose }): Trick {
      Object.assign(pose, { eyes: 'wide', look: Math.round(Math.sin(t * 5)), hands: 'up' })
      steps(pose, Math.sin(t * 5))
      return {
        front: () => {
          for (let i = 0; i < 3; i++) {
            const p = (t * 0.85 + i / 3) % 1
            fruit(ctx, mid + (i % 2 ? 1 : -1) * (p * 2 - 1) * (frame.wide + 4), foot - 16 - Math.sin(p * Math.PI) * 34, i, (i % 2 ? 1 : -1) * p * Math.PI * 2)
          }
        }
      }
    }
  },
  // Salto z przysiadem
  flip: {
    length: 1.8,
    play({ at, pose }): Trick {
      const p = ease((at - 0.3) / 0.85)
      Object.assign(pose, { bob: at < 0.3 ? 3 : 0, eyes: p > 0 && p < 1 ? 'closed' : 'happy', mouth: 'open', hands: 'up' })
      return { up: Math.sin(p * Math.PI) * 20, turn: -p * Math.PI * 2, belly: true }
    }
  },
  // Stoi na głowie i macha nogami, aż się przewróci
  headstand: {
    length: 5.5,
    play({ at, rest, t, pose }): Trick {
      const over = ease(at * 2) * ease(rest * 2)
      steps(pose, Math.sin(t * 7))
      Object.assign(pose, { eyes: over < 1 ? 'closed' : 'wide', mouth: 'open', hands: 'up' })
      return { turn: Math.PI * over + (over === 1 ? Math.sin(t * 3) * 0.12 : 0), belly: true, up: Math.sin(over * Math.PI) * 9 }
    }
  },
  // Balon z gumy, który pęka na buzi
  gum: {
    length: 5,
    play({ ctx, mid, foot, frame, at, t, pose }): Trick {
      const size = at < 3.4 ? 1 + ease(at / 3.2) * 10 + Math.sin(t * 7) * 0.4 : 0
      Object.assign(pose, { eyes: size ? 'wide' : at < 3.8 ? 'closed' : 'wide', mouth: 'open', bob: size ? 0 : 1 })
      return {
        front: () => {
          const y = foot - frame.mouth
          if (size) {
            if (prop(ctx, 'guma', mid, y, { kx: size / 9.6, px: 10, py: 10 })) return
            disc(ctx, '#c94c3a', mid, y, size + 0.7)
            disc(ctx, '#ff8f70', mid, y, size)
            disc(ctx, '#ffd9bf', mid - size * 0.3, y - size * 0.35, size * 0.35)
            return
          }
          const burst = ease((at - 3.4) / 0.5)
          ctxAlpha(ctx, 1 - burst, () => {
            for (let i = 0; i < 14; i++) disc(ctx, i % 2 ? '#ff8f70' : '#ffd9bf', mid + Math.cos(i * 0.45) * (9 + burst * 14), y + Math.sin(i * 0.45) * (9 + burst * 14), 1.8)
          })
          for (const [dx, dy] of [[-6, -5], [5, -1], [0, 3]]) disc(ctx, '#ff8f70', mid + dx, y + dy, 2, 1.3)
        }
      }
    }
  },
  // Kręci hula-hoop
  hoop: {
    length: 5.5,
    play({ ctx, mid, foot, frame, t, pose }): Trick {
      Object.assign(pose, { eyes: 'happy', hands: 'up' })
      const r = frame.wide + 5.5
      const dx = Math.sin(t * 9) * 2
      return {
        dx,
        turn: Math.sin(t * 9) * 0.08,
        front: () => {
          const [x, y] = [mid + dx + Math.sin(t * 9) * 3, foot - 10 + Math.cos(t * 9)]
          const tyl = () => void prop(ctx, 'obrecz-tyl', x, y, { px: 20, py: 6, kx: r / 18, ky: 1 })
          within(ctx, x - r - 4, y - 10, 9.5, 20, tyl)
          within(ctx, x + r - 5.5, y - 10, 9.5, 20, tyl)
          if (prop(ctx, 'obrecz-przod', x, y, { px: 20, py: 6, kx: r / 18, ky: 1 })) return
          for (const [color, size] of [[INK, 2], ['#5ad1e6', 1]] as const) {
            for (let a = 0; a < Math.PI * 2; a += 0.05) {
              // Tył obręczy chowa się za brzuszkiem
              if (Math.sin(a) < 0 && Math.abs(Math.cos(a)) < (r - 5) / r) continue
              const stripe = size === 1 && Math.floor((a + t * 9) * 2) % 2 ? '#ff8f70' : color
              box(ctx, stripe, x + Math.cos(a) * r - size / 2, y + Math.sin(a) * 4 - size / 2, size, size)
            }
          }
        }
      }
    }
  },
  // Wskakuje do swojej taczki i udaje, że to statek
  ride: {
    length: 6.5,
    play({ ctx, mid, foot, frame, tub, at, rest, t, pose }): Trick {
      const p = ease(at / 0.6) * ease(rest / 0.6)
      const up = Math.sin(p * Math.PI) * 14 + p * 25 + (p === 1 ? Math.abs(Math.sin(t * 5)) * 2 : 0)
      Object.assign(pose, { eyes: 'happy', mouth: 'open', hands: 'up' })
      return {
        dx: p * tub,
        up,
        turn: p === 1 ? Math.sin(t * 5) * 0.08 : 0,
        inCart: p > 0.6,
        front: p === 1 ? () => emote(ctx, Math.floor(at) % 2 ? '♪' : '★', mid + tub + 10, foot - 51 - frame.crest) : undefined
      }
    }
  },
  // Taniec z obrotami
  dance: {
    length: 5,
    play({ ctx, mid, foot, frame, at, t, pose }): Trick {
      steps(pose, Math.sin(t * 9))
      Object.assign(pose, { eyes: 'happy', mouth: 'open', hands: 'up', flip: Math.floor(at * 1.6) % 2 === 1 })
      const dx = Math.sin(t * 4.5) * 5
      return { dx, up: Math.abs(Math.sin(t * 9)) * 3, turn: Math.sin(t * 4.5) * 0.16, front: () => emote(ctx, '♪', mid + dx - 6, foot - 39 - frame.crest) }
    }
  },
  // Motyl siada na nosie i kończy się kichnięciem
  butterfly: {
    length: 6,
    play({ ctx, mid, foot, frame, at, t, pose }): Trick {
      const nose = foot - frame.mouth - 4
      const boom = at - 4.2
      const near = ease(at / 2)
      const away = Math.max(0, boom)
      const [x, y] = [mid + (1 - near) * 34 + Math.sin(t * 4) * 5 * (1 - near) + away * 40, nose - (1 - near) * 24 - away * 34 + Math.sin(t * 6) * (near < 1 ? 3 : 0)]
      if (boom < -1.2) Object.assign(pose, { eyes: near < 1 ? 'open' : 'wide', look: near < 1 ? 1 : 0 })
      else if (boom < 0) Object.assign(pose, { eyes: 'closed', mouth: 'open', bob: -(boom + 1.2) * 1.5 })
      else Object.assign(pose, { eyes: boom < 0.5 ? 'closed' : 'wide', bob: boom < 0.4 ? 5 : 0, mouth: 'open' })
      return {
        turn: boom < -1.2 ? 0 : boom < 0 ? -(boom + 1.2) * 0.12 : boom < 0.4 ? 0.28 : 0,
        front: () => {
          if (boom > 0 && boom < 0.7) {
            ctxAlpha(ctx, 1 - boom / 0.7, () => {
              for (let i = 0; i < 14; i++) box(ctx, i % 2 ? '#bfe9ff' : '#ffffff', mid + 8 + boom * (18 + noise(i) * 26), nose + 3 + (noise(i + 5) - 0.4) * 28 * boom, 1.5, 1.5)
            })
          }
          const wing = 1.2 + Math.abs(Math.sin(t * (near < 1 || boom > 0 ? 18 : 3))) * 3
          if (prop(ctx, 'motyl', x, y, { kx: 0.25 + wing * 0.18, ky: 0.95, px: 8, py: 6 })) return
          for (const side of [-1, 1]) {
            disc(ctx, INK, x + side * wing * 0.9, y - 1, wing + 0.6, 3)
            disc(ctx, '#ff9d5c', x + side * wing * 0.9, y - 1, wing, 2.4)
            disc(ctx, '#ffe27a', x + side * wing * 0.9, y - 1.5, wing * 0.4, 1)
          }
          box(ctx, INK, x - 0.5, y - 3.5, 1, 5.5)
        }
      }
    }
  },
  // Kręci się jak bączek, a potem widzi gwiazdki
  dizzy: {
    length: 5,
    play({ ctx, mid, foot, frame, at, rest, t, pose }): Trick {
      const spinning = at < 2
      Object.assign(pose, spinning ? { flip: Math.floor(at * at * 5) % 2 === 1, eyes: 'happy', mouth: 'open', hands: 'up' } : { eyes: 'closed', mouth: 'open', bob: 2 })
      const sway = spinning ? 0 : Math.sin(t * 3.4) * ease(rest)
      return {
        dx: sway * 3,
        turn: sway * 0.2,
        front: spinning
          ? undefined
          : () => {
              for (let i = 0; i < 4; i++) {
                const a = t * 4 + i * 1.57
                const [x, y] = [mid + sway * 9 + Math.cos(a) * 12, foot - 38 - frame.crest + Math.sin(a) * 3]
                if (prop(ctx, 'znak-6', x, y, { kx: 0.5, px: 6, py: 6 })) continue
                box(ctx, INK, x - 2, y - 1, 4, 2)
                box(ctx, INK, x - 1, y - 2, 2, 4)
                box(ctx, '#ffd257', x - 1.5, y - 0.5, 3, 1)
                box(ctx, '#ffd257', x - 0.5, y - 1.5, 1, 3)
              }
            }
      }
    }
  },
  // Puszcza bańki mydlane
  bubbles: {
    length: 7,
    play({ ctx, mid, foot, frame, at, t, pose }): Trick {
      Object.assign(pose, { mouth: 'open', look: 1, eyes: Math.sin(t * 2) > 0 ? 'open' : 'happy' })
      return {
        front: () => {
          for (let i = 0; i < 9; i++) {
            const life = (at - i * 0.6) / 2.6
            if (life <= 0 || life >= 1) continue
            const r = 1.5 + noise(i) * 3.5
            const [x, y] = [mid + 6 + life * (12 + noise(i + 3) * 20) + Math.sin(t * 2 + i) * 2, foot - frame.mouth - life * (22 + noise(i + 6) * 18)]
            if (prop(ctx, 'banka', x, y, { kx: r / 9.5, px: 10, py: 10 })) continue
            ctxAlpha(ctx, 0.45, () => disc(ctx, ['#bfe9ff', '#ffd3ec', '#d9ccff'][i % 3], x, y, r))
            for (let a = 0; a < 6.28; a += 0.25) box(ctx, '#ffffff', x + Math.cos(a) * r, y + Math.sin(a) * r, 0.5, 0.5)
            box(ctx, '#ffffff', x - r * 0.5, y - r * 0.5, 1, 1)
          }
        }
      }
    }
  }
} satisfies Record<string, { length: number; play: (stage: Stage) => Trick }>

export type Silly = keyof typeof SILLY
export const SILLY_KINDS = Object.keys(SILLY) as Silly[]
