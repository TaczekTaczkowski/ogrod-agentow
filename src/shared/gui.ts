/** Wygląd dymków, okienek, przycisków i tekstów, który może zmienić paczka. */

/** Ramki mają 160x160: rogi po 24 zostają bez zmian, a środek i boki się powtarzają. */
export const GUI_FRAMES = ['ramka', 'przycisk', 'przycisk-wcisniety', 'pole'] as const
export const GUI_SURFACES = { ogonek: [24, 20], panel: [256, 256] } as const
/** Ikony z menu i przycisków. Rozmiar taki jak siatka domyślnej ikony. */
export const GUI_ICONS = {
  planet: [15, 15], galaxy: [15, 15], sprout: [15, 13], chest: [16, 12], send: [11, 11], stop: [8, 8], plus: [8, 8], detach: [12, 12],
  less: [8, 2], trash: [12, 11], brush: [13, 12], person: [13, 12], bell: [14, 14], back: [13, 11], arrow: [20, 32]
} as const
export type GuiIcon = keyof typeof GUI_ICONS

export const GUI_FILE = 'gui/gui.json'
/** Pierwszy pasujący plik wygrywa. Naglowek: tylko duże napisy, domyślnie ta sama czcionka co tekst. */
export const GUI_FONTS = {
  text: ['gui/czcionka.woff2', 'gui/czcionka.ttf', 'gui/czcionka.otf'],
  title: ['gui/naglowek.woff2', 'gui/naglowek.ttf', 'gui/naglowek.otf']
} as const
export type GuiFont = keyof typeof GUI_FONTS

/** Ten sam kolor bywa tłem i literami, więc każda rola ma własne zamienniki. */
export const GUI_ROLES = ['tlo', 'tekst', 'linie'] as const
export type GuiRole = (typeof GUI_ROLES)[number]

export interface Gui {
  /** Powiększenie liter: 1 to rozmiar domyślny. */
  textSize: number
  titleSize: number
  /** Zaokrąglenie rogów w pikselach. */
  radius: number
  colors: Record<GuiRole, Record<string, string>>
}

export const PLAIN_GUI: Gui = { textSize: 1, titleSize: 1, radius: 0, colors: { tlo: {}, tekst: {}, linie: {} } }
