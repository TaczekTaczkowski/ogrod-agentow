/** Jedyna paleta aplikacji. Dzięki niej nic nie ma gradientów ani półcieni. */
export const PALETTE = [
  // kakao i espresso
  '#3a2117', '#5a3422', '#7d4c2e', '#a56c40', '#cc9558',
  // krem, pergamin, beż
  '#fffaea', '#fdf0d0', '#f6deb0', '#e6c48a',
  // miodowe złoto
  '#ffe391', '#ffcb47', '#f0a52c', '#c9761d',
  // brzoskwinia, koral, terakota
  '#ffd9bf', '#ffb893', '#ff8f70', '#ef6a50', '#c94c3a', '#8f3029',
  // łąka
  '#dff0a0', '#a9d65c', '#76bd4a', '#4a9640', '#2f6b38', '#1f4a33',
  // turkus
  '#d8f6ee', '#9be3d8', '#56c2bd', '#2e949b', '#1f6a78', '#17495a', '#113240',
  // błękit
  '#cdeffa', '#8fd6f2', '#57aee0', '#3a7fb8', '#2c5788',
  // ciepłe szarości
  '#d9cdbb', '#a89a88', '#75675a'
]

const RGB = PALETTE.map((color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)))
const known = new Map<string, string>()

/** Najbliższy kolor palety. Każdy pędzel przechodzi przez tę funkcję, więc odcienie spoza palety nie powstają. */
export function tint(color: string): string {
  let found = known.get(color)
  if (found) return found
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
  let best = Infinity
  found = color
  RGB.forEach(([pr, pg, pb], i) => {
    const mean = (r + pr) / 2
    const far = (2 + mean / 256) * (r - pr) ** 2 + 4 * (g - pg) ** 2 + (2 + (255 - mean) / 256) * (b - pb) ** 2
    if (far < best) [best, found] = [far, PALETTE[i]]
  })
  known.set(color, found)
  return found
}
