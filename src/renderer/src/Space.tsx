import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react'
import { AGENT_IDS, AGENT_NAMES, WORLDS, type AppState, type GardenInfo, type Offer, type Repo, type Brief, type World } from '../../shared/types'
import { Icon } from './Icon'
import { BlockbenchCheck } from './Blockbench'
import { StudioCheck } from './Studio'
import { GalaxyScene, neighborsOf, neighborSpot, PlanetScene, planetSpots, repoSpots } from './world/space'
import { t } from '../../shared/i18n'


/** Podłącza scenę do płótna i pilnuje rozmiaru okna. */
export function useScene<T extends { resize(width: number, height: number): void; destroy(): void }>(create: (canvas: HTMLCanvasElement) => T): {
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
      // Zamykany albo zwinięty ekran ma rozmiar zero, a tego nie da się narysować.
      if (!width || !height) return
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

export function gardenStatus(garden: GardenInfo): string {
  if (garden.asks) return t`Czeka na zgodę`
  if (garden.working) return t`Pracuje: ${garden.working}`
  return t`Spokój`
}

const NO_BRIEF: Brief = { kind: '', what: '', who: '', first: '' }
/** Pytania przy nowym projekcie i przykłady odpowiedzi. */
const QUESTIONS: Record<World, { kinds: string[] } & Record<'what' | 'who' | 'first', [string, string]>> = {
  zwykly: {
    kinds: [t`Strona`, t`Sklep`, t`Aplikacja`, t`Gra`],
    what: [t`Co budujesz?`, t`Np. strona kawiarni z menu`],
    who: [t`Dla kogo?`, t`Np. ludzie z okolicy`],
    first: [t`Co musi działać najpierw?`, t`Np. menu i godziny otwarcia`]
  },
  roblox: {
    kinds: [t`Obby`, 'Tycoon', t`Symulator`, 'Horror', t`Przygoda`],
    what: [t`Co budujesz?`, t`Np. tor przeszkód w wulkanie`],
    who: [t`Dla kogo?`, t`Np. dla początkujących graczy`],
    first: [t`Co gracz robi przez pierwszą minutę?`, t`Np. trzy łatwe skoki`]
  },
  blockbench: {
    kinds: [t`Postać`, t`Zwierzę`, t`Przedmiot`, t`Budynek`, t`Pojazd`],
    what: [t`Co modelujemy?`, t`Np. smok z klocków`],
    who: [t`Do czego?`, t`Np. do gry na Roblox albo Minecraft`],
    first: [t`Co ma być gotowe najpierw?`, t`Np. sam kształt, bez tekstur`]
  }
}
const TEXTS: Record<World, { planet: string; add: string; form: string; place: (root: string) => string }> = {
  zwykly: { planet: t`Planeta projektów`, add: t`+ Nowy ogród`, form: t`Nowy ogród`, place: (root) => t`Powstanie folder w ${root}` },
  roblox: { planet: t`Planeta Roblox`, add: t`+ Nowa gra`, form: t`Nowa gra`, place: (root) => t`Powstanie folder na notatki i kopie w ${root}. Sama gra jest w Roblox Studio.` },
  blockbench: { planet: t`Planeta Blockbench`, add: t`+ Nowy model`, form: t`Nowy model`, place: (root) => t`Powstanie folder na modele w ${root}. Buduje je Pablo w Blockbenchu.` }
}

/** Tyle drzew mieści się wygodnie na jednej planecie. */
const PAGE = 7

/** Planeta: każde drzewo to osobny ogród, czyli projekt. */
export function PlanetScreen({ state, extras, guest, onEnter, onPlan }: { state: AppState; extras: ReactNode; guest: ReactNode; onEnter: () => void; onPlan: () => void }) {
  const { canvas, scene, size } = useScene((element) => new PlanetScene(element))
  const [hovered, setHovered] = useState(-1)
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')
  const [brief, setBrief] = useState<Brief>(NO_BRIEF)
  const [error, setError] = useState('')
  const [world, setWorld] = useState<World>(() => state.gardens.find((garden) => garden.path === state.active)?.world ?? 'zwykly')
  const all = useMemo(() => state.gardens.filter((garden) => garden.world === world), [state.gardens, world])
  const pages = Math.ceil(Math.max(1, all.length) / PAGE)
  const [page, setPage] = useState(() => Math.max(0, Math.floor(all.findIndex((garden) => garden.path === state.active) / PAGE)))
  const first = Math.min(page, pages - 1) * PAGE
  const gardens = useMemo(() => all.slice(first, first + PAGE), [all, first])
  const spots = planetSpots(size.width, size.height, gardens.length + 1, world)

  useEffect(() => {
    scene.current?.update(
      gardens.map(({ path, theme, working, asks }) => ({ theme, working, asks, active: path === state.active })),
      hovered,
      world
    )
  }, [scene, gardens, state.active, hovered, world])

  function fly(target: World) {
    setWorld(target)
    setPage(0)
    setHovered(-1)
    setNaming(false)
    setBrief(NO_BRIEF)
    setError('')
  }

  async function enter(index: number) {
    if (index < gardens.length) {
      await window.garden.selectGarden(gardens[index].path)
      onEnter()
    } else setNaming(true)
  }

  const planned = !!brief.what.trim()
  const ask = QUESTIONS[world]

  async function create(event: FormEvent) {
    event.preventDefault()
    const result = await window.garden.createGarden(name, world, planned ? brief : null)
    if (result.ok) (planned ? onPlan : onEnter)()
    else setError(result.error)
  }

  return (
    <main className="space">
      <canvas ref={canvas} className="scene" aria-hidden="true" />
      {guest}
      <header className="topbar">
        <div className="topbar-side">
          <div className="topbar-line">
            {extras}
            <h1 title={state.root}>{t`Układ projektów`}</h1>
          </div>
          {world === 'blockbench' && <BlockbenchCheck fold />}
          {world === 'roblox' && <StudioCheck fold busy={all.some((garden) => garden.working > 0)} />}
          {pages > 1 && (
            <div className="pages">
              <button className="pb light" disabled={first === 0} onClick={() => setPage(first / PAGE - 1)}>
                {t`Poprzednie`}
              </button>
              <button className="pb light" disabled={first + PAGE >= all.length} onClick={() => setPage(first / PAGE + 1)}>
                {t`Następne`}
              </button>
            </div>
          )}
        </div>
      </header>
      {spots.map((spot, index) => {
        const garden = gardens[index] as GardenInfo | undefined
        const hover = { onPointerEnter: () => setHovered(index), onPointerLeave: () => setHovered(-1) }
        return (
          <div key={garden?.path ?? `new ${world}`} className="planet-spot" {...hover}>
            <div className="planet-tree" style={{ left: spot.x, top: spot.y }} onClick={() => void enter(index)} />
            <div className="planet-label" style={{ left: Math.min(Math.max(spot.labelX, 105), size.width - 105), top: Math.max(spot.labelY, 32) }}>
              <button
                className={`pb planet-name ${garden ? '' : 'dark'}`}
                data-asks={(garden && garden.asks > 0) || undefined}
                aria-current={garden ? garden.path === state.active : undefined}
                title={garden && `${garden.path}${state.gardens.indexOf(garden) < 9 ? t`, skrót: Ctrl+${state.gardens.indexOf(garden) + 1}` : ''}`}
                onFocus={() => setHovered(index)}
                onBlur={() => setHovered(-1)}
                onClick={() => void enter(index)}
              >
                <span>{garden ? garden.name : TEXTS[world].add}</span>
                {garden && (garden.asks > 0 || garden.working > 0) && <small>{gardenStatus(garden)}</small>}
              </button>
              {garden && (
                <button
                  className="planet-remove"
                  aria-label={t`Usuń z planety: ${garden.name}`}
                  title={t`Usuń z planety (pliki zostają na dysku)`}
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
      {neighborsOf(world).map((other, index) => {
        const next = neighborSpot(size.width, size.height, index)
        return <div key={index} className="neighbor-globe" title={TEXTS[other].planet} style={{ left: next.x, top: next.y, width: next.r * 2.4, height: next.r * 2.4 }} onClick={() => fly(other)} />
      })}
      <nav className="worlds" aria-label={t`Planety`}>
        {WORLDS.map((other) => {
          const waits = other !== world && state.gardens.some((garden) => garden.world === other && garden.asks > 0)
          return (
            <button key={other} className="pb" aria-current={other === world || undefined} title={waits ? t`Ktoś tu czeka na zgodę` : undefined} onClick={() => other !== world && fly(other)}>
              {TEXTS[other].planet}
              {waits && <i aria-label={t`czeka na zgodę`}>!</i>}
            </button>
          )
        })}
      </nav>
      {naming && (
        <form className="pb naming" onSubmit={(event) => void create(event)} onKeyDown={(event) => event.key === 'Escape' && (event.stopPropagation(), setNaming(false))}>
          <h2>{TEXTS[world].form}</h2>
          <input className="pb" autoFocus aria-label={t`Nazwa projektu`} placeholder={t`Nazwa projektu`} maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />
          <p className="hint">{t`Odpowiedz, a Gruszko BÓG ułoży plan do zatwierdzenia. Możesz też zostawić puste.`}</p>
          <div className="kinds" role="group" aria-label={t`Rodzaj`}>
            {ask.kinds.map((kind) => (
              <button key={kind} type="button" className="pb kind" aria-pressed={brief.kind === kind} onClick={() => setBrief({ ...brief, kind: brief.kind === kind ? '' : kind })}>
                {kind}
              </button>
            ))}
          </div>
          {(['what', 'who', 'first'] as const).map((key) => (
            <label key={key}>
              {ask[key][0]}
              <input className="pb" placeholder={ask[key][1]} maxLength={key === 'who' ? 300 : 600} value={brief[key]} onChange={(event) => setBrief({ ...brief, [key]: event.target.value })} />
            </label>
          ))}
          <p className="hint" role={error ? 'alert' : undefined}>{error || TEXTS[world].place(state.root)}</p>
          <div className="naming-actions">
            <button className="pb dark" type="submit" disabled={!name.trim()}>
              {planned ? t`Zasadź i ułóż plan` : t`Zasadź`}
            </button>
            <button className="pb light" type="button" onClick={() => void window.garden.addGarden(world).then((added) => (added.ok ? added.value && onEnter() : setError(added.error)))}>
              {t`Inny folder`}
            </button>
            <button className="pb light" type="button" onClick={() => setNaming(false)}>
              {t`Anuluj`}
            </button>
          </div>
        </form>
      )}
    </main>
  )
}

const starText = (count: number) => (count >= 1000 ? t`${Math.round(count / 1000)} tys.` : String(count))
const offerKey = (offer: Offer) => `${offer.repo}/${offer.path}`

/** Galaktyka: planety to repozytoria ze skillami. */
export function GalaxyScreen({ state, extras, guest }: { state: AppState; extras: ReactNode; guest: ReactNode }) {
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
    if (!result.value.length) setError(t`Nic nie znalazłem. Spróbuj innego słowa, najlepiej po angielsku.`)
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
    if (result.ok) setNews(t`Skill „${name}” usunięty.`)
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
        {guest}
        <header className="topbar">
          <div className="topbar-side">
            <div className="topbar-line">
              {extras}
              <h1>{t`Galaktyka skilli`}</h1>
            </div>
            <form
              className="galaxy-search"
              onSubmit={(event: FormEvent) => {
                event.preventDefault()
                void search(query)
              }}
            >
              <input
                className="pb"
                aria-label={t`Szukaj na GitHubie`}
                placeholder={t`Szukaj albo wklej link z GitHuba`}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              <button className="pb dark" type="submit" disabled={searching}>
                {searching ? t`Szukam…` : t`Szukaj`}
              </button>
            </form>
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
                <small>{t`Gwiazdki:`} {starText(item.stars)}</small>
              </span>
            </button>
          )
        })}
      </div>

      <aside className="galaxy-panel" aria-label={t`Skille`}>
        {chosen ? (
          <>
            <button className="pb light back" onClick={close}>
              {t`Moje skille`}
            </button>
            <h2>{chosen}</h2>
            <p className="hint bits">
              <span>{t`Gwiazdki:`} {starText(repo?.stars ?? 0)}</span>
              <span>{t`Licencja:`} {repo?.license ?? t`nie podano`}</span>
            </p>
            {offers && offers.length > 6 && (
              <input className="pb filter" aria-label={t`Filtruj skille`} placeholder={t`Filtruj listę`} value={filter} onChange={(event) => setFilter(event.target.value)} />
            )}
          </>
        ) : (
          <>
            <h2>{t`Moje skille`}</h2>
            <p className="hint">{t`Kliknij planetę, żeby dodać nowe.`}</p>
          </>
        )}
        <div role="status">
          {error && <p className="pb notice bad">{error}</p>}
          {!error && news && <p className="pb notice">{news}</p>}
        </div>
        <ul className="offers">
          {chosen && !offers && <li className="hint">{t`Lecę po listę skilli…`}</li>}
          {shown?.map((offer) => {
            const installed = offer.installed && state.library.some((skill) => skill.id === offer.installed) ? offer.installed : null
            const working = busy.includes(offerKey(offer))
            return (
              <li key={offerKey(offer)} className="pb offer">
                <div>
                  <h3>{offer.name}</h3>
                  <p title={offer.about}>{offer.about}</p>
                  <small className="bits">
                    <span>{installed ? t`Ma: ${owners(installed).join(', ') || t`nikt, leży w szopie`}` : t`Pliki: ${offer.files}`}</span>
                    {offer.scripts > 0 && <span>{t`Skrypty:`} {offer.scripts} {t`(uruchomienie wymaga Twojej zgody)`}</span>}
                  </small>
                </div>
                {installed ? (
                  <button className="pb deny" aria-label={t`Usuń ${offer.name}`} title={t`Usuń`} onClick={() => void remove(installed, offer.name)}>
                    <Icon name="trash" />
                  </button>
                ) : (
                  <button className="pb allow" aria-label={t`Dodaj ${offer.name}`} title={t`Dodaj`} disabled={working} onClick={() => void add(offer)}>
                    {working ? '…' : <Icon name="plus" />}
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
                  <small className="bits">
                    <span>{t`Ma:`} {owners(skill.id).join(', ') || t`nikt, leży w szopie`}</span>
                    <span>{skill.source}</span>
                  </small>
                </div>
                <button className="pb deny" aria-label={t`Usuń ${skill.name}`} title={t`Usuń`} onClick={() => void remove(skill.id, skill.name)}>
                  <Icon name="trash" />
                </button>
              </li>
            ))}
        </ul>
      </aside>
    </main>
  )
}
