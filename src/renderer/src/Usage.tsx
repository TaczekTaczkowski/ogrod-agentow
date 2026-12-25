import { PAUSE_LEVELS, TASK_SIZES, type TaskSize, type UsageRules } from '../../shared/types'
import { t } from '../../shared/i18n'


const SIZES: Record<TaskSize, { name: string; about: string }> = {
  small: { name: t`Małe`, about: t`Częste przerwy, najmniejsze zużycie planu.` },
  normal: { name: t`Zwykłe`, about: t`Przerwa tylko przy dużych zadaniach.` },
  big: { name: t`Duże`, about: t`Rzadkie przerwy. Jedno zadanie może zużyć sporą część planu.` }
}

/** Kiedy postacie mają przerwać pracę i zapytać, czy kontynuować. */
export function UsagePanel({ usage }: { usage: UsageRules }) {
  return (
    <>
      <h3 id="usage-size">{t`Zadania bez przerwy`}</h3>
      <div className="modes" role="radiogroup" aria-labelledby="usage-size">
        {TASK_SIZES.map((size) => (
          <button key={size} className="pb" role="radio" aria-checked={usage.size === size} onClick={() => void window.garden.setUsage({ size })}>
            {SIZES[size].name}
          </button>
        ))}
        <p className="hint">{SIZES[usage.size].about}</p>
      </div>
      <h3 id="usage-pause">{t`Przerwa przy limicie planu`}</h3>
      <div className="modes" role="radiogroup" aria-labelledby="usage-pause">
        {[...PAUSE_LEVELS, null].map((pauseAt) => (
          <button key={pauseAt ?? 'none'} className="pb" role="radio" aria-checked={usage.pauseAt === pauseAt} onClick={() => void window.garden.setUsage({ pauseAt })}>
            {pauseAt === null ? t`Brak` : `${pauseAt}%`}
          </button>
        ))}
        <p className="hint">{usage.pauseAt === null ? t`Postacie pracują, aż limit się skończy.` : t`Potem zapytam, czy pracować dalej.`}</p>
      </div>
    </>
  )
}
