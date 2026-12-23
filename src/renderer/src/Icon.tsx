import { useEffect, useRef } from 'react'
import { EFFORT_NAMES, EFFORTS, modelName, type ActorId, type AgentState } from '../../shared/types'
import { bust, BUST } from './world/bust'
import { GRID } from './world/pixel'
import { guiLink } from './world/dress'
import { useSkin } from './world/skin'

const COLORS: Record<string, string> = {
  k: '#3a2117', d: '#7d4c2e', n: '#a56c40', l: '#cc9558',
  o: '#c9761d', h: '#f0a52c', y: '#ffcb47', w: '#fffaea',
  s: '#2f6b38', g: '#4a9640', v: '#a9d65c',
  a: '#1f6a78', b: '#57aee0', c: '#cdeffa', r: '#c94c3a', e: '#ff8f70', x: 'currentColor'
}

/** Ikony z pikseli: litera to jeden piksel siatki. Każda ma obrys, cień, bazę i światło. */
const ICONS = {
  planet: ['.....kkkkk.....', '...kkccbbbkk...', '..kccvgbbbbbk..', '.kcvvggbbbggak.', '.kvvgggbbgggsk.', 'kbvgggbbbbggsak', 'kbbggbbbbbbgbak', 'kbbbgbbbbbbbbak', 'kbbbbbbvggbbaak', 'kbbbbbvgggsbaak', '.kbbbbgggssbak.', '.kabbbbgssbaak.', '..kabbbbsbaak..', '...kkaaaaakk...', '.....kkkkk.....'],
  galaxy: ['.......k.......', '......kyk......', '......kyk......', '.....kywhk.....', '.....kywhk.....', '..kkkywwyhkkk..', '.kyyywwwyyyhhk.', 'kywwwwwwwyyyhhk', '.kkyyywwyyhhkk.', '...kkyyyyhkk...', '...kyyyhyhhk...', '..kyyyhkhyhhk..', '..kyhhk.khhhk..', '.kyhkk...kkhhk.', '.kkk.......kkk.'],
  sprout: ['.kkkk....kkkk..', 'kvvvgk..kvvvgk.', 'kvggggkkvggggsk', 'kgggggskgggggsk', '.kggggskggggsk.', '..kksgskgsskk..', '....kksgskk....', '......ksk......', '......ksk......', '..kkkkkskkkkk..', '.kllnnnnnnnndk.', 'klnnnnnnnnnnddk', '.kkkkkkkkkkkkk.'],
  chest: ['..kkkkkkkkkkkk..', '.klllllllllllnk.', 'klnnnnnnnnnnnndk', 'klnnnnnnnnnnnndk', 'kddddddddddddddk', 'kkkkkkkyykkkkkkk', 'klllllkywklllllk', 'klnnnnkhokndnndk', 'klnnnnnkknnnnndk', 'klnnnnnnnnnnnndk', 'kddddddddddddddk', '.kkkkkkkkkkkkkk.'],
  send: ['xx.........', 'xxxx.......', 'xxxxxx.....', 'xxxxxxxx...', 'xxxxxxxxxx.', 'xxxxxxxxxxx', 'xxxxxxxxxx.', 'xxxxxxxx...', 'xxxxxx.....', 'xxxx.......', 'xx.........'],
  stop: ['xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx', 'xxxxxxxx'],
  plus: ['...xx...', '...xx...', '...xx...', 'xxxxxxxx', 'xxxxxxxx', '...xx...', '...xx...', '...xx...'],
  detach: ['....kkkkkkkk', '....kwwwwwwk', '....kwkkkkwk', '....kwwwkkwk', 'kkkkkwwkwkwk', 'kwwwkwkwwkwk', 'kwwwkkwwwwwk', 'kwwwkkkkkkkk', 'kwwwwwwwk...', 'kwwwwwwwk...', 'klllllllk...', 'kkkkkkkkk...'],
  less: ['xxxxxxxx', 'xxxxxxxx'],
  trash: ['....kkkk....', '.kkkkeekkkk.', 'keeeeeeeerrk', 'kkkkkkkkkkkk', '.keerrrrrrk.', '.kekrkrkrrk.', '.kekrkrkrrk.', '.kekrkrkrrk.', '.kekrkrkrrk.', '.keerrrrrrk.', '..kkkkkkkk..'],
  brush: ['.........kkk.', '........kwllk', '.......kwllnk', '......kwllnk.', '.....kwllnk..', '....kkllnk...', '...kbakkk....', '..kbbaak.....', '.kcbbak......', 'kcbbak.......', 'kbakk........', 'kkk..........'],
  person: ['....kkkkk....', '...kwwyyyk...', '..kwyyyyyhk..', '..kwyyyyyhk..', '..kyyyyyyhk..', '...kyyyhhk...', '..kkkkkkkkk..', '.kcbbbbbbbak.', 'kcbbbbbbbbbak', 'kcbbbbbbbbbak', 'kbbbbbbbbbaak', 'kkkkkkkkkkkkk'],
  bell: ['......kk......', '.....kyyk.....', '....kwyyhk....', '...kwyyyyhk...', '..kwyyyyyyhk..', '..kwyyyyyyhk..', '..kwyyyyyyhk..', '..kwyyyyyyhk..', '.kwyyyyyyyyhk.', 'kwyyyyyyyyyyhk', 'khhhhhhhhhhook', 'kkkkkkkkkkkkkk', '.....kyok.....', '......kk......'],
  back: ['.....kkk.....', '....krrrk....', '...kerrrrk...', '..kerrrrrrk..', '.kerrrrrrrrk.', 'kkkkkkkkkkkkk', '.kwwwwwwwwlk.', '.kwwkkkwwwlk.', '.kwwkdkwwwlk.', '.kwwkdkwwwlk.', '.kkkkkkkkkkk.'],
  arrow: Array.from({ length: 32 }, (_, y) => {
    const wide = Math.max(1, Math.round((y < 16 ? y + 1 : 32 - y) * 1.25))
    const inside = wide > 5 ? 'k' + (y < 16 ? 'w' : 'y') + 'y'.repeat(wide - 5) + (y < 16 ? 'yh' : 'ho') + 'k' : 'k'.repeat(wide)
    return '.'.repeat(20 - wide) + inside
  })
}

export function Icon({ name }: { name: keyof typeof ICONS }) {
  useSkin()
  const rows = ICONS[name]
  const wide = Math.max(...rows.map((row) => row.length))
  const own = guiLink(`ikony/${name}`)
  if (own) return <img className="icon" src={own} width={wide * GRID} height={rows.length * GRID} alt="" draggable={false} />
  return (
    <svg className="icon" width={wide * GRID} height={rows.length * GRID} viewBox={`0 0 ${wide} ${rows.length}`} shapeRendering="crispEdges" aria-hidden="true">
      {rows.flatMap((row, y) => [...row].map((char, x) => COLORS[char] && <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={COLORS[char]} />))}
    </svg>
  )
}

/** Obrazek do powiadomień systemu: ten sam portret, równo powiększony. */
export function portraitOf(id: ActorId, theme: number): HTMLCanvasElement {
  const image = bust(id, theme, BUST.big)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = BUST.big * 4
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = image.width > BUST.big
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas
}

/** Portret postaci: do czatu, przycisków i powiadomień. */
export function Portrait({ id, theme, size }: { id: ActorId; theme: number; size: keyof typeof BUST }) {
  const skin = useSkin()
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const image = bust(id, theme, BUST[size])
    const canvas = ref.current!
    canvas.width = canvas.height = image.width
    canvas.style.imageRendering = image.width > BUST[size] ? 'auto' : ''
    canvas.getContext('2d')!.drawImage(image, 0, 0)
  }, [id, theme, size, skin])
  return <canvas ref={ref} className="portrait" style={{ width: BUST[size] * GRID, height: BUST[size] * GRID }} aria-hidden="true" />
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
          <i key={i} data-on={i < level} style={{ height: (3 + i) * GRID }} />
        ))}
      </span>
    </span>
  )
}
