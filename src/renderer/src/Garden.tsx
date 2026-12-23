import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { TREE_ID, type AgentId, type AgentState, type AppState, type SpeakerId } from '../../shared/types'
import { JESION, type AgentCard } from './data'
import { BrainBadge } from './Icon'
import { layout, World } from './world/world'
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
  selected: SpeakerId
  theme: number
  command: Command | null
  /** Gruszka, do której leci światełko od Jesiona. */
  gift: { key: number; agent: AgentId } | null
  onSelect: (id: SpeakerId) => void
}

interface Speech {
  who: SpeakerId
  text: string
  command?: boolean
}

/** Mała tabliczka: imię, kropka stanu oraz model i effort. Pełny opis jest w podpowiedzi. */
function Tag({ name, agent, working }: { name: string; agent: AgentState; working: string }) {
  const status = agent.status === 'working' ? working : STATUS[agent.status]
  return (
    <span className="pb tag" title={`${name}: ${status}`}>
      <span className="tag-name">
        <i className="dot" data-status={agent.status} role="img" aria-label={status} />
        {name}
        {agent.backlog > 0 && ` +${agent.backlog}`}
      </span>
      <BrainBadge agent={agent} />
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
export function Garden({ state, agents, selected, theme, command, gift, onSelect }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const overlayRef = useRef<HTMLCanvasElement>(null)
  const worldRef = useRef<World | null>(null)
  const dragRef = useRef<{ x: number; y: number; moved: boolean } | null>(null)
  const [size, setSize] = useState({ width: 1000, height: 860 })
  const [speech, setSpeech] = useState<Speech | null>(null)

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

  const spots = layout(size.width, size.height)

  function dragMove(event: PointerEvent, id: AgentId) {
    const start = dragRef.current
    if (!start) return
    const [dx, dy] = [event.clientX - start.x, event.clientY - start.y]
    if (!start.moved && Math.hypot(dx, dy) < 8) return
    start.moved = true
    worldRef.current?.drag(id, dx, dy)
  }

  function dragEnd(id: AgentId) {
    if (dragRef.current?.moved) worldRef.current?.drop(id)
  }

  function click(agent: Props['agents'][number]) {
    const dragged = dragRef.current?.moved
    dragRef.current = null
    onSelect(agent.id)
    if (dragged) setSpeech({ who: agent.id, text: 'Hej! Postaw mnie na ziemi!' })
    else {
      worldRef.current?.poke(agent.id)
      setSpeech({ who: agent.id, text: pick(agent.quips) })
    }
  }

  const bubbleAt = (who: Speech['who']) => {
    const spot = spots[who]
    const x = who === TREE_ID ? spot.x : spot.x + 24
    const y = who === TREE_ID ? spot.y - 47 : spot.y + 5
    return { left: Math.min(Math.max(x * SCALE, 130), size.width - 130), bottom: size.height - y * SCALE }
  }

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
            setSpeech({ who: TREE_ID, text: pick(JESION.quips) })
          }}
        >
          <Tag name="Jesion" agent={state.agents.jesion} working={JESION.working} />
        </button>
        {agents.map((agent) => {
          const { status } = state.agents[agent.id]
          const spot = spots[agent.id]
          return (
            <button
              key={agent.id}
              className="agent"
              data-agent={agent.id}
              data-status={status}
              style={{ left: grid(spot.x * SCALE + 22), top: grid(spot.y * SCALE + 30) }}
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
        {speech && (
          <div className={`speech ${speech.command ? 'speech-command' : ''}`} style={bubbleAt(speech.who)} role="status">
            <span className="pb">{speech.text}</span>
          </div>
        )}
      </div>
    </>
  )
}
