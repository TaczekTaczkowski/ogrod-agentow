import { PALETTE } from '../../../shared/palette'
import { skin } from './skin'

const RGB = PALETTE.map((color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)))
const known = new Map<string, string>()

/** Najbliższy kolor domyślnej palety. */
export function nearest(color: string): string {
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

/** Kolor na ekran. Każdy pędzel przechodzi przez tę funkcję, więc odcienie spoza palety nie powstają. Paczka może podmienić całą paletę. */
export function tint(color: string): string {
  if (color.length === 9) return color
  const found = nearest(color)
  return skin()?.palette[found] ?? found
}

/** Kolor z paczki, którego nie dopasowujemy do palety. Poznajemy go po dopisanym kanale alfa. */
export const exact = (color: string): string => `${color}ff`
