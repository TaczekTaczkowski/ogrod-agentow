import { blit, box, disc, layer, line, outlined, type Ctx, FINE } from './pixel'
import { squirrelFile } from '../../../shared/packs'
import { remember, skin } from './skin'

const FUR = '#d9713a'
const LIGHT = '#f2a263'
const DARK = '#a94e25'
const CREAM = '#ffe9c9'
const EDGE = '#3f1d1a'
const W = 30
const H = 26
const FOOT = 23

type Frame = 'runA' | 'runB' | 'sitA' | 'sitB'
const frames = remember<Frame, HTMLCanvasElement>()

/** Puszysty ogon z kółek wzdłuż łuku. */
function tail(c: Ctx, points: number[][]): void {
  for (const [grow, color, shift] of [[0, DARK, 0], [-0.7, FUR, -0.3], [-1.9, LIGHT, -0.8]] as const) {
    for (let i = 0; i < points.length - 1; i++) {
      const [[x0, y0, r0], [x1, y1, r1]] = [points[i], points[i + 1]]
      for (let k = 0; k <= 8; k++) {
        const r = r0 + ((r1 - r0) * k) / 8 + grow
        if (r > 0.4) disc(c, color, x0 + ((x1 - x0) * k) / 8 + shift, y0 + ((y1 - y0) * k) / 8 + shift, r)
      }
    }
  }
}

function head(c: Ctx, x: number, y: number): void {
  // Uszy z pędzelkami
  for (const dx of [-1.8, 0.8]) {
    line(c, DARK, x + dx, y - 5, x + dx, y - 2, 1.5)
    box(c, EDGE, x + dx + 0.5, y - 6, 0.5, 1.5)
  }
  disc(c, FUR, x, y, 3.6, 3.2)
  disc(c, LIGHT, x - 0.8, y - 1, 2, 1.3)
  disc(c, CREAM, x + 2, y + 1.3, 2.1, 1.5)
  box(c, EDGE, x + 3.6, y + 0.2, 1, 1)
  disc(c, EDGE, x + 1, y - 0.6, 0.9, 1.1)
  box(c, '#ffffff', x + 0.6, y - 1.4, 0.5, 0.5)
}

function build(frame: Frame): HTMLCanvasElement {
  const c = layer(W, H, FINE)
  if (frame === 'runA' || frame === 'runB') {
    const stretch = frame === 'runA'
    tail(c, stretch ? [[10, 16, 2], [6, 14, 3], [3.8, 10.5, 3]] : [[10, 15, 2], [6.5, 11.5, 3], [6, 7.5, 3]])
    for (const [x, reach] of [[11, stretch ? -3 : 2], [18, stretch ? 3.5 : -1.5]]) {
      line(c, DARK, x + 1, 18, x + reach + 1, FOOT - 1.5, 1.5)
      line(c, FUR, x - 0.5, 18, x + reach - 0.5, FOOT - 1, 1.5)
    }
    disc(c, FUR, 14.5, 16, 6, 3.6)
    disc(c, FUR, 11, 16, 3.6, 3.8)
    disc(c, LIGHT, 13.5, 14.2, 4.2, 1.4)
    disc(c, CREAM, 16, 18.4, 3.2, 1)
    head(c, 21, 12.5)
  } else {
    const up = frame === 'sitB' ? 0.5 : 0
    tail(c, [[11, 21, 2], [6.5, 18.5, 3], [5, 13.5, 3.6], [6.5, 9, 3.4], [9, 7 - up, 2.2]])
    disc(c, FUR, 14, 17, 4.2, 5.2)
    disc(c, DARK, 12.5, 19.5, 3, 2.8)
    disc(c, FUR, 12.3, 19, 2.6, 2.4)
    disc(c, CREAM, 16.2, 17, 2, 3.6)
    box(c, DARK, 12, FOOT - 1.5, 5.5, 1.5)
    head(c, 15.5, 10 - up)
    // Żołądź w łapkach
    disc(c, '#c98a3c', 20, 15.5 - up, 1.6, 2)
    disc(c, '#7a4a2c', 20, 14.2 - up, 1.9, 0.9)
    line(c, FUR, 15.5, 14.5, 18.5, 15.2 - up, 1.5)
  }
  return outlined(c, EDGE, 0.5)
}

const SIT = 7
const RUN = 3.5

/** Ratatosk, wiewiórka z mitów: siedzi z żołędziem, a potem biegnie pod korzeniami na drugą stronę. */
export function squirrelAt(t: number): { side: number; facing: number; frame: Frame; hop: number } {
  const at = t % ((SIT + RUN) * 2)
  const back = at >= SIT + RUN
  const phase = back ? at - SIT - RUN : at
  const start = back ? 1 : -1
  if (phase < SIT) return { side: start, facing: -start, frame: Math.sin(t * 9) > 0 && t % 2.5 < 1.5 ? 'sitB' : 'sitA', hop: 0 }
  const run = (phase - SIT) / RUN
  const leap = Math.sin(run * Math.PI * 9)
  return { side: start * (1 - run * 2), facing: -start, frame: leap > 0 ? 'runA' : 'runB', hop: Math.abs(leap) * 3 }
}

/** x: środek, foot: ziemia. */
export function drawSquirrel(ctx: Ctx, x: number, foot: number, facing: number, frame: Frame): void {
  let image = frames.get(frame)
  if (!image) frames.set(frame, (image = skin()?.images[squirrelFile(frame)] ?? build(frame)))
  ctx.save()
  ctx.translate(x, foot)
  if (facing < 0) ctx.scale(-1, 1)
  blit(ctx, image, -W / 2, -FOOT)
  ctx.restore()
}
