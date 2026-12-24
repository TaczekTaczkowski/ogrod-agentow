import type { AgentId } from '../../../shared/types'
import { hat } from './office'
import { gleam, own, prop, sleek, stamp } from './prop'
import { remember } from './skin'
import { art, blit, box, disc, INK, layer, line, noise, outlined, PX, snap, type Ctx } from './pixel'

/** Wigilia: stół, światełka, śnieg i prezenty. Rysunki z kodu, a gdy paczka ma własne obrazki, to z paczki. */

export const isEve = (date = new Date()): boolean => date.getMonth() === 11 && date.getDate() === 24

/** Rozmiar stołu z potrawami w jednostkach sceny. Blat zaczyna się na wysokości TOP. */
const TABLE = { w: 144, h: 52, top: 25, foot: 49 }
/** Knoty świec na stole, takie same w kodzie i na obrazku z paczki. */
const WICKS = [[51, 13], [95.5, 14.7]] as const
/** Ile jednostek zostaje pod stołem na pasek z przyciskami. */
const UNDER = 20
/** Miejsca przy stole od lewej. "gosc" to puste miejsce dla niespodziewanego gościa, czyli dla użytkownika. */
const ORDER = ['klapsa', 'faworytka', 'gosc', 'pestka', 'lukasowka', 'konferencja'] as const
export type Seat = (typeof ORDER)[number]

/** Lewy górny róg gruszki siedzącej na każdym miejscu, w jednostkach sceny. */
export function seats(w: number, h: number, planted: boolean): Record<Seat, { x: number; y: number }> {
  const taken = ORDER.filter((seat) => planted || seat !== 'pestka')
  // Bohaterowie są szerocy, więc skrajni siedzą przy rogach stołu
  const pitch = Math.max(Math.min(27, w / taken.length), (TABLE.w - 8) / taken.length)
  const place = (seat: Seat) => ({ x: snap(w / 2 + (taken.indexOf(seat) - (taken.length - 1) / 2) * pitch - 24.4), y: h - UNDER - 62 })
  return { klapsa: place('klapsa'), faworytka: place('faworytka'), gosc: place('gosc'), pestka: place('pestka'), lukasowka: place('lukasowka'), konferencja: place('konferencja') }
}

/** Tylna krawędź blatu: wszystko poniżej zasłania obrus. */
export const edgeOf = (h: number): number => h - UNDER - TABLE.foot + TABLE.top

const cache = remember<string, HTMLCanvasElement>()
const once = (name: string, paint: () => HTMLCanvasElement): HTMLCanvasElement => {
  const image = cache.get(name) ?? paint()
  cache.set(name, image)
  return image
}

function plate(c: Ctx, x: number, y: number, r: number): void {
  disc(c, '#57aee0', x, y, r, 1.6)
  disc(c, '#fffaea', x, y - 0.4, r - 0.8, 1.2)
}

function paintTable(): HTMLCanvasElement {
  const c = layer(TABLE.w, TABLE.h)
  const { top, foot } = TABLE
  // Obrus z fałdami i haftem
  for (let x = 3; x < 141; x += PX) {
    const fold = Math.sin(x * 0.62 + Math.sin(x * 0.21) * 2)
    box(c, fold < -0.55 ? '#e6c48a' : fold < 0 ? '#f6deb0' : '#fdf0d0', x, top + 3, PX, foot - top - 3 + Math.round(fold))
  }
  box(c, '#fffaea', 3, top - 3, 138, 6)
  box(c, '#fdf0d0', 3, top + 2.6, 138, 0.8)
  box(c, '#c94c3a', 3, foot - 4, 138, 0.8)
  for (let i = 0; i < 17; i++) {
    const [x, y, color] = [8 + i * 8, foot - 8.5, i % 2 ? '#c94c3a' : '#4a9640']
    for (const [dx, dy] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) disc(c, color, x + dx, y + dy, 0.9)
    box(c, '#ffcb47', x - PX, y - PX, PX * 2, PX * 2)
  }
  // Barszcz z uszkami
  for (let y = 0; y < 7; y += PX) box(c, y > 4.6 ? '#cdeffa' : '#fffaea', 19 - 7.5 + y * 0.55, top - 6 + y, 15 - y * 1.1, PX)
  disc(c, '#57aee0', 19, top - 6, 8, 1.8)
  disc(c, '#8f3029', 19, top - 6, 7, 1.3)
  for (const x of [15.5, 19, 22]) disc(c, '#f6deb0', x, top - 6.3, 1.3, 0.8)
  // Pierogi
  plate(c, 39, top + 0.4, 8.5)
  for (const [x, y] of [[33.5, 1], [38, 1], [42.5, 1], [35.7, 2.8], [40.3, 2.8], [38, 4.6]]) {
    disc(c, '#cc9558', x + 0.6, top - y, 2.6, 1.5)
    disc(c, '#fdf0d0', x + 0.6, top - y - 0.4, 2.4, 1.2)
  }
  // Orzechy, sianko i opłatek
  for (const [x, y] of [[54.5, 0], [57.5, 0], [56, 1.8]]) disc(c, '#a56c40', x, top - y + 0.5, 1.5, 1.3)
  for (let i = 0; i < 26; i++) line(c, i % 2 ? '#f0a52c' : '#ffe391', 62 + noise(i) * 17, top + 1.4 - noise(i + 9) * 2, 65 + noise(i) * 17, top + 1.2 - noise(i + 20) * 2.4, PX)
  plate(c, 72.5, top - 0.6, 6)
  for (const [x, y] of [[68, 6.2], [72.4, 5.6]]) {
    box(c, '#e6c48a', x - PX, top - y - PX, 5 + PX * 2, 5 + PX * 2)
    box(c, '#fffaea', x, top - y, 5, 5)
    box(c, '#f6deb0', x + 2.2, top - y + 1, PX, 3)
    box(c, '#f6deb0', x + 1.2, top - y + 1.8, 2.6, PX)
  }
  // Kompot z suszu
  box(c, '#cdeffa', 85.8, top - 11, 6, 10.6)
  box(c, '#c94c3a', 86.2, top - 7, 5.2, 6.2)
  box(c, '#ef6a50', 87, top - 6.4, 0.8, 4.6)
  line(c, '#8fd6f2', 92, top - 9, 94, top - 7.6, 0.8)
  line(c, '#8fd6f2', 94, top - 7.6, 92, top - 4, 0.8)
  // Karp na półmisku
  plate(c, 108, top + 0.6, 12)
  for (const [x, y, color] of [[102, 1.2, '#ffcb47'], [107, 1.6, '#ffcb47'], [112, 1.2, '#ffcb47']] as const) disc(c, color, x, top + y, 1.4, 0.8)
  disc(c, '#7d4c2e', 107, top - 3, 8, 3)
  disc(c, '#f0a52c', 107, top - 2.2, 7, 2)
  for (let i = 0; i < 7; i++) box(c, '#c9761d', 103 + i * 1.7, top - 3.6 + (i % 2), 0.8, 0.8)
  for (let i = 0; i < 4; i += PX) box(c, '#7d4c2e', 114 + i, top - 3 - i * 0.9, PX, 0.8 + i * 1.8)
  box(c, INK, 101.4, top - 3.8, 0.8, 0.8)
  // Makowiec
  plate(c, 130, top + 0.4, 8.5)
  box(c, '#7d4c2e', 124.5, top - 6, 12, 6)
  box(c, '#a56c40', 124.5, top - 5.4, 12, 1.2)
  box(c, '#fffaea', 124.5, top - 6.6, 12, 1.4)
  for (let i = 0; i < 5; i++) box(c, '#fffaea', 126 + i * 2.4, top - 5.4, 0.8, 1 + noise(i) * 2)
  disc(c, '#cc9558', 124, top - 2.8, 3, 3)
  for (let a = 0.4; a < 9; a += 0.1) box(c, INK, 124 + Math.cos(a) * a * 0.26 - PX / 2, top - 2.8 + Math.sin(a) * a * 0.26 - PX / 2, PX, PX)
  // Świece
  for (const [x, y] of WICKS) {
    box(c, '#f0a52c', x - 2.4, top - 1.4, 4.8, 1.4)
    box(c, '#ffcb47', x - 1.4, top - 3, 2.8, 1.8)
    box(c, '#e6c48a', x - 1, y + 1.2, 2, top - y - 4)
    box(c, '#fffaea', x - 1, y + 1.2, 1.2, top - y - 4)
    box(c, INK, x - PX / 2, y + 0.4, PX, 0.9)
  }
  return outlined(c, INK, PX)
}

const FLAME = ['.o.', '.o.', 'oyo', 'oyo', '.y.']

/** Stół stoi przed gruszkami. */
export function drawTable(ctx: Ctx, w: number, h: number, t: number): void {
  const [x, y] = [snap(w / 2) - TABLE.w / 2, h - UNDER - TABLE.foot]
  if (!stamp(ctx, 'wigilia/stol.png', x, y)) blit(ctx, once('stol', paintTable), x, y)
  WICKS.forEach(([wx, wy], i) => {
    const flick = Math.sin(t * 9 + i * 2) * 0.3 + Math.sin(t * 23 + i) * 0.2
    if (sleek(ctx)) {
      gleam(ctx, '255, 150, 50', x + wx, y + wy - 1.6, 10 + flick * 2)
      gleam(ctx, '255, 205, 120', x + wx, y + wy - 1.4, 1.5, 3 + flick)
      gleam(ctx, '255, 250, 225', x + wx, y + wy - 1, 0.8, 1.7)
    } else art(ctx, FLAME, { o: '#f0a52c', y: '#fffaea' }, x + wx - 1.2 + (flick > 0.2 ? PX : 0), y + wy - 3.6)
  })
  // Para nad barszczem
  for (let i = 0; i < 4; i++) {
    const life = (t * 0.35 + i / 4) % 1
    const [sx, sy] = [x + 15 + i * 2.6 + Math.sin(t * 2 + i) * 1.2, y + 17 - life * 10]
    if (sleek(ctx)) gleam(ctx, '190, 200, 205', sx, sy, 2.4 + life * 2, 3, 'source-over')
    else if (life < 0.8) box(ctx, '#fffaea', sx, sy, 0.8, 1.6)
  }
}

/** Krzesło dla niespodziewanego gościa. x, y: jak lewy górny róg gruszki. */
export function drawChair(ctx: Ctx, x: number, y: number): void {
  const [mid, foot] = [x + 24.4, y + 38]
  if (stamp(ctx, 'biuro/krzeslo.png', mid, foot, { px: 16, py: 36, kx: 0.8 })) return
  blit(ctx, once('krzeslo', () => {
    const c = layer(24, 32)
    for (const dx of [4, 17]) box(c, '#7d4c2e', dx, 3, 3, 28)
    for (const dx of [8.4, 11.2, 14]) box(c, '#a56c40', dx, 6, 1.6, 20)
    box(c, '#a56c40', 3.4, 3, 17.2, 4)
    box(c, '#cc9558', 3.4, 3, 17.2, 0.8)
    disc(c, '#c94c3a', 12, 5, 1.2)
    return outlined(c, INK, PX)
  }), mid - 12, foot - 31)
}

const BULBS = ['#ffcb47', '#ef6a50', '#57aee0', '#a9d65c', '#fffaea']
const GLOWS = ['255, 190, 70', '255, 80, 50', '70, 150, 255', '130, 230, 90', '255, 240, 210']
/** Łańcuchy lampek na koronie: lewy i prawy koniec, wysokość nad ziemią i zwis. */
const STRINGS = [[-44, 44, 84, 7], [-74, 74, 66, 9], [-86, 86, 49, 8]] as const
/** Drzewo z paczki ma węższą koronę. */
const OWN_STRINGS = [[-36, 36, 92, 6], [-64, 54, 72, 7]] as const
const STAR = ['....y....', '....y....', '...yyy...', 'yyyywyyyy', '.yywwwyy.', '..ywwwy..', '..yywyy..', '.yyy.yyy.', '.y.....y.']

/** Lampki i gwiazda na Jesionie. x: środek pnia, foot: ziemia. */
export function drawLights(ctx: Ctx, x: number, foot: number, t: number): void {
  let n = 0
  for (const [from, to, up, sag] of own('jesion/drzewo.png') ? OWN_STRINGS : STRINGS) {
    const at = (p: number) => [x + from + (to - from) * p, foot - up + Math.sin(p * Math.PI * 3) * sag * 0.35 + Math.sin(p * Math.PI) * sag] as const
    const count = Math.round((to - from) / 8)
    for (let i = 0; i < count * 6; i++) line(ctx, '#1f4a33', ...at(i / count / 6), ...at((i + 1) / count / 6), sleek(ctx) ? 0.25 : PX)
    for (let i = 0; i <= count; i++) {
      const [bx, by] = at(i / count)
      const kind = n++ % 5
      const lit = Math.sin(t * 1.8 + kind * 1.3 + i * 0.7) > -0.45
      if (sleek(ctx)) {
        disc(ctx, '#3a2117', bx, by + 0.4, 0.6)
        if (lit) gleam(ctx, GLOWS[kind], bx, by + 1.3, 5)
        if (lit) gleam(ctx, '255, 250, 235', bx, by + 1.3, 1.1)
      } else {
        disc(ctx, INK, bx, by + 1, 1.7)
        disc(ctx, lit ? BULBS[kind] : '#7d4c2e', bx, by + 1, 1.3)
        if (lit) box(ctx, '#fffaea', bx - 0.8, by, PX, PX)
      }
    }
  }
  const top = foot - 103
  if (sleek(ctx)) gleam(ctx, '255, 200, 100', x, top, 16 + Math.sin(t * 2) * 2)
  if (stamp(ctx, 'rekwizyty/znak-6.png', x, top, { px: 6, py: 6, kx: 1.1 })) return
  const shine = Math.sin(t * 2) > 0.2 ? 11 : 9
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 7; i < shine; i += 0.8) box(ctx, '#ffe391', x + dx * i, top + dy * i, PX, PX)
  blit(ctx, once('gwiazda', () => {
    const c = layer(13, 13)
    art(c, STAR, { y: '#ffcb47', w: '#fffaea' }, 2, 2)
    return outlined(c, INK, PX)
  }), x - 6.5, top - 6.5)
}

/** Śnieg pada bez końca i zawsze w tych samych torach, więc nic nie trzeba pamiętać. */
export function drawSnow(ctx: Ctx, w: number, h: number, t: number): void {
  const count = Math.round((w * h) / 420)
  for (let i = 0; i < count; i++) {
    const near = noise(i + 3)
    const x = (((noise(i) * w + t * (1 + near * 3) + Math.sin(t * 0.8 + i) * 4) % w) + w) % w
    const y = (noise(i + 50) * h + t * (6 + near * 11)) % h
    if (!sleek(ctx)) box(ctx, near > 0.35 ? '#fffaea' : '#cdeffa', x, y, near > 0.75 ? 0.8 : PX, near > 0.75 ? 0.8 : PX)
    else {
      ctx.fillStyle = `rgba(232, 238, 244, ${0.25 + near * 0.55})`
      ctx.beginPath()
      ctx.arc(x, y, 0.18 + near * 0.42, 0, 7)
      ctx.fill()
    }
  }
}

/** Zdjęcie w tle ciemnieje, a na ziemi leży śnieg. */
export function drawDusk(ctx: Ctx, w: number, h: number): void {
  const fade = ctx.createLinearGradient(0, 0, 0, h)
  fade.addColorStop(0, 'rgba(6, 12, 30, 0.6)')
  fade.addColorStop(0.45, 'rgba(10, 18, 38, 0.3)')
  fade.addColorStop(0.62, 'rgba(196, 212, 230, 0.2)')
  fade.addColorStop(1, 'rgba(206, 220, 236, 0.42)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, w, h)
}

/** Czapka Mikołaja, w jednostkach postaci. x, y: róg gruszki. */
export const drawHat = (ctx: Ctx, x: number, y: number): void => hat(ctx, x + 22, y + 9)

/** Kawałek opłatka w dłoni. */
export function drawWafer(ctx: Ctx, x: number, y: number): void {
  box(ctx, INK, x - 0.5, y - 0.5, 5, 6)
  box(ctx, '#fffaea', x, y, 4, 5)
  box(ctx, '#f6deb0', x + 1.5, y + 1, 0.5, 3)
  box(ctx, '#f6deb0', x + 0.5, y + 2, 2.5, 0.5)
}

const WRAPS: Record<AgentId, [string, string]> = {
  klapsa: ['#57aee0', '#fffaea'], faworytka: ['#56c2bd', '#ffcb47'], pestka: ['#ef6a50', '#fffaea'], lukasowka: ['#ffcb47', '#c94c3a'], konferencja: ['#c94c3a', '#ffcb47']
}

/** Prezent. x: środek, foot: ziemia, w jednostkach sceny. */
export function drawBox(ctx: Ctx, id: AgentId, x: number, foot: number): void {
  if (stamp(ctx, 'biuro/prezent.png', x, foot, { px: 7, py: 13.4 })) return
  const [color, bow] = WRAPS[id]
  box(ctx, INK, x - 5.4, foot - 9.4, 10.8, 9.4)
  box(ctx, color, x - 5, foot - 9, 10, 8.6)
  box(ctx, bow, x - 0.8, foot - 9, 1.6, 8.6)
  box(ctx, bow, x - 5, foot - 5.6, 10, 1.6)
  for (const side of [-1, 1]) {
    disc(ctx, INK, x + side * 2, foot - 10.4, 2.4, 1.8)
    disc(ctx, bow, x + side * 2, foot - 10.4, 1.9, 1.3)
  }
}

/** Co kto dostał: obrazek z paczki i rysunek domyślny. */
const GIFTS: Record<AgentId, { file: string; size: [number, number]; rows: string[]; colors: Record<string, string> }> = {
  klapsa: { file: 'mlotek', size: [16, 12], rows: ['.gggggg.', '.gwwggg.', '.gggggg.', '...bb...', '...bb...', '...bb...', '...bb...'], colors: { g: '#a89a88', w: '#fffaea', b: '#a56c40' } },
  faworytka: { file: 'obraz', size: [24, 23], rows: ['bbbbbbbb', 'bssssysb', 'bsssssyb', 'bsgssssb', 'bgggsggb', 'bggggggb', 'bbbbbbbb'], colors: { b: '#a56c40', s: '#8fd6f2', y: '#ffcb47', g: '#76bd4a' } },
  pestka: { file: 'konewka', size: [24, 16], rows: ['...ttt...', 't.t...t..', '.tttttt.t', '..twtttt.', '..tttttt.', '..tttttt.'], colors: { t: '#2e949b', w: '#d8f6ee' } },
  lukasowka: { file: 'lupa', size: [24, 24], rows: ['..yyy...', '.yccwy..', 'yccccwy.', 'yccccccy', '.yccccy.', '..yyyyb.', '......bb'], colors: { y: '#f0a52c', c: '#cdeffa', w: '#fffaea', b: '#7d4c2e' } },
  konferencja: { file: 'pioro', size: [14, 20], rows: ['......ww', '....wwww', '...wwbw.', '..wwbww.', '.wwbww..', '..bw....', '.b......', 'b.......'], colors: { w: '#57aee0', b: '#3a2117' } }
}

/** Podarunek nad głową, w jednostkach postaci. x: środek. */
export function drawGift(ctx: Ctx, id: AgentId, x: number, y: number): void {
  const { file, size: [w, h], rows, colors } = GIFTS[id]
  if (sleek(ctx)) gleam(ctx, '255, 205, 120', x, y, 13)
  if (prop(ctx, file, x, y, { px: w / 2, py: h / 2, kx: 16 / Math.max(w, h) })) return
  const image = once(`dar-${id}`, () => {
    const c = layer(rows[0].length + 4, rows.length + 4, ctx.res)
    art(c, rows, colors, 2, 2)
    return outlined(c, INK, 0.5)
  })
  blit(ctx, image, x - rows[0].length / 2 - 2, y - rows.length / 2 - 2)
}
