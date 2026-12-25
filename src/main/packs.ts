import { createHash } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve, sep } from 'node:path'
import { nativeImage, shell } from 'electron'
import { z } from 'zod'
import { BACKGROUND_SIZE, BACKGROUNDS, MAX_SCALE, PACK_FORMAT, PACK_IMAGES, PACK_PEARS, PLANET_MAPS, type Pack, type PackInfo, type PackList, type PackPear, type PackSource } from '../shared/packs'
import { GUI_FILE, GUI_FONTS, GUI_ROLES, type GuiFont } from '../shared/gui'
import { PALETTE } from '../shared/palette'
import { Friendly } from './github'
import { currentLanguage, m, t, tr } from '../shared/i18n.ts'
import { guideInEnglish } from './guide-en.ts'


const MAX_BYTES = 6 * 1024 * 1024
const MAX_BACKGROUND = 12 * 1024 * 1024
const ICON = 'pack.png'
const ICON_MAX = 256
const MAX_FONT = 3 * 1024 * 1024
const MANIFEST = 'pack.json'
const COLORS = 'paleta.json'

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, m`kolor musi wyglądać tak: #ff8f70`).transform((color) => color.toLowerCase())
const shift = z.number(m`oczekiwano liczby`).int(m`oczekiwano liczby całkowitej`).min(-20, m`najmniej -20`).max(20, m`najwięcej 20`)
const flag = z.boolean(m`oczekiwano true albo false`)
const words = (max: number) => z.string(m`oczekiwano tekstu`).trim().max(max, { error: () => t`najwyżej ${max} znaków` })
const Manifest = z.object({
  format: z.literal(PACK_FORMAT, { error: () => t`ta wersja aplikacji zna tylko format ${PACK_FORMAT}` }),
  nazwa: words(40).min(1, m`wpisz nazwę`),
  autor: words(40).default(''),
  opis: words(140).default(''),
  gruszki: z.record(z.string(), z.object({ kolor: hex.optional(), twarz: flag.default(true), twarzX: shift.default(0), twarzY: shift.default(0) })).default({}),
  taczki: z.record(z.string(), z.object({ kolo: flag.default(true) })).default({})
})
const Colors = z.record(z.string(), hex)
const size = z.number(m`oczekiwano liczby`).min(0.5, m`najmniej 0.5`).max(1.6, m`najwięcej 1.6`).default(1)
const Windows = z.object({
  tekst: size,
  naglowki: size,
  zaokraglenie: z.number(m`oczekiwano liczby`).min(0, m`najmniej 0`).max(20, m`najwięcej 20`).default(0),
  kolory: z.object({ tlo: Colors.default({}), tekst: Colors.default({}), linie: Colors.default({}) }).default({ tlo: {}, tekst: {}, linie: {} })
})
/** Początek pliku mówi, czy to naprawdę czcionka. */
const FONT_STARTS = ['774f4632', '00010000', '4f54544f', '74727565']

const isPear = (id: string): id is PackPear => (PACK_PEARS as readonly string[]).includes(id)

/** Zdanie dla autora paczki. */
class Flaw extends Error {}

/** Czyta zwykły plik o rozsądnej wielkości. Brak pliku to nie błąd. */
function readFile(folder: string, path: string, max = MAX_BYTES): Buffer | null {
  const file = join(folder, path)
  const stat = lstatSync(file, { throwIfNoEntry: false })
  if (!stat) return null
  if (!stat.isFile()) throw new Flaw(t`${path}: to nie jest zwykły plik`)
  if (stat.size > max) throw new Flaw(t`${path}: plik jest za duży, najwięcej ${max / 1024} KB`)
  return readFileSync(file)
}

function parse<T>(data: Buffer, path: string, schema: z.ZodType<T>): T {
  let value: unknown
  try {
    // Notatnik potrafi dopisać na początku niewidoczny znak.
    value = JSON.parse(data.toString('utf8').replace(/^\uFEFF/, ''))
  } catch {
    throw new Flaw(t`${path}: to nie jest poprawny JSON, sprawdź przecinki i cudzysłowy`)
  }
  const result = schema.safeParse(value)
  if (result.success) return result.data
  const issue = result.error.issues[0]
  throw new Flaw(`${path}: ${issue.path.length ? `${issue.path.join('.')}: ` : ''}${tr(issue.message)}`)
}

/** Szerokość i wysokość z nagłówka JPG: szukamy znacznika początku ramki. */
function jpegSize(data: Buffer): [number, number] | null {
  if (data.length < 4 || data.readUInt16BE(0) !== 0xffd8) return null
  for (let at = 2; at + 9 < data.length; ) {
    if (data[at] !== 0xff) return null
    const mark = data[at + 1]
    if (mark === 0xff) at++ // wypełnienie przed znacznikiem
    else if (mark >= 0xc0 && mark <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mark)) return [data.readUInt16BE(at + 7), data.readUInt16BE(at + 5)]
    else at += 2 + data.readUInt16BE(at + 2)
  }
  return null
}

/** Rozmiar czytamy z nagłówka, zanim cokolwiek rozpakuje obrazek. */
function checkImage(data: Buffer, path: string, fits: (width: number, height: number) => string | null): void {
  const jpeg = path.endsWith('.jpg')
  const png = data.length >= 33 && data.toString('latin1', 1, 4) === 'PNG' && data.toString('latin1', 12, 16) === 'IHDR'
  const size = jpeg ? jpegSize(data) : png ? [data.readUInt32BE(16), data.readUInt32BE(20)] : null
  if (!size) throw new Flaw(t`${path}: to nie jest plik ${jpeg ? 'JPG' : 'PNG'}`)
  const wrong = fits(size[0], size[1])
  if (wrong) throw new Flaw(`${path}: ${wrong}`)
  if (nativeImage.createFromBuffer(data).isEmpty()) throw new Flaw(t`${path}: obrazek jest uszkodzony`)
}

interface Loaded {
  info: PackInfo
  pack: Pack | null
  /** Zmienia się razem z zawartością plików. */
  stamp: string
}

/** Paczki grafik: każda to podfolder w folderze paczek. */
export class Packs {
  private active: string | null = null
  private worn: Pack | null = null
  private stamp = ''
  private started = false

  /** builtIn: paczki dołączone do aplikacji, tylko do odczytu. file: tu zapisujemy, która paczka jest włączona. */
  constructor(readonly folder: string, private readonly builtIn: string, private readonly file: string, private readonly onChange: (pack: Pack | null) => void) {}

  /** Paczka, którą mają założyć okna. */
  current(): Pack | null {
    if (!this.started) {
      this.started = true
      try {
        const saved: unknown = JSON.parse(readFileSync(this.file, 'utf8'))
        if (typeof saved === 'string' && this.ids().includes(saved)) {
          this.active = saved
          const { pack, stamp } = this.load(saved)
          Object.assign(this, { worn: pack, stamp })
        }
      } catch {
        // Brak zapisu: domyślny wygląd
      }
    }
    return this.worn
  }

  list(): PackList {
    this.current()
    return { list: this.ids().map((id) => this.load(id).info), active: this.active }
  }

  use(id: string | null): void {
    this.current()
    if (id === null) return this.wear(null, null, '')
    const { info, pack, stamp } = this.load(this.known(id))
    if (!pack) throw new Friendly(info.problems[0])
    this.wear(id, pack, stamp)
  }

  /** Autor zapisał obrazek i wrócił do okna: pokazujemy nową wersję. Paczka zepsuta w połowie pracy zostaje taka, jaka była. */
  refresh(): void {
    this.current()
    if (!this.active) return
    if (!this.ids().includes(this.active)) return this.wear(null, null, '')
    const { pack, stamp } = this.load(this.active)
    if (pack && stamp !== this.stamp) this.wear(this.active, pack, stamp)
  }

  /** Kopiuje z folderu tylko znane pliki, które przeszły sprawdzenie. */
  import(from: string): void {
    const source = resolve(from)
    // Ktoś wskazał paczkę, która już tu leży.
    if (dirname(source).toLowerCase() === resolve(this.folder).toLowerCase()) return this.use(basename(source))
    if (`${resolve(this.folder)}${sep}`.toLowerCase().startsWith(`${source}${sep}`.toLowerCase())) throw new Friendly(t`Wskaż folder jednej paczki, czyli ten z plikiem pack.json.`)
    const { files, info } = this.read(source, '')
    if (info.broken) throw new Friendly(info.problems[0])
    const id = this.free(basename(source))
    this.write(id, files)
    this.use(id)
  }

  /** Zapisuje domyślne grafiki jako nową paczkę do przerobienia i zwraca jej folder. */
  export(source: PackSource): string {
    const image = (path: string, url: unknown, fits: Parameters<typeof checkImage>[2]): [string, Buffer] => {
      const start = 'data:image/png;base64,'
      if (typeof url !== 'string' || !url.startsWith(start) || url.length > MAX_BYTES) throw new Error(`Zły obrazek: ${path}`)
      const data = Buffer.from(url.slice(start.length), 'base64')
      checkImage(data, path, fits)
      return [path, data]
    }
    const json = (value: unknown) => Buffer.from(`${JSON.stringify(value, null, 2)}\n`)
    const colors = Colors.parse(source.colors)
    const files = new Map<string, Buffer>([
      [MANIFEST, json({
        format: PACK_FORMAT,
        nazwa: t`Moja paczka`,
        autor: '',
        opis: t`Domyślne grafiki do przerobienia`,
        gruszki: Object.fromEntries(PACK_PEARS.map((id) => [id, { kolor: colors[id], twarz: true, twarzX: 0, twarzY: 0 }])),
        taczki: Object.fromEntries(PACK_PEARS.map((id) => [id, { kolo: true }]))
      })],
      [COLORS, json(Object.fromEntries(PALETTE.map((color) => [color, color])))],
      image(ICON, source.icon, iconFits),
      ...PACK_IMAGES.filter((spec) => !spec.extra || source.images[spec.path]).map((spec) => image(spec.path, source.images[spec.path], sizeFits(spec))),
      ['CZYTAJ.txt', Buffer.from(guide())]
    ])
    const id = this.free('moja-paczka')
    this.write(id, files)
    return join(this.folder, id)
  }

  /** Paczka trafia do Kosza, więc da się ją odzyskać. */
  async remove(id: string): Promise<void> {
    const folder = this.place(this.known(id))
    if (dirname(folder) !== this.folder) throw new Friendly(t`Ta paczka jest częścią aplikacji.`)
    this.current()
    await shell.trashItem(folder)
    if (this.active === id) this.wear(null, null, '')
  }

  async open(): Promise<void> {
    mkdirSync(this.folder, { recursive: true })
    await shell.openPath(this.folder)
  }

  private wear(id: string | null, pack: Pack | null, stamp: string): void {
    this.started = true
    Object.assign(this, { active: id, worn: pack, stamp })
    mkdirSync(dirname(this.file), { recursive: true })
    writeFileSync(this.file, JSON.stringify(id))
    this.onChange(pack)
  }

  /** Najpierw paczki z aplikacji, potem dodane przez użytkownika. */
  private ids(): string[] {
    const inside = (folder: string) => (existsSync(folder) ? readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name) : [])
    return [...new Set([...inside(this.builtIn), ...inside(this.folder)])]
  }

  /** Folder paczki. Przy tej samej nazwie wygrywa paczka użytkownika. */
  private place(id: string): string {
    const own = join(this.folder, id)
    return existsSync(own) ? own : join(this.builtIn, id)
  }

  private known(id: string): string {
    if (!this.ids().includes(id)) throw new Friendly(t`Nie ma już takiej paczki.`)
    return id
  }

  /** Wolna nazwa folderu. */
  private free(name: string): string {
    const plain = name.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[^a-z0-9]+/g, (part) => (/^[\u0300-\u036f]+$/.test(part) ? '' : '-')).replace(/^-+|-+$/g, '').slice(0, 40) || 'paczka'
    const taken = this.ids().map((id) => id.toLowerCase())
    let id = plain
    for (let i = 2; taken.includes(id); i++) id = `${plain}-${i}`
    return id
  }

  private write(id: string, files: Map<string, Buffer>): void {
    for (const [path, data] of files) {
      const file = join(this.folder, id, path)
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, data)
    }
  }

  private load(id: string): Loaded {
    const { info, pack, files } = this.read(this.place(id), id)
    const hash = createHash('sha1')
    for (const [path, data] of files) hash.update(`${path}:${data.length}:`).update(data)
    info.builtIn = dirname(this.place(id)) !== this.folder
    if (info.builtIn) info.about = tr(info.about)
    return { info, pack, stamp: `${id}:${hash.digest('hex')}` }
  }

  /** Zły obrazek albo kolor psuje tylko siebie. Bez dobrego pack.json paczki nie ma. */
  private read(folder: string, id: string): { info: PackInfo; pack: Pack | null; files: Map<string, Buffer> } {
    const files = new Map<string, Buffer>()
    const problems: string[] = []
    const attempt = <T>(action: () => T): T | null => {
      try {
        return action()
      } catch (error) {
        if (!(error instanceof Flaw)) console.error('Paczka grafik:', error)
        problems.push(error instanceof Flaw ? error.message : t`Nie udało się odczytać pliku paczki.`)
        return null
      }
    }
    const manifest = attempt(() => {
      const data = readFile(folder, MANIFEST)
      if (!data) throw new Flaw(t`W tym folderze nie ma pliku pack.json.`)
      const value = parse(data, MANIFEST, Manifest)
      files.set(MANIFEST, data)
      return value
    })
    if (!manifest) return { info: { id, name: basename(folder), author: '', about: '', icon: null, builtIn: false, broken: true, problems }, pack: null, files }

    const pack: Pack = { palette: {}, pears: {}, noWheel: [], images: {}, background: null, gui: null, fonts: {} }
    for (const [name, skin] of Object.entries(manifest.gruszki)) {
      if (isPear(name)) pack.pears[name] = { ...(skin.kolor && { color: skin.kolor }), face: skin.twarz, faceX: skin.twarzX, faceY: skin.twarzY }
      else problems.push(t`${MANIFEST}: nie ma gruszki „${name}”`)
    }
    for (const [name, cart] of Object.entries(manifest.taczki)) {
      if (!isPear(name)) problems.push(t`${MANIFEST}: nie ma taczki „${name}”`)
      else if (!cart.kolo) pack.noWheel.push(name)
    }
    attempt(() => {
      const data = readFile(folder, COLORS)
      if (!data) return
      for (const [from, to] of Object.entries(parse(data, COLORS, Colors))) {
        if (!PALETTE.includes(from.toLowerCase())) problems.push(t`${COLORS}: koloru ${from} nie ma w palecie aplikacji`)
        else if (from.toLowerCase() !== to) pack.palette[from.toLowerCase()] = to
      }
      files.set(COLORS, data)
    })
    attempt(() => {
      const data = readFile(folder, GUI_FILE)
      if (!data) return
      const { tekst, naglowki, zaokraglenie, kolory } = parse(data, GUI_FILE, Windows)
      for (const role of GUI_ROLES) {
        kolory[role] = Object.fromEntries(Object.entries(kolory[role]).map(([from, to]) => [from.toLowerCase(), to]))
        for (const from of Object.keys(kolory[role])) if (!PALETTE.includes(from)) problems.push(t`${GUI_FILE}: ${role}: koloru ${from} nie ma w palecie aplikacji`)
      }
      pack.gui = { textSize: tekst, titleSize: naglowki, radius: zaokraglenie, colors: kolory }
      files.set(GUI_FILE, data)
    })
    for (const [role, paths] of Object.entries(GUI_FONTS) as Array<[GuiFont, readonly string[]]>) {
      for (const path of paths) {
        attempt(() => {
          const data = pack.fonts[role] ? null : readFile(folder, path, MAX_FONT)
          if (!data) return
          if (!FONT_STARTS.includes(data.toString('hex', 0, 4))) throw new Flaw(t`${path}: to nie jest czcionka WOFF2, TTF ani OTF`)
          files.set(path, data)
          pack.fonts[role] = new Uint8Array(data)
        })
      }
    }
    for (const spec of PACK_IMAGES) {
      attempt(() => {
        const data = readFile(folder, spec.path)
        if (!data) return
        checkImage(data, spec.path, sizeFits(spec))
        files.set(spec.path, data)
        pack.images[spec.path] = new Uint8Array(data)
      })
    }
    for (const path of BACKGROUNDS) {
      attempt(() => {
        const data = pack.background ? null : readFile(folder, path, MAX_BACKGROUND)
        if (!data) return
        checkImage(data, path, backgroundFits)
        files.set(path, data)
        pack.background = new Uint8Array(data)
      })
    }
    // Licencje muszą iść razem z czcionkami i zdjęciami, także po wczytaniu cudzej paczki.
    for (const name of readdirSync(folder).filter((entry) => /^LICENCJA[\w-]*\.txt$/i.test(entry)).slice(0, 8)) {
      attempt(() => {
        const data = readFile(folder, name, 64 * 1024)
        if (data) files.set(name, data)
      })
    }
    const icon = attempt(() => {
      const data = readFile(folder, ICON)
      if (!data) return null
      checkImage(data, ICON, iconFits)
      files.set(ICON, data)
      return new Uint8Array(data)
    })
    return { info: { id, name: manifest.nazwa, author: manifest.autor, about: manifest.opis, icon, builtIn: false, broken: false, problems }, pack, files }
  }
}

const sizeFits = ({ width, height }: { width: number; height: number }) => (w: number, h: number) =>
  w % width === 0 && w / width <= MAX_SCALE && h * width === w * height && w > 0 ? null : t`ma rozmiar ${w}x${h}, a powinien mieć ${width}x${height} albo wielokrotność, najwięcej ${MAX_SCALE} razy`
const iconFits = (w: number, h: number) => (w > 0 && h > 0 && w <= ICON_MAX && h <= ICON_MAX ? null : t`ikonka może mieć najwięcej ${ICON_MAX}x${ICON_MAX}`)

const backgroundFits = (w: number, h: number) => {
  const { min, max } = BACKGROUND_SIZE
  return w >= min[0] && h >= min[1] && w <= max[0] && h <= max[1] ? null : t`tło może mieć od ${min.join('x')} do ${max.join('x')}`
}

/** Spis dodatków z jednego folderu, prosto z listy obrazków. */
const shelf = (folder: string): string =>
  PACK_IMAGES.filter(({ path }) => path.startsWith(`${folder}/`))
    .map(({ path, width, height }) => `${path.padEnd(32)} ${width}x${height}`)
    .join('\n')

const guide = () => currentLanguage() === 'en' ? guideInEnglish(shelf) : `JAK ZROBIĆ WŁASNĄ PACZKĘ
========================

1. Zmień obrazki PNG w dowolnym programie, na przykład Aseprite.
   Zachowaj rozmiar obrazka i przezroczyste tło.
2. Zapisz i wróć do okna aplikacji. Włączona paczka odświeży się sama.
3. Możesz usunąć każdy plik poza pack.json. Aplikacja użyje wtedy domyślnej grafiki.
4. Żeby się podzielić, wyślij cały ten folder. Licencje cudzych czcionek i zdjęć
   zapisz w plikach LICENCJA-<nazwa>.txt.

OBRAZKI
gruszki/<imię>/cialo.png          124x116  tułów z ubraniem, bez rąk, butów i twarzy
gruszki/<imię>/but.png            24x24    jeden but, użyty dwa razy
gruszki/<imię>/portret.png        36x36    duży portret w rozmowie
gruszki/<imię>/portret-maly.png   18x18    mały portret na przyciskach
taczki/<imię>.png                 76x92    taczka z ładunkiem, bez koła
pack.png                          do 256x256, ikonka na liście paczek
tlo.jpg albo tlo.png              tło ogrodu, od 640x400 do 4096x4096, najwięcej 12 MB
                                  Nie ma go w tym folderze, bo domyślne tło rysuje kod.
                                  Wypełnia cały ogród: trzyma się dołu i środka, a boki
                                  albo górę może przyciąć. Najlepiej wygląda z łąką na dole.

WYŻSZA ROZDZIELCZOŚĆ
Każdy obrazek może być 2, 3 i tak dalej aż do ${MAX_SCALE} razy większy, na przykład cialo.png 496x464.
Aplikacja rysuje wtedy w pełnej ostrości ekranu, więc nadaje się to na zdjęcia i grafikę 3D.

DODATKI (poza lewą ręką nie ma ich w tym folderze, bo domyślnie rysuje je kod)
gruszki/<imię>/oczy.png               124x116  gałki oczne. Leżą POD ciałem i patrzą na kursor,
                                               więc w cialo.png zostaw przezroczyste otwory.
gruszki/<imię>/cialo-mrugniecie.png   124x116  zamknięte oczy
gruszki/<imię>/cialo-krzyk.png        124x116  otwarte usta: gdy się cieszy, mówi albo ktoś ją niesie
gruszki/<imię>/reka-lewa.png          124x116  wszystko za ciałem: ręka, a z nią peleryna i narzędzie
gruszki/<imię>/reka-prawa.png         124x116  ręka przed ciałem, trzyma taczkę
taczki/kolo.png                       24x24    koło do wszystkich taczek, aplikacja je obraca
jesion/drzewo.png                     500x350  całe drzewo. Ziemia jest 40 pikseli nad dolnym brzegiem.
jesion/drzewo-mrugniecie.png, drzewo-krzyk.png, oczy.png    500x350, tak jak u gruszek
jesion/maly.png                       115x125  drzewko na planecie, w biurze i w niebie
jesion/portret.png, portret-maly.png  36x36 i 18x18
wiewiorka/siad-1.png, siad-2.png, bieg-1.png, bieg-2.png    60x52, patrzy w prawo

REKWIZYTY (narzędzia gruszek, wygłupy i znaki nad głowami)
Aureola i obręcz mają dwie połówki: tył jest za postacią, a przód przed nią.
Obrazki „pełne” i „malowane” odsłaniają się po kawałku na zwykłych, więc rysuj je w tym samym miejscu.
przysmak-1 do 3 zjadają gruszki po udanym zadaniu. kropla i kaluza to napój Jesiona, a kolor kropli barwi też rozpryski.
${shelf('rekwizyty')}

BIURO BOŻKA
sciana i boazeria powtarzają się w bok, więc brzegi muszą do siebie pasować.
Boki obrazka rama powtarzają się wokół dużego ekranu, a rogi zostają bez zmian.
okno.png ma przezroczysty otwór 110x260 od punktu 25x20. Za nim widać widok o właściwej porze dnia.
portret.png ma przezroczyste otwory na oczy, za którymi rusza się portret-oczy.png.
Ściana, boazeria i podłoga działają tylko razem.
${shelf('biuro')}

WIGILIA
stol.png to stół z potrawami. Świece mają knoty w punktach 51x13 i 95.5x14.7, licząc w jednostkach po 2,5 piksela.
${shelf('wigilia')}

KOSMOS I GALAKTYKA SKILLI
planeta.png i planeta-1 do ${PLANET_MAPS} to płaskie mapy, dwa razy szersze niż wyższe.
Aplikacja nawija je na kulę i sama dodaje światło. Lewy brzeg mapy musi pasować do prawego.
pierscien.png i galaktyka.png narysuj z góry, aplikacja je pochyli i obróci.
${shelf('kosmos')}

GRUSZKO BÓG
Peleryna, ciało, głowa, oczy, broda, dłonie i aureola działają tylko w komplecie.
W głowie zostaw przezroczyste otwory na oczy. chmury.png powtarzają się w bok.
${shelf('bog')}

OKIENKA, DYMKI I TEKSTY
Ramki mają rogi 24x24, które się nie zmieniają. Boki i środek się powtarzają.
Zostaw środek prawie przezroczysty, bo pod ramką leży kolor okienka.
ramka: okienka i dymki, przycisk: przyciski i tabliczki, pole: miejsce na pisanie.
${shelf('gui')}
gui/czcionka.ttf i gui/naglowek.ttf   czcionki, także .woff2 albo .otf, najwięcej 3 MB.
                                      Sprawdź, czy mają polskie litery.
gui/gui.json   rozmiar liter, zaokrąglenie rogów i kolory, na przykład:
               { "tekst": 1.1, "naglowki": 1, "zaokraglenie": 6,
                 "kolory": { "tlo": { "#fffaea": "#1c1714" }, "tekst": { "#3a2117": "#d8c8a8" }, "linie": {} } }
               Po lewej kolor z paleta.json, po prawej Twój. Tło, tekst i linie zmieniasz osobno.

PACK.JSON
kolor           kolor rąk, a bez cialo.png także całej gruszki
twarz           false, gdy twarz jest już narysowana na cialo.png
twarzX, twarzY  przesunięcie twarzy, od -20 do 20. Jeden krok to 2 piksele obrazka.
kolo            false, gdy koło jest już narysowane na obrazku taczki

PALETA.JSON
Po lewej kolor domyślny (nie zmieniaj go), po prawej Twój.
Zmienia wszystko, co rysuje aplikacja, a czego nie ma na obrazkach z paczki.
Nie zmienia obrazków PNG z paczki. Jeśli chcesz tylko przekolorować świat,
usuń foldery gruszki i taczki. Okienka i teksty mają osobne kolory w gui/gui.json.
`.replace(/\n/g, '\r\n')
