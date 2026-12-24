import { useEffect, useState } from 'react'
import type { AgentId, SpeakerId } from '../../shared/types'
import { playCarol } from './world/carol'
import { isEve } from './world/feast'

export type FeastAct = 'start' | 'wafer' | 'thanks' | 'gifts'
/** Trwająca Wigilia: ostatnia rzecz, o którą poprosił użytkownik, i czy gra kolęda. */
export interface Feast {
  key: number
  act: FeastAct
  carol: boolean
}

type Lines = Record<SpeakerId, string>
/** Co mówią przy stole. To tylko zabawa w aplikacji: Claude nie dostaje żadnego zapytania. */
const SAY: Record<FeastAct, Lines> = {
  start: {
    jesion: 'Pierwsza gwiazdka! Siadamy do stołu.',
    klapsa: 'Stół zbudowałem sam. Trzyma się na słowo honoru!',
    faworytka: 'Obrus haftowałem piksel po pikselu.',
    pestka: 'To moja pierwsza Wigilia!',
    lukasowka: 'Sprawdziłem: potraw jest dokładnie dwanaście.',
    konferencja: 'Jedno miejsce jest puste. To dla Ciebie.'
  },
  wafer: {
    jesion: 'Rośnij zdrowo i miej mocne korzenie.',
    klapsa: 'Żeby wszystko, co zbudujesz, stało prosto!',
    faworytka: 'Kolorowych dni i ani jednego krzywego piksela!',
    pestka: 'Żeby każdy Twój pomysł wykiełkował!',
    lukasowka: 'Zdrowia i zera błędów na koniec dnia.',
    konferencja: 'Samych dobrych rozdziałów w nowym roku.'
  },
  thanks: {
    jesion: 'Dobre słowo grzeje lepiej niż słońce.',
    klapsa: 'Dla Ciebie zawsze załaduję pełną taczkę!',
    faworytka: 'Ojej, zaraz się rozmażę!',
    pestka: 'Urosłem z dumy o cały centymetr!',
    lukasowka: 'Żadnych uwag. To było idealne.',
    konferencja: 'Zapiszę to sobie na pierwszej stronie.'
  },
  gifts: {
    jesion: 'Najlepszy prezent to pełny ogród.',
    klapsa: 'Nowy młotek! Czy mogę coś przybić?',
    faworytka: 'Obraz! Powieszę go na zamku.',
    pestka: 'Konewka! Teraz podleję się sam.',
    lukasowka: 'Lupa! Żaden robak mi nie ucieknie.',
    konferencja: 'Pióro! Zaczynam od podziękowań.'
  }
}
const TURNS: SpeakerId[] = ['jesion', 'klapsa', 'faworytka', 'pestka', 'lukasowka', 'konferencja']
/** Ile mija od kliknięcia do pierwszych słów: prezenty muszą najpierw spaść i się otworzyć. */
export const PAUSE: Record<FeastAct, number> = { start: 900, wafer: 500, thanks: 500, gifts: 2600 }
export const lines = (act: FeastAct, here: SpeakerId[]): Array<{ who: SpeakerId; text: string }> => TURNS.filter((who) => here.includes(who)).map((who) => ({ who, text: SAY[act][who] }))
export const chatter = (who: SpeakerId): string => {
  const texts = [SAY.start[who], SAY.wafer[who], ...(who === 'jesion' ? ['Dziś zwierzęta mówią ludzkim głosem. Ja mówię cały rok.'] : ['Dokładkę poproszę!', 'Wesołych Świąt!'])]
  return texts[Math.floor(Math.random() * texts.length)]
}
export const DISHES = ['barszcz z uszkami', 'pierogi z kapustą i grzybami', 'karp smażony', 'kompot z suszu', 'makowiec', 'kutia', 'śledź w oleju', 'kapusta z grochem', 'zupa grzybowa', 'ryba po grecku', 'kluski z makiem', 'opłatek z miodem']

/** Czy dziś jest Wigilia. Sprawdza co minutę, więc przycisk pojawia się i znika sam. */
export function useEve(): boolean {
  const [eve, setEve] = useState(() => isEve())
  useEffect(() => {
    const timer = setInterval(() => setEve(isEve()), 60_000)
    return () => clearInterval(timer)
  }, [])
  return eve
}

export function FeastBar({ feast, onChange, onEnd }: { feast: Feast; onChange: (feast: Feast) => void; onEnd: () => void }) {
  useEffect(() => (feast.carol ? playCarol() : undefined), [feast.carol])
  const act = (next: FeastAct) => onChange({ ...feast, key: feast.key + 1, act: next })
  return (
    <section className="feast-bar" aria-label="Wigilia">
      <button className="pb light" onClick={() => act('wafer')}>
        Opłatek
      </button>
      <button className="pb light" onClick={() => act('thanks')}>
        Podziękuj
      </button>
      <button className="pb light" onClick={() => act('gifts')}>
        Prezenty
      </button>
      <button className="pb light" aria-pressed={feast.carol} onClick={() => onChange({ ...feast, carol: !feast.carol })}>
        Kolęda
      </button>
      <button className="pb light" onClick={onEnd}>
        Zakończ
      </button>
    </section>
  )
}

/** Gruszki, które mogą usiąść: pracująca zostaje przy swojej robocie. */
export const guests = (agents: AgentId[], statuses: Record<SpeakerId, { status: string }>): AgentId[] => agents.filter((id) => statuses[id].status === 'idle')
