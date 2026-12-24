import { cartFile, PACK_PEARS, pearFile, type PackSource } from '../../../shared/packs'
import { bust, BUST } from './bust'
import { cartArt } from './cart'
import { heroBoot, heroSheet } from './hero'
import { pearArt, SKIN } from './pear'
import { bare } from './skin'

/** Domyślne grafiki jako pliki PNG, od których zaczyna się własna paczka. */
export function template(): PackSource {
  return bare(() => {
    const images: Record<string, string> = {}
    for (const id of PACK_PEARS) {
      const { body, boot } = id === 'bozek' ? pearArt(id) : { body: heroSheet(id), boot: heroBoot(id) }
      images[pearFile(id, 'cialo.png')] = body.toDataURL()
      images[pearFile(id, 'but.png')] = boot.toDataURL()
      images[pearFile(id, 'portret.png')] = bust(id, 0, BUST.big).toDataURL()
      images[pearFile(id, 'portret-maly.png')] = bust(id, 0, BUST.small).toDataURL()
      images[cartFile(id)] = cartArt(id).toDataURL()
    }
    return { images, colors: { ...SKIN }, icon: bust('klapsa', 0, BUST.big).toDataURL() }
  })
}
