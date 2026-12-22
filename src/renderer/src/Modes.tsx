import { GOD_ID, GOD_MODES, GOD_NAME, OFFICE_ID, OFFICE_NAME, type GodMode } from '../../shared/types'

/** Karta Gruszko BOGA do rozmowy. */
export const GOD = {
  id: GOD_ID,
  name: GOD_NAME,
  role: 'Szef wszystkich ogrodów',
  hello: 'Jam jest Gruszko BÓG. Mam w opiece wszystkie Twoje ogrody. Powiedz, który mam ocenić, poprawić albo wysłać na GitHuba.'
} as const

/** Karta bożka. */
export const BOZEK = {
  id: OFFICE_ID,
  name: OFFICE_NAME,
  role: 'Prowadzi biuro: poczta, pliki i kalendarz Google',
  hello: 'Cześć, tu Bożek! Prowadzę Twoje biuro. Przejrzę pocztę, znajdę arkusz, przypilnuję kalendarza. Bez Twojej zgody nic nie wyślę ani nie zmienię.'
} as const

const MODES: Record<GodMode, { name: string; about: string }> = {
  rozkaz: { name: 'Rozkaz', about: 'Sam ocenia i zleca poprawki. Rozpatruje też za Ciebie prośby gruszek o zgodę.' },
  rownowaga: { name: 'Równowaga', about: 'Drobiazgi rozstrzyga sam. Pyta o ważne sprawy.' },
  narada: { name: 'Narada', about: 'Pyta Cię, co zmienić i czy wynik jest w porządku. Zgody wymaga każda zmiana.' }
}

export function ModePicker({ mode, brief = false }: { mode: GodMode; brief?: boolean }) {
  return (
    <div className="modes" role="radiogroup" aria-label="Tryb">
      {GOD_MODES.map((other) => (
        <button key={other} className="pb" role="radio" aria-checked={other === mode} title={MODES[other].about} onClick={() => void window.garden.setGodMode(other)}>
          {MODES[other].name}
        </button>
      ))}
      {!brief && <p className="hint">{MODES[mode].about} Komendy i wysyłanie na GitHuba zawsze pytają.</p>}
    </div>
  )
}
