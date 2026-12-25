import type { SpeakerId } from '../../shared/types'
import { t } from '../../shared/i18n'

export interface AgentCard {
  id: SpeakerId
  name: string
  /** Pełne imię, do nagłówka rozmowy. */
  full?: string
  role: string
  working: string
  hello: string
  /** Co mówi, gdy się go kliknie. */
  quips: string[]
}

export const AGENTS: AgentCard[] = [
  {
    id: 'klapsa', name: 'Marian', full: 'Marian Złota Rączka', role: t`Buduje i wozi kod`, working: t`Buduje`, hello: t`Cześć! Napisz, co mam zbudować.`,
    quips: [t`Panie, kto panu to tak zbudował?`, t`Kto znowu ruszał mój młotek?`, t`Taczka nasmarowana, ruszamy?`, t`Tu się podeprze, tam się przyklepie i będzie stało.`]
  },
  {
    id: 'lukasowka', name: 'Gruszlock', full: 'Gruszlock Holmes', role: t`Szuka błędów`, working: t`Tropi`, hello: t`Cześć! Powiedz, co nie działa, a znajdę winowajcę.`,
    quips: [t`Elementarne, drogi ogrodniku.`, t`Nic się przede mną nie ukryje.`, t`U mnie działa. Ale sprawdzę.`, t`Podejrzane. Bardzo podejrzane.`]
  },
  {
    id: 'faworytka', name: 'Gruszkasso', full: 'Pablo Gruszkasso', role: t`Dba o wygląd`, working: t`Maluje`, hello: t`Cześć! Pokaż mi ekran, który ma być ładniejszy.`,
    quips: [t`Mam teraz okres błękitny.`, t`Dwa piksele w lewo i ideał!`, t`Uwaga, świeża farba!`, t`Piękny dziś zamek, prawda?`]
  },
  {
    id: 'konferencja', name: 'Gruszkiewicz', full: 'Adam Gruszkiewicz', role: t`Pisze teksty`, working: t`Pisze`, hello: t`Cześć! Powiedz, co napisać i dla kogo.`,
    quips: [t`Ogrodzie! Ojczyzno moja!`, t`Przecinek czyni cuda.`, t`Ciszej, mam wenę.`, t`Kto nie czyta dokumentacji, ten błądzi.`]
  }
]

export const PESTKA: AgentCard = {
  id: 'pestka', name: 'Egon', full: 'Egon Pestka', role: t`Pomaga planować`, working: t`Planuje`, hello: t`Cześć! Opowiedz mi swój pomysł, a zrobię z niego plan.`,
  quips: [t`Mam plan!`, t`Plan jest genialny, co do sekundy.`, t`Podlej mnie, proszę.`, t`Z małej pestki duże drzewo!`]
}

export const JESION: AgentCard = {
  id: 'jesion', name: 'Jesion', role: t`Drzewo świata, rozdziela pracę`, working: t`Rozdziela`, hello: t`Witaj w moim cieniu! Powiedz, co chcesz zrobić, a ja wybiorę gruszki, dam im skille i polecenia.`,
  quips: [t`Ho, ho! Łaskoczesz mnie w korę!`, t`Mam dziewięć światów na głowie, a i tak się uśmiecham.`, t`Wiewiórka mówi, że idzie Ci świetnie.`, t`Korzenie głęboko, humor wysoko!`, t`Szu, szu... to był żart po drzewiemu.`, t`Kto podlewa pomysły, ten zbiera gruszki.`]
}
