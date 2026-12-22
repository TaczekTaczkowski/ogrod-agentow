import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type RefObject } from 'react'
import { AGENT_IDS, AGENT_NAMES, type AppState, type GardenInfo, type Offer, type Repo } from '../../shared/types'
import { Accounts } from './Accounts'
import { Icon } from './Icon'
import { GalaxyScene, PlanetScene, planetSpots, repoSpots } from './world/space'

/** Podłącza scenę do płótna i pilnuje rozmiaru okna. */
function useScene<T extends PlanetScene | GalaxyScene>(create: (canvas: HTMLCanvasElement) => T): {
  canvas: RefObject<HTMLCanvasElement | null>
  scene: RefObject<T | null>
  size: { width: number; height: number }
} {
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<T | null>(null)
  const [size, setSize] = useState({ width: 1000, height: 800 })
  useLayoutEffect(() => {
    const made = create(canvas.current!)
    scene.current = made
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width, height })
      made.resize(width, height)
    })
    observer.observe(canvas.current!.parentElement!)
    return () => {
      observer.disconnect()
      made.destroy()
    }
    // Scena powstaje raz, przy otwarciu ekranu.
  }, [])
  return { canvas, scene, size }
}

function gardenStatus(garden: GardenInfo): string {
  if (garden.asks) return 'Czeka na zgodę'
  if (garden.working) return `Pracuje: ${garden.working}`
  return 'Spokój'
}

/** Tyle drzew mieści się wygodnie na jednej planecie. */
const PAGE = 7

/** Planeta: każde drzewo to osobny ogród, czyli projekt. */
export function PlanetScreen({ state, onEnter, onGalaxy }: { state: AppState; onEnter: () => void; onGalaxy: () => void }) {
  const { canvas, scene, size } = useScene((element) => new PlanetScene(element))
  const [hovered, setHovered] = useState(-1)
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const pages = Math.ceil(Math.max(1, state.gardens.length) / PAGE)
  const [page, setPage] = useState(() => Math.max(0, Math.floor(state.gardens.findIndex((garden) => garden.path === state.active) / PAGE)))
  const first = Math.min(page, pages - 1) * PAGE
  const gardens = useMemo(() => state.gardens.slice(first, first + PAGE), [state.gardens, first])
  const spots = planetSpots(size.width, size.height, gardens.length + 1)

  useEffect(() => {
    scene.current?.update(
      gardens.map(({ path, theme, working, asks }) => ({ theme, working, asks, active: path === state.active })),
      hovered
    )
  }, [scene, gardens, state.active, hovered])

  async function enter(index: number) {
    if (index < gardens.length) {
      await window.garden.selectGarden(gardens[index].path)
      onEnter()
    } else setNaming(true)
  }

  async function create(event: FormEvent) {
    event.preventDefault()
    const result = await window.garden.createGarden(name)
    if (result.ok) onEnter()
    else setError(result.error)
  }

  return (
    <main className="space">
      <canvas ref={canvas} className="scene" aria-hidden="true" />
      <header className="topbar">
        <div className="topbar-side">
          <h1>Wybierz ogród</h1>
          <p className="space-hint">{state.root}</p>
        </div>
        <div className="topbar-actions topbar-right">
          {state.active && (
            <button className="pb light icon-button" aria-label="Wróć do ogrodu" title="Wróć do ogrodu" onClick={onEnter}>
              <Icon name="back" />
            </button>
          )}
          <button className="pb violet icon-button" aria-label="Galaktyka skilli" title="Galaktyka skilli" onClick={onGalaxy}>
            <Icon name="galaxy" />
          </button>
          <Accounts />
        </div>
      </header>
      {spots.map((spot, index) => {
        const garden = gardens[index] as GardenInfo | undefined
        const hover = { onPointerEnter: () => setHovered(index), onPointerLeave: () => setHovered(-1) }
        return (
          <div key={garden?.path ?? 'new'} {...hover}>
            <div className="planet-tree" style={{ left: spot.x, top: spot.y }} onClick={() => void enter(index)} />
            <div className="planet-label" style={{ left: Math.min(Math.max(spot.labelX, 105), size.width - 105), top: spot.labelY }}>
              <button
                className={`pb planet-name ${garden ? '' : 'dark'}`}
                data-theme={garden?.theme}
                aria-current={garden ? garden.path === state.active : undefined}
                title={garden?.path}
                onFocus={() => setHovered(index)}
                onBlur={() => setHovered(-1)}
                onClick={() => void enter(index)}
              >
                <span>{garden ? garden.name : '+ Nowy ogród'}</span>
                <small>{garden ? `${gardenStatus(garden)}${first + index < 9 ? ` · Ctrl+${first + index + 1}` : ''}` : 'Nowy projekt'}</small>
              </button>
              {garden && (
                <button
                  className="planet-remove"
                  aria-label={`Usuń z planety: ${garden.name}`}
                  title="Usuń z planety (pliki zostają na dysku)"
                  disabled={garden.working > 0}
                  onClick={() => void window.garden.removeGarden(garden.path)}
                >
                  ×
                </button>
              )}
            </div>
          </div>
        )
      })}
      {pages > 1 && (
        <div className="pages">
          <button className="pb light" disabled={first === 0} onClick={() => setPage(first / PAGE - 1)}>
            Poprzednie
          </button>
          <button className="pb light" disabled={first + PAGE >= state.gardens.length} onClick={() => setPage(first / PAGE + 1)}>
            Następne
          </button>
        </div>
      )}
      {naming && (
        <form className="pb naming" onSubmit={(event) => void create(event)} onKeyDown={(event) => event.key === 'Escape' && (event.stopPropagation(), setNaming(false))}>
          <h2>Nowy ogród</h2>
          <input className="pb" autoFocus aria-label="Nazwa projektu" placeholder="Nazwa projektu" maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
          <p className="hint">{error || `Powstanie folder w ${state.root}`}</p>
          <div className="naming-actions">
            <button className="pb dark" type="submit" disabled={!name.trim()}>
              Zasadź
            </button>
            <button className="pb light" type="button" onClick={() => void window.garden.addGarden().then((added) => added && onEnter())}>
              Inny folder
            </button>
            <button className="pb light" type="button" onClick={() => setNaming(false)}>
              Anuluj
            </button>
          </div>
        </form>
      )}
    </main>
  )
}

const starText = (count: number) => (count >= 1000 ? `${Math.round(count / 1000)} tys.` : String(count))
const offerKey = (offer: Offer) => `${offer.repo}/${offer.path}`

/** Galaktyka: planety to repozytoria ze skillami. */
export function GalaxyScreen({ state, onBack, onPlanet }: { state: AppState; onBack: () => void; onPlanet: () => void }) {
  const { canvas, scene, size } = useScene((element) => new GalaxyScene(element))
  const [query, setQuery] = useState('')
  const [repos, setRepos] = useState<Repo[]>([])
  const [searching, setSearching] = useState(true)
  const [chosen, setChosen] = useState<string | null>(null)
  const [offers, setOffers] = useState<Offer[] | null>(null)
  const [filter, setFilter] = useState('')
  const [error, setError] = useState('')
  const [news, setNews] = useState('')
  const [busy, setBusy] = useState<string[]>([])
  const lastSearch = useRef(0)
  const lastRepo = useRef(0)

  const spots = repoSpots(size.width, size.height, repos.map((repo) => repo.stars))
  // Dwa repozytoria o tej samej nazwie odróżnia właściciel.
  const label = (name: string) => {
    const [owner, short] = name.split('/')
    return repos.filter((other) => other.name.endsWith(`/${short}`)).length > 1 ? owner : short
  }

  useEffect(() => {
    scene.current?.update(repos.map((repo) => repo.stars), repos.findIndex((repo) => repo.name === chosen))
  }, [scene, repos, chosen])

  async function search(text: string) {
    const id = ++lastSearch.current
    setSearching(true)
    setError('')
    const result = await window.garden.searchRepos(text)
    if (id !== lastSearch.current) return
    setSearching(false)
    if (!result.ok) return setError(result.error)
    setRepos(result.value)
    close()
    if (!result.value.length) setError('Nic nie znalazłem. Spróbuj innego słowa, najlepiej po angielsku.')
  }

  useEffect(() => {
    void search('')
  }, [])

  function close() {
    lastRepo.current++
    setChosen(null)
    setOffers(null)
  }

  async function open(repo: string) {
    const id = ++lastRepo.current
    setChosen(repo)
    setOffers(null)
    setFilter('')
    setError('')
    const result = await window.garden.listOffers(repo)
    if (id !== lastRepo.current) return
    if (result.ok) setOffers(result.value)
    else {
      setOffers([])
      setError(result.error)
    }
  }

  async function add(offer: Offer) {
    const key = offerKey(offer)
    setBusy((all) => [...all, key])
    setError('')
    const result = await window.garden.addSkill(offer.repo, offer.path)
    setBusy((all) => all.filter((other) => other !== key))
    if (!result.ok) return setError(result.error)
    setNews(result.value.text)
    setOffers((all) => all?.map((other) => (offerKey(other) === key ? { ...other, installed: result.value.id } : other)) ?? null)
  }

  async function remove(id: string, name: string) {
    setError('')
    const result = await window.garden.removeSkill(id)
    if (result.ok) setNews(`Skill „${name}” usunięty.`)
    else setError(result.error)
  }

  const owners = (id: string) => AGENT_IDS.filter((agent) => state.owned[agent].includes(id)).map((agent) => AGENT_NAMES[agent])
  const repo = repos.find((other) => other.name === chosen)
  const wanted = filter.trim().toLowerCase()
  const shown = offers?.filter((offer) => `${offer.name} ${offer.about}`.toLowerCase().includes(wanted))

  return (
    <main className="space galaxy">
      <div className="galaxy-sky">
        <canvas ref={canvas} className="scene" aria-hidden="true" />
        <header className="topbar">
          <div className="topbar-side">
            <h1>Galaktyka skilli</h1>
            <form
              className="galaxy-search"
              onSubmit={(event: FormEvent) => {
                event.preventDefault()
                void search(query)
              }}
            >
              <input
                className="pb"
                aria-label="Szukaj na GitHubie"
                placeholder="Szukaj albo wklej link z GitHuba"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <button className="pb violet" type="submit" disabled={searching}>
                {searching ? 'Szukam...' : 'Szukaj'}
              </button>
            </form>
          </div>
          <div className="topbar-actions topbar-right">
            <button className="pb light icon-button" aria-label="Planeta" title="Wybierz ogród" onClick={onPlanet}>
              <Icon name="planet" />
            </button>
            <button className="pb light icon-button" aria-label="Wróć do ogrodu" title="Wróć do ogrodu" onClick={onBack} disabled={!state.active}>
              <Icon name="back" />
            </button>
          </div>
        </header>
        {repos.map((item, index) => {
          const spot = spots[index]
          return (
            <button
              key={item.name}
              className="repo"
              aria-pressed={item.name === chosen}
              title={`${item.name}: ${item.about}`}
              style={{ left: spot.x, top: spot.y - spot.r, paddingTop: spot.r * 2 + 10 }}
              onClick={() => void open(item.name)}
            >
              <span className="pb">
                {label(item.name)}
                <small>★ {starText(item.stars)}</small>
              </span>
            </button>
          )
        })}
      </div>

      <aside className="galaxy-panel" aria-label="Skille">
        {chosen ? (
          <>
            <button className="pb light back" onClick={close}>
              ← Moje skille
            </button>
            <h2>{chosen}</h2>
            <p className="hint">
              ★ {starText(repo?.stars ?? 0)} · licencja: {repo?.license ?? 'nie podano'}
            </p>
            {offers && offers.length > 6 && (
              <input className="pb filter" aria-label="Filtruj skille" placeholder="Filtruj listę" value={filter} onChange={(event) => setFilter(event.target.value)} />
            )}
          </>
        ) : (
          <>
            <h2>Moje skille</h2>
            <p className="hint">Kliknij planetę, żeby dodać nowe.</p>
          </>
        )}
        <div role="status">
          {error && <p className="pb notice bad">{error}</p>}
          {!error && news && <p className="pb notice">{news}</p>}
        </div>
        <ul className="offers">
          {chosen && !offers && <li className="hint">Lecę po listę skilli...</li>}
          {shown?.map((offer) => {
            const installed = offer.installed && state.library.some((skill) => skill.id === offer.installed) ? offer.installed : null
            const working = busy.includes(offerKey(offer))
            return (
              <li key={offerKey(offer)} className="pb offer">
                <div>
                  <h3>{offer.name}</h3>
                  <p title={offer.about}>{offer.about}</p>
                  <small>
                    {installed ? `Ma: ${owners(installed).join(', ') || 'nikt, leży w szopie'}` : `Pliki: ${offer.files}`}
                    {offer.scripts > 0 && ` · skrypty: ${offer.scripts} (uruchomienie wymaga Twojej zgody)`}
                  </small>
                </div>
                {installed ? (
                  <button className="pb deny" aria-label={`Usuń ${offer.name}`} title="Usuń" onClick={() => void remove(installed, offer.name)}>
                    <Icon name="trash" size={18} />
                  </button>
                ) : (
                  <button className="pb allow" aria-label={`Dodaj ${offer.name}`} title="Dodaj" disabled={working} onClick={() => void add(offer)}>
                    {working ? '...' : <Icon name="plus" size={18} />}
                  </button>
                )}
              </li>
            )
          })}
          {!chosen &&
            state.library.map((skill) => (
              <li key={skill.id} className="pb offer">
                <div>
                  <h3>{skill.name}</h3>
                  <p title={skill.about}>{skill.about}</p>
                  <small>
                    Ma: {owners(skill.id).join(', ') || 'nikt, leży w szopie'} · {skill.source}
                  </small>
                </div>
                <button className="pb deny" aria-label={`Usuń ${skill.name}`} title="Usuń" onClick={() => void remove(skill.id, skill.name)}>
                  <Icon name="trash" size={18} />
                </button>
              </li>
            ))}
        </ul>
      </aside>
    </main>
  )
}
