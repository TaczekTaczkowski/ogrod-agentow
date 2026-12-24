import type { SpeakerId } from '../../shared/types'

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
    id: 'klapsa', name: 'Marian', full: 'Marian Złota Rączka', role: 'Buduje i wozi kod', working: 'Buduje', hello: 'Cześć! Napisz, co mam zbudować.',
    quips: ['Panie, kto panu to tak zbudował?', 'Kto znowu ruszał mój młotek?', 'Taczka nasmarowana, ruszamy?', 'Tu się podeprze, tam się przyklepie i będzie stało.']
  },
  {
    id: 'lukasowka', name: 'Gruszlock', full: 'Gruszlock Holmes', role: 'Szuka błędów', working: 'Tropi', hello: 'Cześć! Powiedz, co nie działa, a znajdę winowajcę.',
    quips: ['Elementarne, drogi ogrodniku.', 'Nic się przede mną nie ukryje.', 'U mnie działa. Ale sprawdzę.', 'Podejrzane. Bardzo podejrzane.']
  },
  {
    id: 'faworytka', name: 'Gruszkasso', full: 'Pablo Gruszkasso', role: 'Dba o wygląd', working: 'Maluje', hello: 'Cześć! Pokaż mi ekran, który ma być ładniejszy.',
    quips: ['Mam teraz okres błękitny.', 'Dwa piksele w lewo i ideał!', 'Uwaga, świeża farba!', 'Piękny dziś zamek, prawda?']
  },
  {
    id: 'konferencja', name: 'Gruszkiewicz', full: 'Adam Gruszkiewicz', role: 'Pisze teksty', working: 'Pisze', hello: 'Cześć! Powiedz, co napisać i dla kogo.',
    quips: ['Ogrodzie! Ojczyzno moja!', 'Przecinek czyni cuda.', 'Ciszej, mam wenę.', 'Kto nie czyta dokumentacji, ten błądzi.']
  }
]

export const PESTKA: AgentCard = {
  id: 'pestka', name: 'Egon', full: 'Egon Pestka', role: 'Pomaga planować', working: 'Planuje', hello: 'Cześć! Opowiedz mi swój pomysł, a zrobię z niego plan.',
  quips: ['Mam plan!', 'Plan jest genialny, co do sekundy.', 'Podlej mnie, proszę.', 'Z małej pestki duże drzewo!']
}

export const JESION: AgentCard = {
  id: 'jesion', name: 'Jesion', role: 'Drzewo świata, rozdziela pracę', working: 'Rozdziela', hello: 'Witaj w moim cieniu! Powiedz, co chcesz zrobić, a ja wybiorę gruszki, dam im skille i polecenia.',
  quips: ['Ho, ho! Łaskoczesz mnie w korę!', 'Mam dziewięć światów na głowie, a i tak się uśmiecham.', 'Wiewiórka mówi, że idzie Ci świetnie.', 'Korzenie głęboko, humor wysoko!', 'Szu, szu... to był żart po drzewiemu.', 'Kto podlewa pomysły, ten zbiera gruszki.']
}
