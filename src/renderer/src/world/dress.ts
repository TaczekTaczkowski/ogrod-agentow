import plain from '../styles.css?raw'
import { PLAIN_GUI, type GuiFont, type GuiRole } from '../../../shared/gui'
import type { Pack } from '../../../shared/packs'

/** Ubiera okienka, dymki i teksty w grafiki z paczki. Bez nich zostaje zwykły styles.css. */

let sheet: HTMLStyleElement | null = null
let fonts: FontFace[] = []
let links: Partial<Record<string, string>> = {}
const FAMILY: Record<GuiFont, string> = { text: 'PaczkaTekst', title: 'PaczkaNaglowek' }

/** Adres obrazka z folderu gui, do użycia w <img>. */
export const guiLink = (name: string): string | undefined => links[`gui/${name}.png`]

export interface Outfit {
  css: string
  fonts: FontFace[]
  links: Partial<Record<string, string>>
}

/** Rolę koloru widać po nazwie właściwości: litery, tło albo ramka i cień. */
const roleOf = (property: string): GuiRole => (property === 'color' ? 'tekst' : property.startsWith('background') ? 'tlo' : 'linie')

function recolor(css: string, colors: Record<GuiRole, Record<string, string>>): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/([\w-]+)(\s*:\s*)([^;{}]*#[0-9a-f]{6}[^;{}]*)/gi, (_, property: string, colon: string, value: string) =>
    `${property}${colon}${value.replace(/#[0-9a-f]{6}/gi, (hex) => colors[roleOf(property)][hex.toLowerCase()] ?? hex)}`)
}

/** Ramka z dziewięciu części. Leży na kolorze elementu, więc jeden obrazek pasuje do każdego stanu. */
const frame = (url: string, corner: number, out: number) =>
  `border: 0 solid transparent; border-image: url("${url}") 15% fill / ${corner}px / ${out}px round;`

function frames(link: (name: string) => string | undefined): string {
  const [box, button, pressed, field, tail, panel] = ['ramka', 'przycisk', 'przycisk-wcisniety', 'pole', 'ogonek', 'panel'].map(link)
  const soft = (deep: number) => `box-shadow: 0 ${deep}px ${deep * 3}px rgba(0, 0, 0, 0.55);`
  return [
    box && `.pb { ${soft(3)} ${frame(box, 14, 3)} }`,
    button && `button.pb, .tag.pb { ${soft(2)} ${frame(button, 11, 2)} }`,
    pressed && `button.pb:active:not(:disabled), button.pb[aria-pressed='true'], button.pb[aria-checked='true'] { ${frame(pressed, 11, 2)} }`,
    field && `input.pb, textarea.pb { box-shadow: none; ${frame(field, 11, 2)} }`,
    tail && `.speech::before { display: none; } .speech::after, .pal .notice-card:last-child::after { clip-path: none; }
      .speech::after { left: calc(50% - 12px); bottom: -17px; width: 24px; height: 20px; background: url("${tail}") center / 100% 100% no-repeat; }
      .pal .notice-card:last-child::after { right: 72px; bottom: -17px; width: 24px; height: 20px; background: url("${tail}") center / 100% 100% no-repeat; }
      .desk[data-side='left'] .notice-card:last-child::after { left: 72px; }`,
    panel && `.chat, .galaxy-panel, .talk { background-image: url("${panel}"); background-size: 256px 256px; }`
  ].filter(Boolean).join('\n')
}

/** Przygotowuje strój, ale jeszcze go nie zakłada. */
export async function sew(pack: Pack | null): Promise<Outfit | null> {
  if (!pack || !(pack.gui || Object.keys(pack.fonts).length || Object.keys(pack.images).some((path) => path.startsWith('gui/')))) return null
  const gui = pack.gui ?? PLAIN_GUI
  const outfit: Outfit = { css: '', fonts: [], links: {} }
  for (const [path, bytes] of Object.entries(pack.images)) if (path.startsWith('gui/')) outfit.links[path] = URL.createObjectURL(new Blob([bytes!], { type: 'image/png' }))
  const loaded: Partial<Record<GuiFont, boolean>> = {}
  for (const role of ['text', 'title'] as const) {
    const bytes = pack.fonts[role]
    if (!bytes) continue
    try {
      outfit.fonts.push(await new FontFace(FAMILY[role], bytes.slice().buffer).load())
      loaded[role] = true
    } catch (error) {
      console.error('Czcionka z paczki:', error)
    }
  }
  // Cały arkusz jeszcze raz, w kolorach paczki: ta sama kolejność reguł, więc nic się nie rozjeżdża.
  let css = recolor(plain, gui.colors)
  const scale = (size: number, by: number) => `${Math.round(size * by * 10) / 10}px`
  // Zwykłe czcionki są szersze i większe od pikselowej, więc przy własnym piśmie paczki zaczynamy od mniejszych rozmiarów.
  css = css.replace('--text: 20px', `--text: ${scale(loaded.text ? 15 : 20, gui.textSize)}`)
  css = css.replace('--title: 30px', `--title: ${scale(loaded.title || loaded.text ? 24 : 30, gui.titleSize)}`)
  css = css.replace('--big: 40px', `--big: ${scale(loaded.title || loaded.text ? 26 : 40, gui.titleSize)}`)
  // Zaokrąglone rogi znaczą, że okienka paczki są gładkie: wtedy bez schodków.
  if (gui.radius > 0) css = css.replace('--corner: notch', '--corner: round').replace('--r: 4.8px', `--r: ${gui.radius}px`)
  if (loaded.text) css = css.replace("--font: 'VT323'", `--font: ${FAMILY.text}, 'VT323'`)
  const title = loaded.title ? `h1, .chat-head h2, .accounts-panel h2, .galaxy-panel h2, .naming h2, .look-panel h2, .screen-empty h2 { font-family: ${FAMILY.title}, var(--font); }` : ''
  outfit.css = `${css}\n${frames((name) => outfit.links[`gui/${name}.png`])}\n${title}`
  return outfit
}

/** Zakłada strój albo wraca do zwykłego wyglądu. */
export function dress(outfit: Outfit | null): void {
  const old = Object.values(links)
  for (const font of fonts) document.fonts.delete(font)
  fonts = outfit?.fonts ?? []
  links = outfit?.links ?? {}
  for (const font of fonts) document.fonts.add(font)
  if (outfit) {
    if (!sheet) sheet = document.createElement('style')
    sheet.textContent = outfit.css
    document.head.append(sheet) // zawsze za styles.css
  } else sheet?.remove()
  // Stare obrazki znikają z ekranu dopiero po następnym rysunku.
  setTimeout(() => old.forEach((url) => url && URL.revokeObjectURL(url)), 2000)
}
