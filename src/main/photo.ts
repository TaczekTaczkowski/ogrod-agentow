import { nativeImage } from 'electron'
import type { Picture } from './agent'

/** Większe zdjęcie i tak jest zmniejszane po drodze, a zużywa więcej limitu. */
const SIDE = 1568
const HEAVY = 3_500_000

/** Zdjęcie gotowe dla agenta. Uszkodzone albo nieznane zwraca undefined, bo zepsułoby całą rozmowę. */
export function photo(data: Buffer): Picture | undefined {
  const head = data.toString('latin1', 0, 12)
  const type = head.startsWith('\x89PNG') ? 'image/png' : head.startsWith('\xff\xd8\xff') ? 'image/jpeg' : /^GIF8[79]a/.test(head) ? 'image/gif' : /^RIFF[^]{4}WEBP/.test(head) ? 'image/webp' : null
  if (!type) return undefined
  if (type === 'image/gif' || type === 'image/webp') return data.length <= HEAVY ? { type, data: data.toString('base64') } : undefined
  const image = nativeImage.createFromBuffer(data)
  if (image.isEmpty()) return undefined
  const { width, height } = image.getSize()
  const most = Math.max(width, height)
  if (most <= SIDE && data.length <= HEAVY) return { type, data: data.toString('base64') }
  const small = most > SIDE ? image.resize({ width: Math.max(1, Math.round((width * SIDE) / most)), height: Math.max(1, Math.round((height * SIDE) / most)), quality: 'best' }) : image
  const png = type === 'image/png' ? small.toPNG() : null
  return png && png.length <= HEAVY ? { type: 'image/png', data: png.toString('base64') } : { type: 'image/jpeg', data: small.toJPEG(88).toString('base64') }
}
