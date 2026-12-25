import { pearFile } from '../../../shared/packs'
import type { AgentId } from '../../../shared/types'
import { exact, nearest } from './palette'
import { skin as worn } from './skin'

/** Gruszki z ogrodu i bożek z pulpitu. */
export type PearId = AgentId | 'bozek'

export const SKIN: Record<PearId, string> = {
  bozek: '#ffd24a',
  klapsa: '#ff8f70',
  lukasowka: '#57aee0',
  faworytka: '#ffcb47',
  konferencja: '#56c2bd',
  pestka: '#a9d65c'
}

/** Kolor skóry i sposób, w jaki trafia na ekran. Do gotowego ciała z paczki ręce muszą pasować bez podmiany palety. */
export function skinOf(id: PearId): { skin: string; dye: (color: string) => string } {
  const own = worn()?.pears[id]?.color
  // Domyślny kolor wpisany w paczce to nadal domyślny kolor.
  const custom = own && own !== SKIN[id]
  const drawn = worn()?.images[pearFile(id, 'cialo.png')]
  return { skin: own ?? SKIN[id], dye: custom ? exact : drawn ? (color) => exact(nearest(color)) : (color) => color }
}
