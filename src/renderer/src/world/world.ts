import { AGENT_IDS, type AgentId, type AgentState, type SpeakerId } from '../../../shared/types'
import { drawAsh, type AshMood } from './ash'
import { Backdrop } from './backdrop'
import { drawCart } from './cart'
import { gleam, prop, sleek } from './prop'
import { emote, RESTS, WORK, type Emit, type Particle } from './jobs'
import { drawPear, type Pose } from './pear'
import { density, onSkin, skin } from './skin'
import { SILLY, SILLY_KINDS, type Silly, type Trick } from './silly'
import { drawSquirrel, squirrelAt } from './squirrel'
import { box, disc, FINE, fit, layer, pen, PX, RES, SCALE, snap, softShadow, tint, turned, type Ctx } from './pixel'

const FPS = 24
const SPRITE_W = 68
/** Jednostka postaci to 0,8 jednostki sceny, a piksel jest wszędzie ten sam. */
export const PEAR_SCALE = FINE / RES
/** Warstwa jednej gruszki: zapas z każdej strony na narzędzia, dymki i zwisające nogi. */
const REACH = { left: 60, top: 60, width: 200, height: 130 }
/** Najmniejsza wysokość sceny w pikselach ekranu. */
export const MIN_HEIGHT = 760
const CELEBRATE = 3.2
const REST = 40

type Status = Pick<AgentState, 'status' | 'outcome'>
type IdleAction = 'none' | 'look' | 'hop' | 'stroll' | 'hum' | 'chat' | 'doze' | Silly
/** Ile gruszka i taczka rozsuwają się, żeby zrobić miejsce na pracę. Prawa strona ma go mniej za taczką. */
const ROOM: Record<AgentId, [number, number]> = { klapsa: [14, 18], faworytka: [12, 20], pestka: [15, 17], lukasowka: [22, 10], konferencja: [24, 8] }
/** Praca na zmianę: chwila wożenia taczki, potem jedna czynność. */
const HAUL = 5
const CRAFT = 12

interface Actor {
  id: AgentId
  status: AgentState['status']
  mode: 'idle' | 'queued' | 'working' | 'waiting' | 'celebrate' | 'rest' | 'sad' | 'sprout'
  since: number
  action: IdleAction
  actionSince: number
  nextAction: number
  poked: number
  /** Przesunięcie, gdy użytkownik niesie gruszkę albo ta spada. */
  held: boolean
  dx: number
  dy: number
  vy: number
}

export interface Spot {
  x: number
  y: number
}

/** Miejsca postaci, w jednostkach sceny. Gruszka: lewy górny róg, Jesion: środek pnia i ziemia. */
export function layout(width: number, height: number): Record<SpeakerId, Spot> {
  const w = width / SCALE
  const h = Math.max(height, MIN_HEIGHT) / SCALE
  const at = (fraction: number) => snap(Math.min(Math.max(w * fraction - SPRITE_W / 2, 0), w - SPRITE_W - 2))
  const spread = Math.min(1, 270 / w) // na szerokim ekranie postacie trzymają się środka
  const side = (fraction: number) => at(0.5 + (fraction - 0.5) * spread)
  return {
    klapsa: { x: side(0.235), y: h - 118 },
    lukasowka: { x: side(0.775), y: h - 118 },
    faworytka: { x: side(0.145), y: h - 73 },
    konferencja: { x: side(0.85), y: h - 73 },
    pestka: { x: side(0.5), y: h - 71 },
    jesion: { x: snap(w / 2), y: h - 78 }
  }
}

export class World {
  private readonly canvas: HTMLCanvasElement
  private readonly ctx: Ctx
  private readonly overlay: HTMLCanvasElement
  private readonly top: Ctx
  private readonly still: boolean
  private actors = new Map<AgentId, Actor>()
  private latest: Record<SpeakerId, Status> | null = null
  private planted = false
  private garden: string | null = null
  private theme = 0
  private backdrop: Backdrop | null = null
  private stage = layer(REACH.width, REACH.height, FINE)
  private size = { width: 0, height: 0 }
  /** Ile pikseli płótna ma piksel gry. */
  private dense = 1
  private particles: Particle[] = []
  private flights: Array<{ id: AgentId; since: number }> = []
  private pointer = { x: -999, y: -999 }
  private mood: AshMood = 'idle'
  private moodUntil = 0
  private nextMood = 6
  private frame = 0
  private last = 0
  private stopped = false
  private readonly unlisten = onSkin(() => {
    this.resize(this.size.width, this.size.height)
  })

  constructor(canvas: HTMLCanvasElement, overlay: HTMLCanvasElement) {
    this.overlay = overlay
    this.top = pen(overlay)
    this.canvas = canvas
    this.ctx = pen(canvas)
    this.still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    this.start()
  }

  private start(): void {
    AGENT_IDS.forEach((id, i) =>
      this.actors.set(id, {
        id, status: 'idle', mode: 'idle', since: 0, action: 'none', actionSince: 0,
        nextAction: 2 + i * 1.7, poked: -9, held: false, dx: 0, dy: 0, vy: 0
      })
    )
    this.syncActors(true)
    if (this.still) this.draw(1.2, 0)
    else this.frame = requestAnimationFrame(this.loop)
  }

  destroy(): void {
    this.stopped = true
    this.unlisten()
    cancelAnimationFrame(this.frame)
  }

  resize(width: number, height: number): void {
    this.size = { width, height }
    if (!width || !height) return
    const dense = density()
    if (dense !== this.dense) this.stage = layer(REACH.width, REACH.height, FINE, dense)
    this.dense = dense
    fit(this.ctx, width, height, dense)
    fit(this.top, width, height, dense)
    this.top.setTransform(dense, 0, 0, dense, 0, 0)
    this.backdrop = null
    this.redraw()
  }

  update(agents: Record<SpeakerId, Status>, planted: boolean, theme: number, garden: string | null): void {
    if (theme !== this.theme) this.backdrop = null
    const switched = garden !== this.garden
    const sprouting = planted && !this.planted && this.latest !== null
    this.theme = theme
    this.garden = garden
    this.planted = planted
    this.latest = agents
    this.syncActors(switched)
    const seed = this.actors.get('pestka')
    if (sprouting && seed) this.enter(seed, 'sprout')
    this.redraw()
  }

  point(x: number, y: number): void {
    this.pointer = { x: x / SCALE, y: y / SCALE }
  }

  poke(id: AgentId): void {
    const actor = this.actors.get(id)
    if (!actor || this.still) return
    actor.poked = this.now()
    const spot = this.spot(id)
    for (let i = 0; i < 5; i++) {
      this.emit({ x: spot.x + 14 + i * 4, y: spot.y + 8, vx: (i - 2) * 6, vy: -18 - i, gravity: 12, life: 1, color: '#ff6b8b', size: 2 })
    }
  }

  drag(id: AgentId, dx: number, dy: number): void {
    const actor = this.actors.get(id)
    if (!actor) return
    actor.held = true
    actor.dx = dx / SCALE
    actor.dy = dy / SCALE
    this.redraw()
  }

  drop(id: AgentId): void {
    const actor = this.actors.get(id)
    if (!actor) return
    actor.held = false
    actor.vy = 0
    if (this.still) actor.dx = actor.dy = 0
    this.redraw()
  }

  /** Światełko leci od Jesiona do gruszki. */
  gift(id: AgentId): void {
    if (!this.still) this.flights.push({ id, since: this.now() })
  }

  /** Jesion reaguje: mówi, śmieje się i tak dalej. */
  jesion(mood: AshMood, seconds: number): void {
    this.mood = mood
    this.moodUntil = this.now() + seconds
    this.redraw()
  }

  private now(): number {
    return this.still ? 1.2 : performance.now() / 1000
  }

  private spot(id: SpeakerId): Spot {
    const units = RES * this.dense
    return layout((this.canvas.width / units) * SCALE, (this.canvas.height / units) * SCALE)[id]
  }

  private redraw(): void {
    if (this.still && this.actors.size) this.draw(1.2, 0)
  }

  private emit: Emit = (p) => {
    if (this.still || this.particles.length > 260) return
    this.particles.push({ vx: 0, vy: 0, gravity: 40, life: 0.8, color: '#ffffff', size: 1, ...p })
  }

  private enter(actor: Actor, mode: Actor['mode']): void {
    actor.mode = mode
    actor.since = this.now()
    actor.action = 'none'
  }

  /** Zmiana stanu agentki zmienia zachowanie postaci. Po zmianie ogrodu bez świętowania cudzych zadań. */
  private syncActors(quiet: boolean): void {
    if (!this.latest) return
    for (const actor of this.actors.values()) {
      const { status, outcome } = this.latest[actor.id]
      if (status === actor.status && !quiet) continue
      const finished = actor.status !== 'idle' && status === 'idle' && !quiet
      actor.status = status
      if (status !== 'idle') this.enter(actor, status)
      else if (finished && outcome === 'done') this.enter(actor, this.still ? 'rest' : 'celebrate')
      else if (finished && outcome === 'error') this.enter(actor, 'sad')
      else if (finished) this.enter(actor, 'rest')
      else this.enter(actor, 'idle')
    }
  }

  private loop = (time: number): void => {
    if (this.stopped) return
    this.frame = requestAnimationFrame(this.loop)
    const delta = (time - this.last) / 1000
    if (delta < 1 / FPS - 0.004) return
    this.last = time
    this.think(this.now(), Math.min(delta, 0.1))
    this.draw(this.now(), Math.min(delta, 0.1))
  }

  /** Wymyśla, co postacie robią z nudów. */
  private think(t: number, delta: number): void {
    for (const actor of this.actors.values()) {
      const age = t - actor.since
      if (actor.mode === 'celebrate' && age > CELEBRATE) this.enter(actor, 'rest')
      else if (actor.mode === 'rest' && age > REST) this.enter(actor, 'idle')
      else if (actor.mode === 'sad' && age > 14) this.enter(actor, 'idle')
      else if (actor.mode === 'sprout' && age > 2.6) this.enter(actor, 'celebrate')

      if (actor.mode === 'idle' && t > actor.nextAction) {
        const actions: IdleAction[] = ['look', 'hop', 'stroll', 'stroll', 'hum', 'chat', this.theme === 2 ? 'doze' : 'look']
        // Bez pracy głównie się wygłupia. Swoim fachem zajmuje się tylko wtedy, gdy agentka naprawdę pracuje.
        const silly = SILLY_KINDS.filter((kind) => ![...this.actors.values()].some((other) => other.action === kind))
        actor.action = Math.random() < 0.65 ? silly[Math.floor(Math.random() * silly.length)] : actions[Math.floor(Math.random() * actions.length)]
        actor.actionSince = t
        actor.nextAction = t + (actor.action in SILLY ? SILLY[actor.action as Silly].length + 2 : 7) + Math.random() * 6
        if (actor.action === 'chat') {
          // Do rozmowy potrzeba dwojga.
          const friend = [...this.actors.values()].find((o) => o !== actor && o.mode === 'idle' && (o.id !== 'pestka' || this.planted))
          if (friend) Object.assign(friend, { action: 'chat', actionSince: t + 1.2, nextAction: t + 9 + Math.random() * 5 })
        }
      }
      if (!actor.held && (actor.dx || actor.dy)) {
        if (actor.dy < 0) {
          actor.vy += 260 * delta
          actor.dy += actor.vy * delta
          if (actor.dy >= 0) {
            const spot = this.spot(actor.id)
            for (let i = 0; i < 10; i++) this.emit({ x: spot.x + actor.dx + 8 + i * 3, y: spot.y + 37, vx: (i - 5) * 6, vy: -12, color: '#e9dcc0', size: 2, life: 0.5 })
            actor.dy = 0
          }
        } else {
          actor.dy = Math.max(0, actor.dy - 22 * delta)
          const step = 26 * delta
          actor.dx = Math.abs(actor.dx) <= step ? 0 : actor.dx - Math.sign(actor.dx) * step
        }
      }
    }
    if (t > this.moodUntil) {
      this.mood = 'idle'
      if (t > this.nextMood) {
        const moods: AshMood[] = ['laugh', 'dance', 'yawn', 'dance', 'talk']
        this.jesion(moods[Math.floor(Math.random() * moods.length)], 3)
        this.nextMood = t + 9 + Math.random() * 8
      }
    }
    for (const p of this.particles) {
      p.life -= delta
      p.vy += p.gravity * delta
      p.x += p.vx * delta
      p.y += p.vy * delta
    }
    this.particles = this.particles.filter((p) => p.life > 0)
  }

  private draw(t: number, _delta: number): void {
    const { ctx, canvas } = this
    if (!canvas.width || !canvas.height) return
    this.backdrop ??= new Backdrop(canvas.width / RES / this.dense, canvas.height / RES / this.dense, this.theme)
    // Własne tło leży pod płótnem, więc zostawiamy przezroczyste miejsce.
    if (skin()?.background) ctx.clearRect(0, 0, canvas.width, canvas.height)
    else this.backdrop.drawBehind(ctx, t)

    const tree = this.spot('jesion')
    const status = this.latest?.jesion.status
    const seen = this.pointer.x > -900
    const reach = (value: number, range: number) => (seen ? Math.max(-1, Math.min(1, value / range)) : 0)
    drawAsh(ctx, tree.x, tree.y, t, this.theme, {
      mood: status === 'working' && this.mood !== 'talk' ? 'think' : this.mood,
      blink: t % 4.3 < 0.15,
      lookX: reach(this.pointer.x - tree.x, 60),
      lookY: reach(this.pointer.y - (tree.y - 36), 60),
      still: this.still
    })

    const { top, overlay } = this
    top.clearRect(0, 0, overlay.width, overlay.height)
    const order = (['klapsa', 'lukasowka', 'faworytka', 'konferencja', 'pestka'] as const)
      .map((id) => this.actors.get(id)!)
      .filter((actor) => actor && (actor.id !== 'pestka' || this.planted))
    // Podniesiona gruszka jest przed wszystkim, także przed panelami, więc nic nie ucina jej nóg.
    const lifted = (actor: Actor) => Number(actor.held || actor.dx !== 0 || actor.dy !== 0)
    order.sort((a, b) => lifted(a) - lifted(b))
    overlay.classList.toggle('lifted', order.some((actor) => lifted(actor)))
    const { side, facing, frame, hop } = squirrelAt(t)
    const [sx, sy] = [tree.x + side * 47, tree.y + 13]
    this.stamp({ x: sx - SPRITE_W / 2, y: sy - 38 }, 0, 0, (ctx) => {
      this.shadow(ctx, sx, sy, 8)
      drawSquirrel(ctx, sx, sy - hop, facing, frame)
    })
    for (const actor of order) this.drawActor(actor, t)
    this.drawFlights(t)
    for (const p of this.particles) {
      top.fillStyle = tint(p.color)
      if (this.dense > 1) {
        const r = Math.max(1, p.size) * 0.4 * RES * Math.min(1, 0.35 + p.life)
        top.beginPath()
        top.arc(p.x * RES, p.y * RES, r, 0, 7)
        top.fill()
        continue
      }
      top.fillRect(Math.round(p.x * RES), Math.round(p.y * RES), Math.max(2, Math.round(p.size * 2)), Math.max(2, Math.round(p.size * 2)))
    }
    this.backdrop.drawInFront(ctx, t)
  }

  private drawFlights(t: number): void {
    const tree = this.spot('jesion')
    this.top.save()
    this.top.scale(RES, RES)
    this.flights = this.flights.filter(({ id, since }) => {
      const at = (t - since) / 1.3
      const goal = this.spot(id)
      if (at >= 1) {
        this.poke(id)
        for (let i = 0; i < 16; i++) this.emit({ x: goal.x + 21, y: goal.y + 14, vx: Math.cos(i * 0.4) * 26, vy: Math.sin(i * 0.4) * 26, gravity: 10, color: '#ffe27a', life: 0.7 })
        return false
      }
      const [x, y] = [tree.x + (goal.x + 21 - tree.x) * at, tree.y - 40 + (goal.y + 10 - tree.y + 40) * at - Math.sin(at * Math.PI) * 26]
      if (this.dense > 1) gleam(this.top, '255, 190, 90', x, y, 9)
      disc(this.top, '#c9761d', x, y, 3 + PX)
      disc(this.top, '#ffcb47', x, y, 3)
      disc(this.top, '#fffaea', x - 0.8, y - 0.8, 1.2)
      this.emit({ x: x + (Math.random() - 0.5) * 4, y, vy: 6, gravity: 8, color: '#ffd257', life: 0.6 })
      return true
    })
    this.top.restore()
  }

  private shadow(ctx: Ctx, x: number, y: number, r: number): void {
    if (this.dense > 1) return softShadow(ctx, x, y - 0.5, r * 1.35, 4)
    ctx.globalAlpha = 0.5
    disc(ctx, this.theme === 2 ? '#1f4a33' : '#2f6b38', x, y - 1, r, 3)
    ctx.globalAlpha = 1
  }

  /** Rysuje coś na warstwie gruszki i przenosi na płótno piksel w piksel. */
  private stamp(home: Spot, dx: number, dy: number, paint: (ctx: Ctx) => void): void {
    const { stage, top } = this
    const [left, up] = [home.x - REACH.left, home.y - REACH.top]
    stage.clearRect(0, 0, REACH.width, REACH.height)
    stage.save()
    stage.translate(-snap(left), -snap(up))
    paint(stage)
    stage.restore()
    const [ax, ay] = [home.x + SPRITE_W / 2, home.y + 38]
    top.drawImage(
      stage.canvas,
      Math.round((ax + dx) * RES) - Math.round((ax - left) * FINE),
      Math.round((ay + dy) * RES) - Math.round((ay - up) * FINE),
      REACH.width * FINE,
      REACH.height * FINE
    )
  }

  private drawActor(actor: Actor, t: number): void {
    const home = this.spot(actor.id)
    const [ax, ay] = [home.x + SPRITE_W / 2, home.y + 38]
    const emit: Emit = (p) => this.emit({ ...p, x: ax + (p.x - ax) * PEAR_SCALE, y: ay + (p.y - ay) * PEAR_SCALE })
    const { cart, pear, inCart } = this.poseActor(actor, t, this.stage, emit)
    if (!inCart) this.stamp(home, 0, 0, cart)
    // Cień zostaje na ziemi, a gruszka może wisieć w powietrzu
    this.stamp(home, actor.dx, Math.max(0, actor.dy), (ctx) => inCart || this.shadow(ctx, home.x + 21, home.y + 38, actor.dy < -4 ? 8 : 12))
    this.stamp(home, actor.dx, actor.dy, pear)
    if (inCart) this.stamp(home, 0, 0, cart)
  }

  private poseActor(actor: Actor, t: number, ctx: Ctx, emit: Emit): { cart: (ctx: Ctx) => void; pear: (ctx: Ctx) => void; inCart?: boolean } {
    const { id } = actor
    const home = this.spot(id)
    const age = t - actor.since
    const foot = home.y + 38
    let x = home.x
    let y = home.y
    let cart = home.x + 38
    let cartBob = 0
    const pose: Pose = {}
    let over: (() => void) | null = null
    let trick: Trick = {}
    const hand = () => ({ x: x + 37, y: y + 27 + snap(pose.bob ?? 0) })
    const walk = (speed: number) => {
      const step = Math.sin(t * speed)
      pose.left = step > 0.2 ? 2 : 0
      pose.right = step < -0.2 ? 2 : 0
      pose.bob = Math.abs(step) > 0.7 ? -1 : 0
    }
    // Mruganie i oddech ma każda, zawsze.
    if ((t + home.x * 0.37) % 3.7 < 0.14) pose.eyes = 'closed'
    if (Math.sin(t * 2 + home.x) > 0.6) pose.bob = 1
    const [px, py] = [this.pointer.x - (home.x + 22), this.pointer.y - (home.y + 20)]
    if (this.pointer.x > -900) pose.gaze = [Math.max(-1, Math.min(1, px / 60)), Math.max(-1, Math.min(1, py / 60))]
    if (Math.hypot(px, py) < 70) pose.look = Math.abs(px) < 8 ? 0 : Math.sign(px)

    // Odsuwa się od taczki i robi swoje: maluje, muruje, tropi, pisze albo podlewa.
    const craft = (since: number, length: number, round: number) => {
      const open = Math.max(0, Math.min(1, since * 1.6, (length - since) * 1.6))
      const [left, right] = ROOM[id]
      x -= snap(left * open)
      cart += snap(right * open)
      if (open < 1) return walk(12)
      pose.look = 1
      pose.bob = Math.sin(t * 8) > 0 ? 1 : 0
      over = () => WORK[id][round % WORK[id].length]({ ctx, x: hand().x + 15, foot, hand: hand(), t, progress: Math.max(0, Math.min(1, (since - 0.7) / (length - 3))), emit })
    }

    switch (actor.mode) {
      case 'working': {
        const cycle = age % (HAUL + CRAFT)
        if (cycle < HAUL) {
          // Wożenie taczki
          const shift = snap(Math.sin((cycle / HAUL) * Math.PI * 2) * 12)
          x += shift
          cart += shift
          walk(13)
          cartBob = Math.sin(t * 13) > 0 ? -1 : 0
          if (Math.random() < 0.3) emit({ x: cart + 22, y: foot - 1, vx: -8, vy: -6, color: '#e9dcc0', life: 0.5 })
        } else {
          craft(cycle - HAUL, CRAFT, Math.floor(age / (HAUL + CRAFT)))
        }
        break
      }
      case 'waiting': {
        const jump = Math.abs(Math.sin(t * 5)) * 5
        y -= snap(jump)
        pose.eyes = 'wide'
        pose.mouth = 'open'
        over = () => emote(ctx, '!', x + 14, home.y + (Math.sin(t * 6) > 0 ? 0 : -1))
        break
      }
      case 'queued':
        pose.bob = 4
        pose.look = Math.sin(t) > 0 ? 1 : -1
        over = () => emote(ctx, '…', x + 14, home.y + 3)
        break
      case 'celebrate': {
        y -= snap(Math.abs(Math.sin(age * 6)) * 9)
        pose.eyes = 'happy'
        pose.mouth = 'open'
        pose.flip = Math.floor(age * 2) % 2 === 1
        const colors = ['#ffd257', '#e8476a', '#57aee0', '#76bd4a', '#ff8f70']
        if (Math.random() < 0.7) {
          emit({ x: home.x + 10 + Math.random() * 40, y: home.y - 4, vx: (Math.random() - 0.5) * 34, vy: -24, gravity: 34, life: 1.4, color: colors[Math.floor(Math.random() * 5)], size: 2 })
        }
        over = () => emote(ctx, '★', x + 14, home.y - 4)
        break
      }
      case 'rest':
        pose.bob = 4
        pose.eyes = id === 'klapsa' || id === 'pestka' ? 'closed' : id === 'faworytka' ? 'happy' : pose.eyes
        if (id === 'klapsa' && Math.sin(t * 1.4) > 0) pose.bob = 5
        over = () => RESTS[id]({ ctx, x: x + 30, foot, hand: hand(), t, emit })
        break
      case 'sad':
        pose.bob = 4
        pose.mouth = 'sad'
        over = () => {
          // Własna chmurka deszczowa
          if (sleek(ctx)) for (const [dx, dy, r] of [[14, 0, 7], [20, -3, 9], [27, -2, 9], [32, 1, 6]]) gleam(ctx, '58, 62, 68', x + dx, home.y - 3 + dy + Math.sin(t + dx) * 0.6, r, r * 0.7, 'source-over')
          else {
            disc(ctx, '#a89a88', x + 18, home.y - 2, 7, 4)
            disc(ctx, '#d9cdbb', x + 26, home.y - 3, 8, 5)
          }
          for (let i = 0; i < 6; i++) box(ctx, '#8fd0ff', x + 13 + i * 3, home.y + 3 + ((t * 26 + i * 7) % 14), 1, 2)
        }
        break
      case 'sprout': {
        // Wyrasta z ziemi
        const grown = Math.min(1, age / 2)
        if (grown < 1) emit({ x: home.x + 8 + Math.random() * 24, y: foot - 2, vx: (Math.random() - 0.5) * 40, vy: -26, gravity: 90, color: '#8a5a3f', size: 2 })
        return {
          cart: () => {},
          pear: () => {
            ctx.save()
            ctx.beginPath()
            ctx.rect(home.x - 10, home.y - 14, 90, 52)
            ctx.clip()
            drawPear(ctx, id, home.x + snap(Math.sin(t * 26) * (1 - grown)), home.y + snap((1 - grown) * 38), { eyes: grown < 1 ? 'closed' : 'wide' })
            ctx.restore()
            if (!prop(ctx, 'ziemia', home.x + 21, foot - 1, { px: 12, py: 5, kx: 1.25, ky: 0.8 })) disc(ctx, '#6b432b', home.x + 21, foot - 1, 14, 3)
          }
        }
      }
      case 'idle': {
        const since = t - actor.actionSince
        const silly = actor.action in SILLY ? SILLY[actor.action as Silly] : null
        if (silly) {
          // Gdy ktoś ją głaszcze albo podnosi, przerywa wygłup.
          if (since < silly.length && !actor.held && !actor.dx && !actor.dy && t - actor.poked > 0.9) {
            trick = silly.play({ ctx, mid: x + 22, foot, at: since, rest: silly.length - since, t, pose, emit })
            x += snap(trick.dx ?? 0)
            y -= snap(trick.up ?? 0)
            over = trick.front ?? null
          }
        } else if (actor.action === 'look' && since < 2.4) pose.look = since < 1.2 ? -1 : 1
        else if (actor.action === 'hop' && since < 1.6) {
          y -= snap(Math.abs(Math.sin(since * 6)) * 5)
          pose.eyes = 'happy'
        } else if (actor.action === 'stroll' && since < 5) {
          x -= snap(Math.sin((since / 5) * Math.PI) * 13)
          pose.flip = since < 2.5
          walk(9)
        } else if (actor.action === 'hum' && since < 4) {
          pose.bob = Math.sin(t * 6) > 0 ? 1 : 0
          pose.eyes = 'happy'
          over = () => emote(ctx, '♪', x + 14, home.y + 3 + (pose.bob ?? 0))
        } else if (actor.action === 'chat' && since > 0 && since < 3.5) {
          pose.mouth = Math.sin(t * 12) > 0 ? 'open' : 'smile'
          over = () => emote(ctx, since < 1.8 ? '…' : id.length % 2 ? '♥' : '?', x + 14, home.y + 3)
        } else if (actor.action === 'doze' && since < 6) {
          pose.eyes = 'closed'
          over = () => RESTS.klapsa({ ctx, x: x + 30, foot, hand: hand(), t, emit })
        }
      }
    }

    const pokedFor = t - actor.poked
    if (pokedFor < 0.9 && !this.still) {
      y -= snap(Math.abs(Math.sin(pokedFor * 7)) * 8)
      pose.eyes = 'happy'
      pose.mouth = 'open'
    }
    if (actor.held) {
      pose.eyes = 'wide'
      pose.mouth = 'open'
      pose.bob = 0
      pose.left = Math.sin(t * 14) > 0 ? 0 : -2
      pose.right = Math.sin(t * 14) > 0 ? -2 : 0
      over = null
    } else if (actor.dy >= 0 && actor.dx) {
      walk(14)
      pose.flip = actor.dx > 0
      over = null
    }
    return {
      cart: () => {
        this.shadow(ctx, cart + 16, foot, 13)
        drawCart(ctx, id, cart, home.y, cart - home.x, cartBob)
      },
      pear: () => {
        turned(ctx, trick.turn ?? 0, x + 22, y + (trick.belly ? 21 : 38), (c) => drawPear(c, id, x, y, pose))
        over?.()
      },
      inCart: trick.inCart
    }
  }
}
