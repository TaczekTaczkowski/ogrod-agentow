import { TREE_ID, type AgentId, type AppState, type SpeakerId } from '../../shared/types'
import { t } from '../../shared/i18n'

/** Zadania, za które była już nagroda. Każde udane zadanie to jeden posiłek. To tylko zabawa: Claude nie dostaje zapytania. */
const rewarded = new Set<string>()

const task = (state: AppState, who: SpeakerId): string => `${state.active}|${who}|${state.agents[who].messages.findLast(({ from }) => from === 'agent')?.id}`

/** Komu należy się nagroda. Jesion czeka, aż skończą też gruszki, którym rozdzielił pracę. */
export function hungry(state: AppState, pears: AgentId[]): SpeakerId[] {
  const resting = (who: SpeakerId) => state.agents[who].status === 'idle' && !state.agents[who].paused
  const all: SpeakerId[] = [TREE_ID, ...pears]
  return all.filter((who) => resting(who) && state.agents[who].outcome === 'done' && !rewarded.has(task(state, who)) && (who !== TREE_ID || pears.every(resting)))
}

export const reward = (state: AppState, who: SpeakerId): void => void rewarded.add(task(state, who))

/** Podziękowania pasują do każdego przysmaku, także z paczki grafik. */
export const THANKS: Record<SpeakerId, string> = {
  jesion: t`Aaach! Prosto w korzenie.`,
  klapsa: t`Pycha! Jeszcze się ruszał.`,
  lukasowka: t`Dowód zjedzony. Sprawa zamknięta.`,
  faworytka: t`Co za smak! Co za kolor!`,
  konferencja: t`Krótka historia, ale soczysta.`,
  pestka: t`Próbował uciec. Przewidziałem to w planie.`
}
