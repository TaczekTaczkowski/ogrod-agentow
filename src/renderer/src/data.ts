import type { SpeakerId } from '../../shared/types'

export interface AgentCard {
  id: SpeakerId
  name: string
  role: string
  working: string
  hello: string
  /** Co mówi, gdy się ją kliknie. */
  quips: string[]
}

export const AGENTS: AgentCard[] = [
  {
    id: 'klapsa', name: 'Klapsa', role: 'Buduje i wozi kod', working: 'Buduje', hello: 'Cześć! Napisz, co mam zbudować.',
    quips: ['Cegła do cegły i gotowe!', 'Kto znowu ruszał mój młotek?', 'Taczka nasmarowana, ruszamy?', 'Hej, to łaskocze!']
  },
  {
    id: 'lukasowka', name: 'Lukasówka', role: 'Szuka błędów', working: 'Tropi', hello: 'Cześć! Powiedz, co nie działa, a znajdę winowajcę.',
    quips: ['Czuję tu robaka...', 'Nic się przede mną nie ukryje.', 'U mnie działa. Ale sprawdzę.', 'Podejrzane. Bardzo podejrzane.']
  },
  {
    id: 'faworytka', name: 'Faworytka', role: 'Dba o wygląd', working: 'Maluje', hello: 'Cześć! Pokaż mi ekran, który ma być ładniejszy.',
    quips: ['Tu przydałby się inny odcień.', 'Dwa piksele w lewo i ideał!', 'Uwaga, świeża farba!', 'Piękny dziś zamek, prawda?']
  },
  {
    id: 'konferencja', name: 'Konferencja', role: 'Pisze teksty', working: 'Pisze', hello: 'Cześć! Powiedz, co napisać i dla kogo.',
    quips: ['Przecinek czyni cuda.', 'Rozdział pierwszy: gruszka.', 'Ciszej, mam wenę.', 'Kto nie czyta dokumentacji, ten błądzi.']
  }
]

export const PESTKA: AgentCard = {
  id: 'pestka', name: 'Pestka', role: 'Pomaga planować', working: 'Planuje', hello: 'Cześć! Opowiedz mi swój pomysł, a zrobię z niego plan.',
  quips: ['Dopiero kiełkuję!', 'Mam pomysł na pomysł.', 'Podlej mnie, proszę.', 'Z małej pestki duże drzewo!']
}

export const JESION: AgentCard = {
  id: 'jesion', name: 'Jesion', role: 'Drzewo świata, rozdziela pracę', working: 'Rozdziela', hello: 'Witaj w moim cieniu! Powiedz, co chcesz zrobić, a ja wybiorę gruszki, dam im skille i polecenia.',
  quips: ['Ho, ho! Łaskoczesz mnie w korę!', 'Mam dziewięć światów na głowie, a i tak się uśmiecham.', 'Wiewiórka mówi, że idzie Ci świetnie.', 'Korzenie głęboko, humor wysoko!', 'Szu, szu... to był żart po drzewiemu.', 'Kto podlewa pomysły, ten zbiera gruszki.']
}
