import { useEffect, useRef } from 'react'
import { EFFORT_NAMES, modelName, type ActorId, type AgentState } from '../../shared/types'
import { bust, BUST } from './world/bust'
import { GRID } from './world/pixel'
import { guiLink } from './world/dress'
import { useSkin } from './world/skin'
import { t, tr } from '../../shared/i18n'


/** Proste ikony z jednej kreski, w kolorze tekstu. Siatka 24x24. */
const ICONS = {
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6L6 18',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  planet: 'M12 6a6 6 0 1 0 0 12a6 6 0 0 0 0-12M6.200 13.500C3.200 16.500 1.700 19 2.500 19.800c1.200 1.200 6.500-2 11.200-6.600S22.700 5.300 21.500 4.200c-.8-.8-3 .5-5.700 2.900',
  galaxy: 'M12 3l2.200 6.800L21 12l-6.800 2.200L12 21l-2.200-6.800L3 12l6.800-2.200z',
  sprout: 'M12 21v-9M12 12c0-4.500 3-7 8-7c0 5-3 7-8 7M12 16c0-3.500-2.500-5.500-7-5.500c0 4 2.500 5.500 7 5.500',
  chest: 'M4 9h16v10H4zM9 9V6h6v3M4 13.500h16',
  send: 'M12 19V5M6 11l6-6l6 6',
  stop: 'M8 8h8v8H8z',
  plus: 'M12 5v14M5 12h14',
  clip: 'M19 11l-7.500 7.500a4.500 4.500 0 0 1-6.400-6.400L13 4.200a3 3 0 0 1 4.300 4.300l-7.600 7.600a1.500 1.500 0 0 1-2.200-2.200l6.800-6.800',
  less: 'M5 12h14',
  detach: 'M14 4h6v6M20 4l-9 9M18 14v5H5V6h5',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  gauge: 'M4 18a8.500 8.500 0 1 1 16 0M12 15l4-5',
  brush: 'M9.500 14.500L19 4.500l1 1l-9 10.500M9.500 14.500a3 3 0 0 0-4.500 2.500c0 1.500-.5 2.500-1.500 3c3.500.8 7-.5 7.500-4z',
  person: 'M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8M4.500 20c.8-3.800 3.700-5.500 7.500-5.500s6.700 1.700 7.500 5.500',
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4',
  back: 'M4 11l8-7l8 7M6 9.500V20h12V9.500',
  arrow: 'M15 5l-7 7l7 7'
}

export function Icon({ name }: { name: keyof typeof ICONS }) {
  useSkin()
  const own = guiLink(`ikony/${name}`)
  if (own) return <img className="icon" src={own} alt="" draggable={false} />
  return (
    <svg className="icon" viewBox="0 0 24 24" fill={name === 'stop' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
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

/** Model i effort jednym zdaniem, do podpowiedzi. Wybiera je Jesion, użytkownik tylko je widzi. */
export const brainNote = (agent: AgentState): string => t`Model: ${modelName(agent.usedModel ?? agent.brain.model)}, effort: ${tr(EFFORT_NAMES[agent.brain.effort])}`
