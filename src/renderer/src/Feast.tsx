import { useEffect, useState } from 'react'
import type { AgentId, SpeakerId } from '../../shared/types'
import { playCarol } from './world/carol'
import { isEve } from './world/feast'
import { t } from '../../shared/i18n'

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
    jesion: t`Pierwsza gwiazdka! Siadamy do stołu.`,
    klapsa: t`Stół zbudowałem sam. Trzyma się na słowo honoru!`,
    faworytka: t`Obrus haftowałem piksel po pikselu.`,
    pestka: t`To moja pierwsza Wigilia!`,
    lukasowka: t`Sprawdziłem: potraw jest dokładnie dwanaście.`,
    konferencja: t`Jedno miejsce jest puste. To dla Ciebie.`
  },
  wafer: {
    jesion: t`Rośnij zdrowo i miej mocne korzenie.`,
    klapsa: t`Żeby wszystko, co zbudujesz, stało prosto!`,
    faworytka: t`Kolorowych dni i ani jednego krzywego piksela!`,
    pestka: t`Żeby każdy Twój pomysł wykiełkował!`,
    lukasowka: t`Zdrowia i zera błędów na koniec dnia.`,
    konferencja: t`Samych dobrych rozdziałów w nowym roku.`
  },
  thanks: {
    jesion: t`Dobre słowo grzeje lepiej niż słońce.`,
    klapsa: t`Dla Ciebie zawsze załaduję pełną taczkę!`,
    faworytka: t`Ojej, zaraz się rozmażę!`,
    pestka: t`Urosłem z dumy o cały centymetr!`,
    lukasowka: t`Żadnych uwag. To było idealne.`,
    konferencja: t`Zapiszę to sobie na pierwszej stronie.`
  },
  gifts: {
    jesion: t`Najlepszy prezent to pełny ogród.`,
    klapsa: t`Nowy młotek! Czy mogę coś przybić?`,
    faworytka: t`Obraz! Powieszę go na zamku.`,
    pestka: t`Konewka! Teraz podleję się sam.`,
    lukasowka: t`Lupa! Żaden robak mi nie ucieknie.`,
    konferencja: t`Pióro! Zaczynam od podziękowań.`
  }
}
const TURNS: SpeakerId[] = ['jesion', 'klapsa', 'faworytka', 'pestka', 'lukasowka', 'konferencja']
/** Ile mija od kliknięcia do pierwszych słów: prezenty muszą najpierw spaść i się otworzyć. */
export const PAUSE: Record<FeastAct, number> = { start: 900, wafer: 500, thanks: 500, gifts: 2600 }
export const lines = (act: FeastAct, here: SpeakerId[]): Array<{ who: SpeakerId; text: string }> => TURNS.filter((who) => here.includes(who)).map((who) => ({ who, text: SAY[act][who] }))
export const chatter = (who: SpeakerId): string => {
  const texts = [SAY.start[who], SAY.wafer[who], ...(who === 'jesion' ? [t`Dziś zwierzęta mówią ludzkim głosem. Ja mówię cały rok.`] : [t`Dokładkę poproszę!`, t`Wesołych Świąt!`])]
  return texts[Math.floor(Math.random() * texts.length)]
}
export const DISHES = [t`barszcz z uszkami`, t`pierogi z kapustą i grzybami`, t`karp smażony`, t`kompot z suszu`, t`makowiec`, t`kutia`, t`śledź w oleju`, t`kapusta z grochem`, t`zupa grzybowa`, t`ryba po grecku`, t`kluski z makiem`, t`opłatek z miodem`]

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
    <section className="feast-bar" aria-label={t`Wigilia`}>
      <button className="pb light" onClick={() => act('wafer')}>
        {t`Opłatek`}
      </button>
      <button className="pb light" onClick={() => act('thanks')}>
        {t`Podziękuj`}
      </button>
      <button className="pb light" onClick={() => act('gifts')}>
        {t`Prezenty`}
      </button>
      <button className="pb light" aria-pressed={feast.carol} onClick={() => onChange({ ...feast, carol: !feast.carol })}>
        {t`Kolęda`}
      </button>
      <button className="pb light" onClick={onEnd}>
        {t`Zakończ`}
      </button>
    </section>
  )
}

/** Gruszki, które mogą usiąść: pracująca zostaje przy swojej robocie. */
export const guests = (agents: AgentId[], statuses: Record<SpeakerId, { status: string }>): AgentId[] => agents.filter((id) => statuses[id].status === 'idle')
