import { GUI_FRAMES, GUI_ICONS, GUI_SURFACES, type Gui, type GuiFont } from './gui'
import { AGENT_IDS, OFFICE_ID } from './types'

/** Paczka grafik to folder z obrazkami i ustawieniami, bez żadnego kodu. Czego w niej nie ma, to zostaje domyślne. */
export const PACK_FORMAT = 1
export const PACK_PEARS = [...AGENT_IDS, OFFICE_ID] as const
export type PackPear = (typeof PACK_PEARS)[number]

/** Wymiary bohaterów: kwadrat na całą postać i ich duża taczka, w pikselach. Starsze paczki mają mniejsze obrazki i nadal działają. */
export const HERO_BOX = 176
export const HERO_CART = [140, 110] as const

/** Obrazki jednej gruszki. Rozmiar podstawowy w pikselach; units: ile to jednostek rysunku. */
const PEAR_FILES = {
  'cialo.png': [124, 116],
  'but.png': [24, 24],
  'portret.png': [36, 36],
  'portret-maly.png': [18, 18]
} as const
/** Dodatki, których nie ma w domyślnych grafikach. Wszystkie leżą dokładnie na obrazku ciała. */
const PEAR_EXTRAS = ['cialo-mrugniecie.png', 'cialo-krzyk.png', 'oczy.png', 'reka-lewa.png', 'reka-prawa.png'] as const
const TREE_FILES = {
  'drzewo.png': [500, 350],
  'drzewo-mrugniecie.png': [500, 350],
  'drzewo-krzyk.png': [500, 350],
  'oczy.png': [500, 350],
  'maly.png': [115, 125],
  'portret.png': [36, 36],
  'portret-maly.png': [18, 18]
} as const
export const SQUIRREL_FRAMES = { runA: 'bieg-1.png', runB: 'bieg-2.png', sitA: 'siad-1.png', sitB: 'siad-2.png' } as const
export const pearFile = (id: PackPear, name: keyof typeof PEAR_FILES | (typeof PEAR_EXTRAS)[number]): string => `gruszki/${id}/${name}`
export const cartFile = (id: PackPear): string => `taczki/${id}.png`
export const WHEEL_FILE = 'taczki/kolo.png'
export const treeFile = (name: keyof typeof TREE_FILES): string => `jesion/${name}`
export const squirrelFile = (frame: keyof typeof SQUIRREL_FRAMES): string => `wiewiorka/${SQUIRREL_FRAMES[frame]}`

/** Rekwizyty z animacji. Rozmiar w jednostkach postaci, po 2 piksele. */
const PROPS = {
  'owoc-1': [10, 14], 'owoc-2': [10, 14], 'owoc-3': [10, 14], 'owoc-4': [10, 14],
  'znak-1': [12, 12], 'znak-2': [12, 12], 'znak-3': [12, 12], 'znak-4': [12, 12], 'znak-5': [12, 12], 'znak-6': [12, 12],
  'aureola-tyl': [22, 8], 'aureola-przod': [22, 8], 'obrecz-tyl': [40, 12], 'obrecz-przod': [40, 12],
  sluchawki: [26, 26], lupa: [24, 24], guma: [20, 20], banka: [20, 20], motyl: [16, 12], chmurka: [62, 28],
  mlotek: [16, 12], dom: [28, 46], koziol: [32, 16], 'kloda-lewa': [20, 12], 'kloda-prawa': [12, 12], pila: [34, 12],
  robak: [18, 12], sloj: [24, 22], tablica: [34, 42], 'tablica-pelna': [34, 42],
  sztaluga: [34, 46], obraz: [24, 23], garncarstwo: [28, 16], wazon: [22, 28], 'wazon-malowany': [22, 28],
  ksiega: [34, 36], pismo: [34, 36], pioro: [14, 20], maszyna: [32, 37], wydruk: [16, 26],
  kwiat: [22, 22], lisc: [12, 6], ziemia: [24, 10], konewka: [24, 16], kociol: [30, 40],
  herbata: [10, 10], kwiatek: [10, 14], ksiazka: [18, 12]
} as const satisfies Record<string, readonly [number, number]>
/** Większe przedmioty. Rozmiar w jednostkach sceny, po 2,5 piksela. */
const THINGS = {
  'rekwizyty/sadzonka': [24, 24], 'rekwizyty/wyspa': [56, 70],
  'wigilia/stol': [144, 52],
  'biuro/sciana': [48, 48], 'biuro/boazeria': [48, 16], 'biuro/podloga': [240, 40], 'biuro/dywan': [160, 24], 'biuro/rama': [40, 40],
  'biuro/okno': [64, 118], 'biuro/regal': [44, 120], 'biuro/skarbiec': [44, 120], 'biuro/portret': [24, 28], 'biuro/portret-oczy': [24, 28],
  'biuro/zegar': [24, 34], 'biuro/kruk': [10, 8], 'biuro/krzeslo': [32, 36], 'biuro/doniczka': [24, 14], 'biuro/biurko': [144, 32],
  'biuro/monitor': [32, 24], 'biuro/klawiatura': [26, 4], 'biuro/lampka': [20, 24], 'biuro/kubek': [14, 12], 'biuro/kaczka': [12, 12],
  'biuro/guzik': [14, 10], 'biuro/list': [14, 10], 'biuro/kula': [16, 16],
  'biuro/medal': [6, 8], 'biuro/medal-pusty': [6, 8], 'biuro/prezent': [14, 14], 'biuro/balonik': [16, 34], 'biuro/ufo': [26, 22]
} as const satisfies Record<string, readonly [number, number]>
/** Nakrycia głowy bożka w biurze, w jednostkach postaci. */
const HATS = { 'biuro/czapka': [18, 16], 'biuro/korona': [16, 12] } as const
/** Gruszko BÓG: zakładane tylko w komplecie, bo części leżą jedna na drugiej. */
const GOD_PARTS = { peleryna: [640, 515], cialo: [660, 545], glowa: [280, 260], oczy: [280, 260], broda: [140, 150], 'dlon-lewa': [190, 180], 'dlon-prawa': [190, 180], aureola: [400, 400] } as const
const GOD_EXTRAS = { 'glowa-mrugniecie': [280, 260], 'glowa-krzyk': [280, 260], portret: [36, 36], 'portret-maly': [18, 18], chmury: [640, 120] } as const
export const GOD_IMAGES = Object.keys(GOD_PARTS).map((name) => `bog/${name}.png`)
/** Niebo w kosmosie, u Gruszko BOGA i za oknem biura. Wypełnia całe miejsce. */
const SKIES = { 'kosmos/niebo.jpg': [640, 400], 'bog/niebo.jpg': [640, 400], 'biuro/widok-dzien.jpg': [160, 280], 'biuro/widok-zmierzch.jpg': [160, 280], 'biuro/widok-noc.jpg': [160, 280] } as const
/** Mapy planet są dwa razy szersze niż wyższe, jak mapa świata. Aplikacja sama nawija je na kulę. */
export const PLANET_MAPS = 8
const SPACE = { 'kosmos/planeta.png': [256, 128], 'kosmos/planeta-roblox.png': [256, 128], 'kosmos/ksiezyc.png': [40, 40], 'kosmos/pierscien.png': [128, 128], 'kosmos/galaktyka.png': [256, 256] } as const

/** Tyle razy większy od podstawowego może być obrazek. Wtedy aplikacja rysuje w pełnej ostrości ekranu. */
export const MAX_SCALE = 8

export interface ImageSpec {
  path: string
  width: number
  height: number
  /** Drugi dozwolony rozmiar: na miarę bohaterów. */
  hero?: readonly [number, number]
  /** Ile pikseli podstawowego obrazka przypada na jednostkę rysunku. */
  res: number
  /** Nie ma go w domyślnych grafikach. */
  extra: boolean
}

const spec = (path: string, [width, height]: readonly [number, number], res: number, extra: boolean, hero?: readonly [number, number]): ImageSpec => ({ path, width, height, res, extra, ...(hero && { hero }) })
/** Bożek zostaje mały. */
const big = (id: PackPear, size: readonly [number, number]) => (id === OFFICE_ID ? undefined : size)
/** Rozmiar podstawowy, do którego pasuje obrazek. Null: ma złe proporcje. */
export const baseOf = ({ width, height, hero }: ImageSpec, w: number, h: number): readonly [number, number] | null =>
  [[width, height] as const, ...(hero ? [hero] : [])].find(([x, y]) => w > 0 && w % x === 0 && h * x === w * y) ?? null
const names = <T extends object>(files: T) => Object.keys(files) as Array<keyof T & string>

/** Wszystkie obrazki, które może mieć paczka. */
export const PACK_IMAGES: ImageSpec[] = [
  ...PACK_PEARS.flatMap((id) => [
    ...names(PEAR_FILES).map((name) => spec(pearFile(id, name), PEAR_FILES[name], 2, false, name === 'cialo.png' ? big(id, [HERO_BOX, HERO_BOX]) : undefined)),
    ...PEAR_EXTRAS.map((name) => spec(pearFile(id, name), PEAR_FILES['cialo.png'], 2, true, big(id, [HERO_BOX, HERO_BOX]))),
    spec(cartFile(id), [76, 92], 2, false, big(id, HERO_CART))
  ]),
  spec(WHEEL_FILE, [24, 24], 2, true),
  ...names(TREE_FILES).map((name) => spec(treeFile(name), TREE_FILES[name], 2.5, true)),
  ...names(SQUIRREL_FRAMES).map((frame) => spec(squirrelFile(frame), [60, 52], 2, true)),
  ...names(PROPS).map((name) => spec(`rekwizyty/${name}.png`, [PROPS[name][0] * 2, PROPS[name][1] * 2], 2, true)),
  ...names(HATS).map((name) => spec(`${name}.png`, [HATS[name][0] * 2, HATS[name][1] * 2], 2, true)),
  ...names(THINGS).map((name) => spec(`${name}.png`, [THINGS[name][0] * 2.5, THINGS[name][1] * 2.5], 2.5, true)),
  ...names(GOD_PARTS).map((name) => spec(`bog/${name}.png`, GOD_PARTS[name], 1, true)),
  ...names(GOD_EXTRAS).map((name) => spec(`bog/${name}.png`, GOD_EXTRAS[name], 1, true)),
  ...names(SKIES).map((name) => spec(name, SKIES[name], 1, true)),
  ...names(SPACE).map((name) => spec(name, SPACE[name], 2.5, true)),
  ...GUI_FRAMES.map((name) => spec(`gui/${name}.png`, [160, 160], 1, true)),
  ...names(GUI_SURFACES).map((name) => spec(`gui/${name}.png`, GUI_SURFACES[name], 1, true)),
  ...names(GUI_ICONS).map((name) => spec(`gui/ikony/${name}.png`, GUI_ICONS[name], 1, true)),
  ...Array.from({ length: PLANET_MAPS }, (_, i) => spec(`kosmos/planeta-${i + 1}.png`, SPACE['kosmos/planeta.png'], 2.5, true))
]

/** Tło ogrodu: jeden plik w jednym z tych formatów. Wypełnia cały ogród w pełnej ostrości i trzyma się dołu. */
export const BACKGROUNDS = ['tlo.jpg', 'tlo.png'] as const
export const BACKGROUND_SIZE = { min: [640, 400], max: [4096, 4096] } as const

export interface PearSkin {
  /** Kolor skóry. Brak: domyślny. */
  color?: string
  /** Czy aplikacja rysuje twarz. Wyłączone, gdy twarz jest już na obrazku ciała. */
  face: boolean
  faceX: number
  faceY: number
}

/** Paczka gotowa do założenia. Image: plik PNG w drodze na ekran albo płótno na ekranie. */
export interface Pack<Image = Uint8Array<ArrayBuffer>> {
  /** Kolor domyślny i jego zamiennik. */
  palette: Record<string, string>
  pears: Partial<Record<PackPear, PearSkin>>
  /** Taczki, przy których aplikacja nie rysuje kręcącego się koła. */
  noWheel: PackPear[]
  images: Partial<Record<string, Image>>
  background: Image | null
  /** Rozmiary i kolory okienek. Null: domyślne. */
  gui: Gui | null
  fonts: Partial<Record<GuiFont, Uint8Array<ArrayBuffer>>>
}

/** Paczka na liście. */
export interface PackInfo {
  id: string
  name: string
  author: string
  about: string
  icon: Uint8Array<ArrayBuffer> | null
  /** Dołączona do aplikacji, więc nie da się jej usunąć. */
  builtIn: boolean
  /** Nie da się jej włączyć. */
  broken: boolean
  /** Co jest nie tak, zdaniami dla autora paczki. */
  problems: string[]
}

export interface PackList {
  list: PackInfo[]
  active: string | null
}

/** Domyślne grafiki narysowane przez ekran, jako adresy data:. */
export interface PackSource {
  images: Record<string, string>
  colors: Record<string, string>
  icon: string
}
