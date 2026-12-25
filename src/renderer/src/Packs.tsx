import { useCallback, useEffect, useRef, useState } from 'react'
import type { PackInfo, PackList } from '../../shared/packs'
import type { Result } from '../../shared/types'
import { Icon } from './Icon'
import { decode, useSkin } from './world/skin'
import { template } from './world/template'
import { t } from '../../shared/i18n'


function PackIcon({ icon }: { icon: PackInfo['icon'] }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let current = true
    if (icon) {
      decode(icon).then(
        (image) => {
          const canvas = ref.current
          if (!current || !canvas) return
          canvas.width = image.width
          canvas.height = image.height
          canvas.getContext('2d')!.drawImage(image, 0, 0)
        },
        (error) => console.error('Ikonka paczki:', error)
      )
    }
    return () => {
      current = false
    }
  }, [icon])
  return icon ? <canvas ref={ref} className="pack-icon" aria-hidden="true" /> : <Icon name="brush" />
}

/** Lista paczek grafik. Wybrana od razu zmienia ogród widoczny za panelem. */
export function PacksPanel() {
  const [packs, setPacks] = useState<PackList | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const skin = useSkin()

  // Autor poprawia pliki w innym programie, więc po powrocie do okna czytamy je jeszcze raz.
  const read = useCallback(() => void window.garden.listPacks().then(setPacks), [])
  useEffect(() => {
    read()
    window.addEventListener('focus', read)
    return () => window.removeEventListener('focus', read)
  }, [read, skin])

  const run = async (action: () => Promise<Result<PackList>>) => {
    setBusy(true)
    setError('')
    try {
      const result = await action()
      if (result.ok) setPacks(result.value)
      else setError(result.error)
    } catch (problem) {
      console.error(problem)
      setError(t`Coś poszło nie tak. Spróbuj ponownie.`)
    } finally {
      setBusy(false)
    }
  }

  if (!packs) return <p>{t`Sprawdzam…`}</p>
  const row = (id: string | null, name: string, note: string, icon: PackInfo['icon'], broken = false) => (
    <button className="nav-item" aria-pressed={packs.active === id} disabled={busy || broken} title={note} onClick={() => void run(() => window.garden.usePack(id))}>
      <span className="nav-icon">
        <PackIcon icon={icon} />
      </span>
      <span className="nav-label">
        {name}
        {note && <small>{note}</small>}
      </span>
    </button>
  )
  return (
    <>
      <h3>{t`Paczki grafik`}</h3>
      <ul className="pack-list">
        <li className="pack">{row(null, t`Domyślna`, t`Wygląd z aplikacji`, null)}</li>
        {packs.list.map((pack) => (
          <li key={pack.id}>
            <div className="pack">
              {row(pack.id, pack.name, [pack.author, pack.about].filter(Boolean).join(': '), pack.icon, pack.broken)}
              {!pack.builtIn && (
                <button className="pb light pack-remove" disabled={busy} aria-label={t`Przenieś do Kosza: ${pack.name}`} title={t`Przenieś do Kosza`} onClick={() => void run(() => window.garden.removePack(pack.id))}>
                  <Icon name="trash" />
                </button>
              )}
            </div>
            {pack.problems.length > 0 && (
              <ul className="pack-notes">
                {pack.problems.slice(0, 3).map((problem) => (
                  <li key={problem}>{problem}</li>
                ))}
                {pack.problems.length > 3 && <li>{t`i jeszcze`} {pack.problems.length - 3}</li>}
              </ul>
            )}
          </li>
        ))}
      </ul>
      {error && <p role="alert">{error}</p>}
      <div className="pack-actions">
        <button className="pb dark" disabled={busy} onClick={() => void run(() => window.garden.importPack())}>
          {t`Wczytaj folder`}
        </button>
        <button className="pb light" disabled={busy} onClick={() => void run(async () => window.garden.exportPack(template()))}>
          {t`Nowa z domyślnych`}
        </button>
        <button className="pb light" onClick={() => void window.garden.openPacks()}>
          {t`Otwórz folder paczek`}
        </button>
      </div>
    </>
  )
}
