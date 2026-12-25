import { GOD_ID, TREE_ID, type ActorId } from '../../../shared/types'
import { half, skinOf, type PearId } from './pear'
import { box, disc, INK, layer, line, mix, outlined, type Ctx } from './pixel'
import { pearFile, treeFile } from '../../../shared/packs'
import { remember, skin as worn } from './skin'

/** Portrety są w dwóch wielkościach, w pikselach gry. Każda jest narysowana osobno, bez zmniejszania. */
export const BUST = { small: 18, big: 36 }
const M = 9

const HATS: Record<PearId | 'god', (c: Ctx, px: number) => void> = {
  // Hełm z rogami
  klapsa(c, px) {
    for (const side of [-1, 1]) {
      box(c, '#e6c48a', side < 0 ? M - 6.5 : M + 4.5, 4, 2, 2)
      box(c, '#fdf0d0', side < 0 ? M - 7 : M + 6, 1.5, 1, 3)
    }
    disc(c, '#a89a88', M, 6, 4.5, 3.5)
    box(c, '#d9cdbb', M - 3, 3.5, 1.5, 2)
    box(c, '#75675a', M + 2.5, 4, 1.5, 2)
    box(c, '#ffcb47', M - 0.5, 2.5, 1, 4)
    box(c, '#ffcb47', M - 5, 6, 10, 1.5)
    box(c, '#c9761d', M - 5, 7, 10, px)
    box(c, '#ef6a50', M - 0.5, 6, 1, 1)
    box(c, '#5a3422', M - 6, 14.5, 12, 2.5)
    box(c, '#ffcb47', M - 1, 14.5, 2, 1.5)
  },
  // Zielony kapelusz z piórem
  lukasowka(c, px) {
    disc(c, '#4a9640', M - 0.5, 5.5, 4, 3)
    box(c, '#76bd4a', M - 3, 4, 2, 1)
    box(c, '#4a9640', M - 6.5, 6.5, 13, 1)
    box(c, '#2f6b38', M - 6, 7.5 - px, 12, px)
    box(c, '#7d4c2e', M - 4, 5.5, 8, 1)
    line(c, '#ef6a50', M + 3, 5, M + 6, 1.5, 1.5)
    box(c, '#c94c3a', M + 6, 1, 1.5, 1.5)
    for (let x = -5.5; x < 5; x += px) box(c, '#7d4c2e', M + x, 14 + x * 0.35, px, 1)
  },
  // Beret z wielkim piórem
  faworytka(c, px) {
    line(c, '#2e949b', M + 3, 5, M + 6, 1.5, 2)
    box(c, '#fffaea', M + 6, 0.5, 1.5, 1.5)
    disc(c, '#c94c3a', M - 0.5, 5.5, 5.5, 2)
    disc(c, '#ef6a50', M - 1.5, 5, 3.5, 1)
    box(c, '#ffcb47', M - 4, 6.5, 8, 1)
    box(c, '#c9761d', M - 4, 7.5 - px, 8, px)
    box(c, '#8fd6f2', M + 3, 5, 1, 1)
    for (let x = -5; x < 5; x += 1) box(c, x % 2 ? '#c94c3a' : '#fdf0d0', M + x, 15, 1, 2)
    box(c, '#ffcb47', M - 5.5, 14.5, 11, px)
  },
  // Kapelusz maga, okulary i muszka
  konferencja(c, px) {
    for (let y = 0; y < 6; y += px) {
      box(c, '#2c5788', M - 0.5 - y * 0.65 + (6 - y) * 0.35, y + 0.5, 1.5 + y * 1.1, px)
      box(c, '#3a7fb8', M - 0.5 - y * 0.65 + (6 - y) * 0.35, y + 0.5, 0.5 + y * 0.45, px)
    }
    box(c, '#2c5788', M + 2, 0.5, 2, 1)
    box(c, '#2c5788', M - 7, 6.5, 14, 1)
    box(c, '#57aee0', M - 7, 6.5, 14, px)
    box(c, '#ffcb47', M - 4, 5.5, 8, 1)
    box(c, '#ffe391', M, 2.5, 1, 1)
    for (const side of [-1, 1]) disc(c, '#ef6a50', M + side * 2, 15.5, 1.5, 1)
    box(c, '#c94c3a', M - 0.5, 15, 1, 1)
  },
  // Korona z kwiatami
  pestka(c, px) {
    box(c, '#ffcb47', M - 4, 4.5, 8, 2.5)
    for (const x of [-4.5, -0.5, 3.5]) {
      box(c, '#ffcb47', M + x, 2.5, 1, 2.5)
      box(c, '#8fd6f2', M + x, 1.5, 1, 1)
    }
    box(c, '#ffe391', M - 4, 4.5, 8, px)
    for (const [x, color] of [[-3, '#fffaea'], [0, '#ff8f70'], [3, '#fffaea']] as const) {
      box(c, color, M + x - 1, 6, 2, 1.5)
      box(c, '#f0a52c', M + x - px, 6.5, px * 2, px)
    }
    box(c, '#5a3422', M - 6, 14.5, 12, 1.5)
    box(c, '#ffcb47', M - 1, 14.5, 2, 1.5)
  },
  bozek(c, px) {
    box(c, '#c9761d', M - 3.5, 6.5, 7, 1.5)
    box(c, '#ffe391', M - 3.5, 6.5, 7, px)
    box(c, '#56c2bd', M - 0.5, 6.5, 1, 1.5)
    for (let y = 0; y < 5; y += px) box(c, y < px ? '#c9761d' : '#fffaea', M - 5 + (5 - y) * 1.6, 12.5 + y, 10 - (5 - y) * 1.6, px)
  },
  god(c, px) {
    box(c, '#c9761d', M - 3.5, 6, 7, 1.5)
    box(c, '#ffe391', M - 3.5, 6, 7, px)
    box(c, '#56c2bd', M - 0.5, 6, 1, 1.5)
    for (let y = 0; y < 5; y += px) box(c, '#fffaea', M - 4 + y * 0.75, 12.5 + y, 8 - y * 1.5, px)
    box(c, '#d9cdbb', M + 1, 14.5, px, 2)
    box(c, '#fffaea', M - 4, 8, 2.5, px)
    box(c, '#fffaea', M + 1.5, 8, 2.5, px)
  }
}

function pear(c: Ctx, id: PearId | 'god', px: number): void {
  const { skin, dye } = id === 'god' ? { skin: '#ffcb47', dye: (color: string) => color } : skinOf(id)
  box(c, '#7d4c2e', M - 0.5, 1, 1, 4)
  if (id !== 'faworytka' && id !== 'konferencja') {
    box(c, '#4a9640', M + 1, 1.5, 4, 1.5)
    box(c, '#a9d65c', M + 1, 1.5, 3, px)
  }
  // Ten sam obrys co w ogrodzie, dwa razy mniejszy
  for (let y = 3.5; y < 17; y += px) {
    const w = half(Math.min(33, 7.5 + (y - 3.5) * 1.88)) * 0.53
    box(c, dye(skin), M - w, y, w * 2, px)
    box(c, dye(mix(skin, '#5a3422', 0.24)), M + w * 0.62, y, w * 0.38, px)
    if (y > 9 && y < 14) box(c, dye(mix(skin, '#fffaea', 0.5)), M - w + 1, y, 1, px)
  }
  HATS[id](c, px)
  for (const side of [-1, 1]) {
    const x = M + side * 2.5 - 0.5
    box(c, INK, x, 9, 1.5, 2.5)
    box(c, '#fffaea', x, 9, px, 1)
    box(c, id === 'klapsa' ? '#ef6a50' : '#ff8f70', x + side * 1.5, 11.5, 1.5, 1)
    if (id === 'konferencja' && px < 1) for (const dy of [-1, 3]) box(c, INK, x - 0.5, 9 + dy, 2.5, px)
  }
  if (id !== 'god') box(c, INK, M - 1, 12, 2, px)
}

/** Jesion: mądra twarz w korze, liście nad czołem i po bokach, broda z mchu. */
function tree(c: Ctx, theme: number, px: number): void {
  const [dark, base, light] = [['#2f6b38', '#4a9640', '#a9d65c'], ['#c9761d', '#f0a52c', '#ffe391'], ['#17495a', '#2e949b', '#9be3d8']][theme]
  const [shade, moss, pale] = [['#4a9640', '#a9d65c', '#dff0a0'], ['#cc9558', '#f6deb0', '#fdf0d0'], ['#2e949b', '#9be3d8', '#d8f6ee']][theme]
  // Pień z bruzdami, który rozchodzi się w korzenie
  for (let y = 4; y < 17; y += px) {
    const half = 4 + Math.max(0, y - 12) ** 1.7 * 0.28
    box(c, '#5a3422', M - half, y, half * 2, px)
    box(c, '#7d4c2e', M - half + px, y, half * 1.75, px)
    box(c, '#a56c40', M - half + 1, y, half * 0.8, px)
  }
  for (const [x, y, h] of [[-3, 11, 4], [3, 10, 6], [-5, 15, 2], [5, 15, 2]]) box(c, '#5a3422', M + x, y, px, h)
  for (const x of [-3, 2.5]) box(c, INK, M + x, 16, 1, 1)
  // Dwa konary i cztery osobne kępy na różnej wysokości, żeby korona nie wyglądała jak kapelusz
  line(c, '#7d4c2e', M - 3.5, 7, M - 6.5, 9, 1)
  line(c, '#7d4c2e', M + 3, 6, M + 6.5, 4.5, 1)
  const tufts = [[-6.4, 9.4, 1.9], [-4.6, 4.6, 2.6], [-0.6, 2.8, 2.6], [3.2, 4, 2.2], [6.4, 5.6, 2.2]]
  for (const [x, y, r] of tufts) disc(c, dark, M + x, y, r)
  for (const [x, y, r] of tufts) disc(c, base, M + x - px / 2, y - 0.5, r - 0.5)
  for (const [x, y] of [[-7, 8.4], [-5.8, 3], [-1.6, 1], [2.8, 2.8], [6, 4.2]]) box(c, light, M + x, y, 1.5, px)
  for (const [x, y] of [[-6.6, 9.6], [6.4, 5.8], [-0.2, 2.8]]) box(c, theme === 1 ? '#c94c3a' : '#ffcb47', M + x, y, 1, 1)
  for (const side of [-1, 1]) {
    box(c, moss, M + side * 2.2 - 1.2, 6.5, 2.4, 1)
    box(c, INK, M + side * 2.2 - 0.7, 8, 1.5, 1.8)
    box(c, '#fdf0d0', M + side * 2.2 - 0.7, 8, px, px)
  }
  box(c, '#cc9558', M - 1, 8.5, 2, 2.5)
  box(c, '#7d4c2e', M - 1, 11, 2, px)
  // Broda i wąsy
  for (const [y, w] of [[12, 2.8], [13, 2.8], [14, 2.2], [15, 1.4], [16, 0.7]]) box(c, moss, M - w, y, w * 2, 1)
  for (const x of [-1.5, 1]) box(c, shade, M + x, 13.5, px, 2)
  box(c, pale, M - 3.5, 11.5, 3, 1)
  box(c, pale, M + 0.5, 11.5, 3, 1)
  box(c, INK, M - 1, 13.5, 2, px)
  for (const x of [-1.5, 1]) box(c, INK, M + x, 13, px, px)
}

const made = remember<string, HTMLCanvasElement>()

export function bust(id: ActorId, theme: number, size: number): HTMLCanvasElement {
  const key = `${id}|${theme}|${size}`
  let image = made.get(key)
  if (image) return image
  const file = size === BUST.big ? 'portret.png' : 'portret-maly.png'
  const own = worn()?.images[id === GOD_ID ? `bog/${file}` : id === TREE_ID ? treeFile(file) : pearFile(id, file)]
  if (own) return own
  const res = size / 18
  const c = layer(18, 18, res)
  if (id === TREE_ID) tree(c, theme, 1 / res)
  else pear(c, id === GOD_ID ? 'god' : (id as PearId), 1 / res)
  const out = layer(18, 18, res)
  if (id === GOD_ID) {
    // Słońce za głową
    disc(out, '#c9761d', M, 8, 8.5)
    disc(out, '#ffe391', M, 8, 7.5)
    for (let i = 0; i < 8; i++) line(out, '#f0a52c', M - 0.5 + Math.cos(i * 0.785) * 6, 7.5 + Math.sin(i * 0.785) * 6, M - 0.5 + Math.cos(i * 0.785) * 8, 7.5 + Math.sin(i * 0.785) * 8, 1)
  }
  out.drawImage(outlined(c, INK, 1 / res), 0, 0, 18, 18)
  made.set(key, (image = out.canvas))
  return image
}
