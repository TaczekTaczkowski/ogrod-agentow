import { useEffect, useRef } from 'react'
import { EFFORT_NAMES, EFFORTS, modelName, type AgentState, type SpeakerId } from '../../shared/types'
import { miniAsh } from './world/ash'
import { pearPortrait } from './world/pear'

const COLORS: Record<string, string> = { b: '#4aa3e0', g: '#5cc46a', w: '#ffffff', y: '#ffd257', p: '#c9a6ff', n: '#8a5a36', d: '#5b3a22', k: 'currentColor' }

/** Ikony z pikseli, każda litera to kolor. */
const ICONS = {
  planet: ['....bbbb....', '..bbggbbbb..', '.bggggbbbbb.', '.bgggbbbggb.', 'bbbggbbggggb', 'bbbbbbbbgggb', 'bbggbbbbbgbb', 'bgggggbbbbbb', '.bggggbbbbb.', '.bbggbbbggb.', '..bbbbbbgb..', '....bbbb....'],
  galaxy: ['.....y......', '..w..y....p.', '.....y......', '....yyy.....', 'yyyyywyyyyy.', '....yyy.....', '.....y..p...', '.p...y......', '.....y...w..', '...w........'],
  sprout: ['.gg.....gg..', 'gggg...gggg.', 'ggggg.ggggg.', '.gggggggg...', '...ggggg....', '.....gg.....', '.....gg.....', '...nnnnnn...', '..nnnnnnnn..'],
  chest: ['.dddddddddd.', 'dnnnnnnnnnnd', 'dnnnnnnnnnnd', 'dddddyyddddd', 'dnnnnyynnnnd', 'dnnnnnnnnnnd', 'dnnnnnnnnnnd', '.dddddddddd.'],
  send: ['kk........', 'kkkk......', 'kkkkkk....', 'kkkkkkkk..', 'kkkkkkkkkk', 'kkkkkkkk..', 'kkkkkk....', 'kkkk......', 'kk........'],
  stop: ['kkkkkkk', 'kkkkkkk', 'kkkkkkk', 'kkkkkkk', 'kkkkkkk', 'kkkkkkk', 'kkkkkkk'],
  plus: ['...kk...', '...kk...', '...kk...', 'kkkkkkkk', 'kkkkkkkk', '...kk...', '...kk...', '...kk...'],
  less: ['kkkkkkkk', 'kkkkkkkk'],
  trash: ['...kkkk...', 'kkkkkkkkkk', '..........', '.kkkkkkkk.', '.kk.kk.kk.', '.kk.kk.kk.', '.kk.kk.kk.', '.kk.kk.kk.', '.kkkkkkkk.'],
  person: ['...kkkk...', '..kkkkkk..', '..kkkkkk..', '..kkkkkk..', '...kkkk...', '..........', '.kkkkkkkk.', 'kkkkkkkkkk', 'kkkkkkkkkk', 'kkkkkkkkkk'],
  back: ['....kk....', '...kkkk...', '..kkkkkk..', '.kkkkkkkk.', 'kkkkkkkkkk', '..kkkkkk..', '..kk..kk..', '..kk..kk..', '..kk..kk..']
}

export function Icon({ name, size = 24 }: { name: keyof typeof ICONS; size?: number }) {
  const rows = ICONS[name]
  const wide = Math.max(...rows.map((row) => row.length))
  return (
    <svg className="icon" width={size} height={size} viewBox={`0 0 ${wide} ${rows.length}`} shapeRendering="crispEdges" aria-hidden="true">
      {rows.flatMap((row, y) => [...row].map((char, x) => COLORS[char] && <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={COLORS[char]} />))}
    </svg>
  )
}

export function Portrait({ id, theme, size }: { id: SpeakerId; theme: number; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const image = id === 'jesion' ? miniAsh(theme) : pearPortrait(id)
    const canvas = ref.current!
    canvas.width = image.width
    canvas.height = image.height
    canvas.getContext('2d')!.drawImage(image, 0, 0)
  }, [id, theme])
  return <canvas ref={ref} className="portrait" style={{ height: size }} aria-hidden="true" />
}

/** Model i effort. Wybiera je Jesion, użytkownik tylko je widzi. */
export function BrainBadge({ agent, full = false }: { agent: AgentState; full?: boolean }) {
  const { model, effort } = agent.brain
  const name = modelName(agent.usedModel ?? model)
  const level = EFFORTS.indexOf(effort) + 1
  return (
    <span className="brain" title={`Model: ${name}, effort: ${EFFORT_NAMES[effort]}`}>
      {full ? `${name} · effort ${EFFORT_NAMES[effort]}` : modelName(model)}
      <span className="meter" role="img" aria-label={`effort ${EFFORT_NAMES[effort]}`}>
        {EFFORTS.map((_, i) => (
          <i key={i} data-on={i < level} style={{ height: 4 + i * 2 }} />
        ))}
      </span>
    </span>
  )
}
