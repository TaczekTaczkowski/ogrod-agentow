import { useSyncExternalStore } from 'react'
import { baseOf, PACK_IMAGES, type Pack } from '../../../shared/packs'
import { dress, sew } from './dress'

/** Założona paczka grafik. Null: wszystko rysuje kod w domyślnych kolorach. */
let worn: Pack<HTMLCanvasElement> | null = null
/** Czy paczka ma obrazki gęstsze od pikseli gry. */
let dense = false
/** Rozmiar obrazka z paczki w jednostkach rysunku, niezależnie od liczby pikseli. */
const sizes = new WeakMap<HTMLCanvasElement, { w: number; h: number }>()
const SPECS = new Map(PACK_IMAGES.map((spec) => [spec.path, spec]))
let epoch = 0
let latest = 0
const caches: Array<Map<unknown, unknown>> = []
const listeners = new Set<() => void>()

export const skin = (): Pack<HTMLCanvasElement> | null => worn

/** Ile pikseli płótna przypada na piksel gry. Zwykle jeden, a przy gęstych obrazkach tyle, ile ma ekran. */
export const density = (): number => (dense && worn ? fluid() : 1)
/** Gęstość płótna, po którym coś się rusza: jeden krok to jeden piksel ekranu, także w pikselozie. */
export const fluid = (): number => Math.max(2, Math.min(4, Math.round(1.6 * devicePixelRatio)))
export const sizeOf = (image: HTMLCanvasElement) => sizes.get(image)
/** Zapisuje, ile jednostek rysunku ma gęste płótno narysowane w aplikacji. */
export function sized(image: HTMLCanvasElement, w: number, h: number): HTMLCanvasElement {
  sizes.set(image, { w, h })
  return image
}

/** Pamięć gotowych obrazków, która opróżnia się po zmianie paczki. */
export function remember<K, V>(): Map<K, V> {
  const map = new Map<K, V>()
  caches.push(map as Map<unknown, unknown>)
  return map
}

const forget = () => caches.forEach((map) => map.clear())

export function onSkin(listener: () => void): () => void {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** Numer, który rośnie po każdej zmianie paczki. Dla elementów, które rysują się tylko raz. */
export const useSkin = (): number => useSyncExternalStore(onSkin, () => epoch)

export async function decode(bytes: Uint8Array<ArrayBuffer>): Promise<HTMLCanvasElement> {
  const image = await createImageBitmap(new Blob([bytes], { type: bytes[0] === 0xff ? 'image/jpeg' : 'image/png' }), { colorSpaceConversion: 'none' })
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  canvas.getContext('2d')!.drawImage(image, 0, 0)
  image.close()
  return canvas
}

/** Zakłada paczkę. Obrazek, którego nie da się odczytać, zostaje domyślny. */
export async function wear(pack: Pack | null): Promise<void> {
  const turn = ++latest
  const images: Pack<HTMLCanvasElement>['images'] = {}
  await Promise.all(
    Object.entries(pack?.images ?? {}).map(async ([path, bytes]) => {
      if (path.startsWith('gui/')) return // te rysuje przeglądarka, patrz dress.ts
      try {
        const image = await decode(bytes!)
        const spec = SPECS.get(path)!
        const [w, h] = baseOf(spec, image.width, image.height) ?? [spec.width, spec.height]
        sizes.set(image, { w: w / spec.res, h: h / spec.res })
        images[path] = image
      } catch (error) {
        console.error('Obrazek z paczki:', path, error)
      }
    })
  )
  let background: HTMLCanvasElement | null = null
  try {
    if (pack?.background) background = await decode(pack.background)
  } catch (error) {
    console.error('Tło z paczki:', error)
  }
  const outfit = await sew(pack).catch((error: unknown) => (console.error('Okienka z paczki:', error), null))
  if (turn !== latest) return // w międzyczasie przyszła nowsza paczka
  worn = pack && { ...pack, images, background }
  dense = Object.entries(images).some(([path, image]) => image!.width > sizes.get(image!)!.w * SPECS.get(path)!.res)
  dress(outfit)
  epoch++
  forget()
  listeners.forEach((listener) => listener())
}

/** Rysuje coś tak, jakby żadnej paczki nie było. */
export function bare<T>(paint: () => T): T {
  const before = worn
  worn = null
  forget()
  try {
    return paint()
  } finally {
    worn = before
    forget()
  }
}
