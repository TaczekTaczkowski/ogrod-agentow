import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { TREE_ID, type AgentId, type AgentState, type AppState, type SpeakerId } from '../../shared/types'
import { JESION, type AgentCard } from './data'
import { chatter, DISHES, guests, lines, PAUSE, type Feast } from './Feast'
import { brainNote } from './Icon'
import { seats } from './world/feast'
import { area, layout, World } from './world/world'
import { grid, SCALE } from './world/pixel'
import { skin, useSkin } from './world/skin'

const STATUS = { idle: 'Odpoczywa', queued: 'Czeka w kolejce', waiting: 'Czeka na zgodę' }
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)]

export interface Command {
  key: number
  text: string
}

interface Props {
  state: AppState
  agents: Array<AgentCard & { id: AgentId }>
  /** Postać, z którą trwa rozmowa. */
  selected: SpeakerId | null
  theme: number
  command: Command | null
  /** Gruszka, do której leci światełko od Jesiona. */
  gift: { key: number; agent: AgentId } | null
  feast: Feast | null
  onSelect: (id: SpeakerId) => void
}

interface Speech {
  who: SpeakerId | 'gosc'
  text: string
  command?: boolean
}

/** Samo imię. Kropka pojawia się, gdy coś się dzieje, a reszta jest w podpowiedzi. */
function Tag({ name, agent, working }: { name: string; agent: AgentState; working: string }) {
  const status = agent.paused ? 'Ma przerwę' : agent.status === 'working' ? working : STATUS[agent.status]
  return (
    <span className="pb tag" title={`${name}: ${status}. ${brainNote(agent)}`}>
      <span className="tag-name">
        {agent.status !== 'idle' && <i className="dot" data-status={agent.status} role="img" aria-label={status} />}
        {name}
        {agent.backlog > 0 && ` +${agent.backlog}`}
      </span>
    </span>
  )
}

/** Tło z paczki grafik, w pełnej ostrości pod pikselową sceną. */
function Background() {
  const ref = useRef<HTMLCanvasElement>(null)
  const epoch = useSkin()
  const image = skin()?.background
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !image) return
    canvas.width = image.width
    canvas.height = image.height
    canvas.getContext('2d')!.drawImage(image, 0, 0)
  }, [epoch, image])
  return image ? <canvas ref={ref} className="background" aria-hidden="true" /> : null
}

/** Żywa scena: płótno z postaciami, a nad nim klikalne pola i dymki. */
export function Garden({ state, agents, selected, theme, command, gift, feast, onSelect }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const overlayRef = useRef<HTMLCanvasElement>(null)
  const worldRef = useRef<World | null>(null)
  const dragRef = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const [size, setSize] = useState({ width: 1000, height: 860 })
  const [speech, setSpeech] = useState<Speech | null>(null)
  const [boom, setBoom] = useState<{ key: number; who: SpeakerId; text: string } | null>(null)
  const shout = (who: SpeakerId, text: string) => setBoom({ key: Date.now(), who, text })

  useLayoutEffect(() => {
    const canvas = canvasRef.current!
    const world = new World(canvas, overlayRef.current!)
    worldRef.current = world
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      // Zamykany albo zwinięty ekran ma rozmiar zero, a tego nie da się narysować.
      if (!width || !height) return
      setSize({ width, height })
      world.resize(width, height)
    })
    observer.observe(canvas.parentElement!)
    const move = (event: globalThis.PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      world.point(event.clientX - rect.left, event.clientY - rect.top)
    }
    window.addEventListener('pointermove', move)
    return () => {
      window.removeEventListener('pointermove', move)
      observer.disconnect()
      world.destroy()
    }
  }, [])

  useEffect(() => {
    worldRef.current?.update(state.agents, state.planted, theme, state.active)
  }, [state.agents, state.planted, state.active, theme])

  useEffect(() => {
    if (gift) worldRef.current?.gift(gift.agent)
  }, [gift?.key])

  const atTable = feast ? guests(agents.map((agent) => agent.id), state.agents) : []
  const table = useRef(atTable)
  table.current = atTable
  const dish = useRef(0)
  useEffect(() => {
    worldRef.current?.party(!!feast)
    if (!feast) setSpeech(null)
  }, [!feast])
  // Każdy przy stole mówi po kolei. Kliknięcie następnego przycisku przerywa kolejkę.
  useEffect(() => {
    if (!feast) return
    if (feast.act !== 'start') worldRef.current?.celebrate(feast.act)
    const timers = lines(feast.act, [TREE_ID, ...table.current]).map(({ who, text }, i) =>
      setTimeout(() => {
        worldRef.current?.speak(who, 2.6)
        setSpeech({ who, text })
      }, PAUSE[feast.act] + i * 3200)
    )
    return () => timers.forEach(clearTimeout)
  }, [feast?.key])

  // Okrzyk, gdy ktoś skończy pracę, coś mu nie wyjdzie albo wyrośnie nowa gruszka. Zmiana ogrodu nie krzyczy.
  const before = useRef(state)
  useEffect(() => {
    const old = before.current
    before.current = state
    if (old === state || old.active !== state.active) return
    if (state.planted && !old.planted) return shout('pestka', 'PUF!')
    for (const id of Object.keys(state.agents) as SpeakerId[]) {
      const { status, outcome } = state.agents[id]
      if (status !== 'idle' || old.agents[id].status === 'idle') continue
      if (outcome === 'done') shout(id, 'GOTOWE!')
      else if (outcome === 'error') shout(id, 'UPS!')
    }
  }, [state])

  // Dymek dotyczy ogrodu, w którym powstał.
  useEffect(() => setSpeech(null), [state.active])

  useEffect(() => {
    if (!command) return
    const seconds = Math.min(12, 5 + command.text.length / 25)
    worldRef.current?.jesion('talk', Math.min(seconds, 4))
    setSpeech({ who: TREE_ID, text: command.text, command: true })
    const timer = setTimeout(() => setSpeech(null), seconds * 1000)
    return () => clearTimeout(timer)
  }, [command])

  useEffect(() => {
    if (!speech || speech.command) return
    const timer = setTimeout(() => setSpeech(null), 3500)
    return () => clearTimeout(timer)
  }, [speech])

  useSkin() // paczka zmienia wymiary gruszek
  const spots = layout(size.width, size.height)
  const chairs = seats(size.width / SCALE, size.height / SCALE, state.planted)
  for (const id of atTable) spots[id] = chairs[id]

  function dragMove(event: PointerEvent, id: AgentId) {
    const start = dragRef.current
    if (!start) return
    const [dx, dy] = [event.clientX - start.x, event.clientY - start.y]
    if (!start.moved && Math.hypot(dx, dy) < 8) return
    start.moved = true
    worldRef.current?.drag(id, dx, dy)
  }

  function dragEnd(id: AgentId) {
    if (!dragRef.current?.moved) return
    const fall = worldRef.current?.drop(id)
    if (fall) setTimeout(() => shout(id, 'BĘC!'), fall * 1000)
  }

  function click(agent: Props['agents'][number]) {
    const dragged = dragRef.current?.moved
    dragRef.current = null
    if (!dragged) onSelect(agent.id)
    if (dragged) setSpeech({ who: agent.id, text: 'Hej! Postaw mnie na ziemi!' })
    else {
      worldRef.current?.poke(agent.id)
      setSpeech({ who: agent.id, text: atTable.includes(agent.id) ? chatter(agent.id) : pick(agent.quips) })
    }
  }

  const bubbleAt = (who: Speech['who']) => {
    const spot = who === 'gosc' ? chairs.gosc : spots[who]
    const x = who === TREE_ID ? spot.x : spot.x + 24
    const y = who === TREE_ID ? spot.y - 47 : spot.y + (who !== 'gosc' && atTable.includes(who) ? -2 : 5) - (who === 'gosc' ? 0 : area(who).crest)
    return { left: Math.min(Math.max(x * SCALE, 130), size.width - 130), bottom: size.height - y * SCALE }
  }

  // Z boku postaci, przy ziemi: nad głową bywa dymek, a po prawej stoi taczka
  const boomAt = (who: SpeakerId) => ({ left: Math.max(72, spots[who].x * SCALE - (who === TREE_ID ? 200 : 20)), top: (spots[who].y + (who === TREE_ID ? 0 : 24)) * SCALE })

  return (
    <>
      <Background />
      <canvas ref={canvasRef} className="scene" aria-hidden="true" />
      <div className="agents">
        <button
          className="ash"
          data-status={state.agents.jesion.status}
          aria-pressed={selected === TREE_ID}
          style={{ left: grid(spots.jesion.x * SCALE), top: grid((spots.jesion.y - 60) * SCALE) }}
          onClick={() => {
            onSelect(TREE_ID)
            worldRef.current?.jesion('laugh', 1.6)
            setSpeech({ who: TREE_ID, text: feast ? chatter(TREE_ID) : pick(JESION.quips) })
          }}
        >
          <Tag name="Jesion" agent={state.agents.jesion} working={JESION.working} />
        </button>
        {feast && (
          <button
            className="feast-table"
            aria-label="Stół z potrawami"
            title="Co jest na stole?"
            style={{ left: grid(size.width / 2), top: grid(size.height - 44 * SCALE) }}
            onClick={() => {
              setSpeech({ who: 'gosc', text: `Potrawa ${dish.current + 1} z 12: ${DISHES[dish.current]}` })
              dish.current = (dish.current + 1) % DISHES.length
            }}
          />
        )}
        {feast && (
          <span className="pb feast-seat" style={{ left: grid((chairs.gosc.x + 24.4) * SCALE), top: grid(chairs.gosc.y * SCALE + 26) }}>
            Twoje miejsce
          </span>
        )}
        {agents.map((agent) => {
          const { status } = state.agents[agent.id]
          const spot = spots[agent.id]
          const place = area(agent.id)
          const seated = atTable.includes(agent.id)
          return (
            <button
              key={agent.id}
              className="agent"
              data-agent={agent.id}
              data-status={status}
              data-table={seated || undefined}
              style={
                seated
                  ? { left: grid(spot.x * SCALE + 22), top: grid(spot.y * SCALE + 30) }
                  : ({ left: grid((spot.x + place.left) * SCALE), top: grid((spot.y + place.top) * SCALE + 30), width: grid(place.width * SCALE), height: grid(174.4 + place.crest * SCALE), '--feet': `${grid((24.4 - place.left) * SCALE)}px` } as CSSProperties)
              }
              aria-pressed={agent.id === selected}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId)
                dragRef.current = { x: event.clientX, y: event.clientY, moved: false }
              }}
              onPointerMove={(event) => dragMove(event, agent.id)}
              onPointerUp={() => dragEnd(agent.id)}
              onPointerCancel={() => {
                dragEnd(agent.id)
                dragRef.current = null
              }}
              onClick={() => click(agent)}
            >
              <Tag name={agent.name} agent={state.agents[agent.id]} working={agent.working} />
            </button>
          )
        })}
      </div>
      <canvas ref={overlayRef} className="overlay" aria-hidden="true" />
      <div className="agents bubbles">
        {boom && (
          <b key={boom.key} className="boom" aria-hidden="true" style={boomAt(boom.who)} onAnimationEnd={() => setBoom(null)}>
            {boom.text}
          </b>
        )}
        {speech && (
          <div className={`speech ${speech.command ? 'speech-command' : ''}`} style={bubbleAt(speech.who)} role="status">
            <span className="pb">{speech.text}</span>
          </div>
        )}
      </div>
    </>
  )
}
