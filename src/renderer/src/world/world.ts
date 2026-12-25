import { AGENT_IDS, type AgentId, type AgentState, type SpeakerId } from '../../../shared/types'
import { drawAsh, type AshMood } from './ash'
import { Backdrop, WINTER } from './backdrop'
import { cartArt, drawCart } from './cart'
import { drawBox, drawChair, drawDusk, drawGift, drawHat, drawLights, drawSnow, drawTable, drawWafer, edgeOf, seats } from './feast'
import { gleam, prop, sleek } from './prop'
import { bite, crumbs, DRINK, drawBite, drawWatering, glowOf, MEAL, waterColors } from './treat'
import { emote, RESTS, WORK, type Emit, type Particle } from './jobs'
import { crestOf, drawPear, warmPear, type Pose } from './pear'
import { density, fluid, onSkin, skin } from './skin'
import { SILLY, SILLY_KINDS, type Silly, type Trick } from './silly'
import { drawSquirrel, squirrelAt } from './squirrel'
import { box, disc, due, FINE, fit, glide, layer, moved, pen, PX, RES, SCALE, snap, softShadow, tint, turned, type Ctx } from './pixel'

const SPRITE_W = 68
/** Jednostka postaci to 0,8 jednostki sceny, a piksel jest wszędzie ten sam. */
export const PEAR_SCALE = FINE / RES
/** Warstwa jednej gruszki: zapas z każdej strony na narzędzia, dymki i zwisające nogi. */
const REACH = { left: 60, top: 60, width: 200, height: 130 }
/** Najmniejsza wysokość sceny w pikselach ekranu. */
export const MIN_HEIGHT = 760
/** Sześć pełnych podskoków, więc kończy na ziemi. */
const CELEBRATE = Math.PI
const REST = 40
/** Jak szybko przyspiesza upuszczona gruszka. */
const GRAVITY = 260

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
  /** Droga do wigilijnego stołu: 0 w ogrodzie, 1 na krześle. */
  seat: number
  /** Od kiedy je nagrodę. Null: nie je. */
  meal: number | null
  /** Gdzie i jak stoi teraz. Goni pozę, więc między zajęciami nic nie przeskakuje. */
  now: { x: number; y: number; cart: number; bob: number; look: number }
}

/** Co się dzieje przy wigilijnym stole. */
export type Cheer = 'wafer' | 'thanks' | 'gifts'
/** Co ile sekund spadają kolejne prezenty i kiedy się otwierają. */
const DROP = 0.25
const OPEN = 2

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
  /** Ile razy gęściej od pikseli gry rysuje paczka. */
  private dense = 1
  /** Ile pikseli płótna ma piksel gry. Ruch jest co piksel płótna. */
  private zoom = 1
  /** Ile trwała ostatnia klatka. */
  private step = 0
  private particles: Particle[] = []
  private flights: Array<{ id: AgentId; since: number }> = []
  private pointer = { x: -999, y: -999 }
  private mood: AshMood = 'idle'
  private moodUntil = 0
  private nextMood = 6
  private feast = false
  private cheer: { kind: Cheer; since: number } | null = null
  /** Od kiedy Jesion jest podlewany. */
  private drink: number | null = null
  private speaker: { who: SpeakerId; until: number } | null = null
  private frame = 0
  private last = 0
  private stopped = false
  private idle = 0
  private readonly unlisten = onSkin(() => {
    this.prepare()
    this.resize(this.size.width, this.size.height)
  })

  constructor(canvas: HTMLCanvasElement, overlay: HTMLCanvasElement) {
    this.overlay = overlay
    this.top = pen(overlay)
    this.canvas = canvas
    this.ctx = pen(canvas)
    this.still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    this.start()
    this.prepare()
  }

  /** Rysuje gruszki i taczki zawczasu, w wolnych chwilach, żeby animacja się nie zacinała. */
  private prepare(): void {
    cancelIdleCallback(this.idle)
    const jobs = AGENT_IDS.flatMap((id) => [() => warmPear(id), () => void cartArt(id)])
    const next = () => {
      jobs.shift()?.()
      if (jobs.length && !this.stopped) this.idle = requestIdleCallback(next)
    }
    this.idle = requestIdleCallback(next)
  }

  private start(): void {
    AGENT_IDS.forEach((id, i) =>
      this.actors.set(id, {
        id, status: 'idle', mode: 'idle', since: 0, action: 'none', actionSince: 0,
        nextAction: 2 + i * 1.7, poked: -9, held: false, dx: 0, dy: 0, vy: 0, seat: 0, meal: null,
        now: { x: 0, y: 0, cart: 0, bob: 0, look: 0 }
      })
    )
    this.syncActors(true)
    if (this.still) this.draw(1.2)
    else this.frame = requestAnimationFrame(this.loop)
  }

  destroy(): void {
    this.stopped = true
    this.unlisten()
    cancelIdleCallback(this.idle)
    cancelAnimationFrame(this.frame)
  }

  resize(width: number, height: number): void {
    this.size = { width, height }
    if (!width || !height) return
    const dense = density()
    const zoom = fluid()
    if (dense !== this.dense || zoom !== this.zoom) this.stage = layer(REACH.width, REACH.height, FINE, dense, zoom)
    this.dense = dense
    this.zoom = zoom
    fit(this.ctx, width, height, dense, zoom)
    fit(this.top, width, height, dense, zoom)
    this.top.setTransform(zoom, 0, 0, zoom, 0, 0)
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
    if (sprouting && seed && !this.still) this.enter(seed, 'sprout')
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

  /** Puszcza gruszkę. Zwraca, za ile sekund uderzy o ziemię, albo 0, gdy nie spada. */
  drop(id: AgentId): number {
    const actor = this.actors.get(id)
    if (!actor) return 0
    actor.held = false
    actor.vy = 0
    const fall = actor.dy < -8 ? Math.sqrt((-2 * actor.dy) / GRAVITY) : 0
    if (this.still) actor.dx = actor.dy = 0
    this.redraw()
    return fall
  }

  /** Nagroda: gruszka je, a Jesion pije. Bez animacji pokazuje jeden obrazek, aż do full(). */
  feed(who: SpeakerId): void {
    if (who === 'jesion') {
      this.drink = this.now()
      this.jesion('laugh', DRINK)
    } else {
      const actor = this.actors.get(who)
      if (actor) actor.meal = this.now()
    }
    this.redraw()
  }

  /** Koniec nagrody. */
  full(who?: SpeakerId): void {
    if (!who || who === 'jesion') this.drink = null
    for (const actor of this.actors.values()) if (!who || actor.id === who) actor.meal = null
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

  /** Zaczyna albo kończy Wigilię. Do stołu siadają tylko te, które nie pracują. */
  party(on: boolean): void {
    if (on === this.feast) return
    this.feast = on
    this.cheer = null
    this.backdrop = null
    this.redraw()
  }

  celebrate(kind: Cheer): void {
    this.cheer = { kind, since: this.now() }
    this.redraw()
  }

  /** Ta postać teraz mówi, więc rusza buzią. */
  speak(who: SpeakerId, seconds: number): void {
    this.speaker = { who, until: this.now() + seconds }
    if (who === 'jesion') this.jesion('talk', seconds)
  }

  private now(): number {
    return this.still ? 1.2 : performance.now() / 1000
  }

  private spot(id: SpeakerId): Spot {
    const units = RES * this.zoom
    const [w, h] = [this.canvas.width / units, this.canvas.height / units]
    const home = layout(w * SCALE, h * SCALE)[id]
    const part = id === 'jesion' ? 0 : (this.actors.get(id)?.seat ?? 0)
    if (!part || id === 'jesion') return home
    const chair = seats(w, h, this.planted)[id]
    const p = part * part * (3 - 2 * part)
    return { x: home.x + (chair.x - home.x) * p, y: home.y + (chair.y - home.y) * p }
  }

  private seated(actor: Actor): boolean {
    return this.feast && actor.status === 'idle' && (actor.id !== 'pestka' || this.planted)
  }

  private redraw(): void {
    if (!this.still || !this.actors.size) return
    for (const actor of this.actors.values()) actor.seat = this.seated(actor) ? 1 : 0
    this.draw(1.2)
  }

  private emit: Emit = (p) => {
    if (this.still || this.particles.length > 260) return
    this.particles.push({ vx: 0, vy: 0, gravity: 40, life: 0.8, color: '#ffffff', size: 1, ...p })
  }

  private enter(actor: Actor, mode: Actor['mode']): void {
    if (mode !== 'idle' && mode !== 'rest') actor.meal = null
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
    if (!due(delta * 1000)) return
    this.last = time
    this.step = Math.min(delta, 0.1)
    this.think(this.now(), this.step)
    this.draw(this.now())
  }

  /** Wymyśla, co postacie robią z nudów. */
  private think(t: number, delta: number): void {
    for (const actor of this.actors.values()) {
      const age = t - actor.since
      const goal = this.seated(actor) ? 1 : 0
      if (actor.seat !== goal) actor.seat = goal ? Math.min(1, actor.seat + delta / 2.4) : Math.max(0, actor.seat - delta / 1.6)
      if (actor.mode === 'celebrate' && age > CELEBRATE) this.enter(actor, 'rest')
      else if (actor.mode === 'rest' && age > REST) this.enter(actor, 'idle')
      else if (actor.mode === 'sad' && age > 14) this.enter(actor, 'idle')
      else if (actor.mode === 'sprout' && age > 2.6) this.enter(actor, 'celebrate')

      if (actor.mode === 'idle' && !actor.seat && !goal && t > actor.nextAction) {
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
          actor.vy += GRAVITY * delta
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

  private draw(t: number): void {
    const { ctx, canvas } = this
    if (!canvas.width || !canvas.height) return
    this.backdrop ??= new Backdrop(canvas.width / RES / this.zoom, canvas.height / RES / this.zoom, this.feast ? WINTER : this.theme)
    // Własne tło leży pod płótnem, więc zostawiamy przezroczyste miejsce.
    if (skin()?.background) ctx.clearRect(0, 0, canvas.width, canvas.height)
    else this.backdrop.drawBehind(ctx, t)
    const [wide, tall] = [canvas.width / RES / this.zoom, canvas.height / RES / this.zoom]
    if (this.feast && skin()?.background) drawDusk(ctx, wide, tall)

    const tree = this.spot('jesion')
    const status = this.latest?.jesion.status
    const seen = this.pointer.x > -900
    const reach = (value: number, range: number) => (seen ? Math.max(-1, Math.min(1, value / range)) : 0)
    drawAsh(ctx, tree.x, tree.y, t, this.feast ? 2 : this.theme, {
      mood: status === 'working' && this.mood !== 'talk' ? 'think' : this.mood,
      blink: t % 4.3 < 0.15,
      lookX: reach(this.pointer.x - tree.x, 60),
      lookY: reach(this.pointer.y - (tree.y - 36), 60),
      still: this.still,
      snow: this.feast,
      glow: this.drink === null ? null : glowOf(this.still ? 2.6 : t - this.drink)
    })
    if (this.feast) drawLights(ctx, tree.x, tree.y, t)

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
    this.stamp({ x: sx - SPRITE_W / 2, y: sy - 38 }, 0, 0, (ctx) =>
      moved(ctx, sx, 0, () => {
        this.shadow(ctx, 0, sy, 8)
        drawSquirrel(ctx, 0, sy - hop, facing, frame)
      })
    )
    if (!this.feast) for (const actor of order) this.drawActor(actor, t)
    else {
      const guests = order.filter((actor) => actor.seat > 0.5 && !lifted(actor))
      for (const actor of guests) this.drawActor(actor, t, 'cart')
      for (const actor of order) if (actor.seat <= 0.5 && !lifted(actor)) this.drawActor(actor, t)
      const chair = seats(wide, tall, this.planted).gosc
      // Nogi chowają się za obrusem, także przy podskokach.
      this.top.save()
      this.top.beginPath()
      this.top.rect(0, 0, wide * RES, edgeOf(tall) * RES)
      this.top.clip()
      this.onTop((ctx) => drawChair(ctx, chair.x, chair.y))
      for (const actor of guests) if (actor.seat === 1) this.drawActor(actor, t, 'pear')
      this.top.restore()
      for (const actor of guests) if (actor.seat < 1) this.drawActor(actor, t, 'pear')
      this.onTop((ctx) => {
        drawTable(ctx, wide, tall, t)
        this.drawGifts(ctx, guests, tall, t)
      })
      for (const actor of order) if (lifted(actor)) this.drawActor(actor, t)
    }
    this.drawDrink(tree, t)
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
      top.fillRect(this.near(p.x * RES), this.near(p.y * RES), Math.max(2, Math.round(p.size * 2)), Math.max(2, Math.round(p.size * 2)))
    }
    this.backdrop.drawInFront(ctx, t)
    if (this.feast) this.onTop((ctx) => drawSnow(ctx, wide, tall, t))
  }

  /** Najbliższy piksel płótna, liczony w pikselach gry. */
  private near(value: number): number {
    return Math.round(value * this.zoom) / this.zoom
  }

  /** Rysuje na płótnie postaci w jednostkach sceny. */
  private onTop(paint: (ctx: Ctx) => void): void {
    this.top.save()
    this.top.scale(RES, RES)
    paint(this.top)
    this.top.restore()
  }

  /** Prezenty spadają przed stół, podskakują i pękają. */
  private drawGifts(ctx: Ctx, guests: Actor[], tall: number, t: number): void {
    if (this.cheer?.kind !== 'gifts' || this.still) return
    guests.forEach((actor, i) => {
      const age = t - this.cheer!.since - i * DROP
      const x = this.spot(actor.id).x + 24.4
      if (age < 0) return
      if (age >= OPEN) {
        if (age < OPEN + 0.15 && Math.random() < this.step * 24) for (let j = 0; j < 7; j++) this.emit({ x, y: tall - 28, vx: (Math.random() - 0.5) * 70, vy: -30 - Math.random() * 30, gravity: 60, life: 1.2, size: 2, color: ['#ffd257', '#e8476a', '#57aee0', '#76bd4a'][j % 4] })
        return
      }
      const fall = Math.min(1, age / 0.55)
      const bounce = fall < 1 ? (1 - fall * fall) * tall : Math.abs(Math.sin((age - 0.55) * 6)) * Math.max(0, 6 - (age - 0.55) * 6)
      const shake = age > OPEN - 0.6 ? Math.sin(t * 50) * 0.6 : 0
      drawBox(ctx, actor.id, x + shake, tall - 21 - bounce)
    })
  }

  private drawDrink(tree: Spot, t: number): void {
    if (this.drink === null) return
    const age = this.still ? 2.6 : t - this.drink
    if (age > DRINK) {
      this.drink = null
      return
    }
    this.onTop((ctx) => {
      const splash = drawWatering(ctx, tree.x, tree.y, age, t)
      if (splash && Math.random() < this.step * 30) this.emit({ x: splash.x + (Math.random() - 0.5) * 6, y: splash.y, vx: (Math.random() - 0.5) * 34, vy: -22 - Math.random() * 14, gravity: 110, life: 0.5, size: 2, color: waterColors()[Math.random() < 0.5 ? 0 : 1] })
    })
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
      if (Math.random() < this.step * 24) this.emit({ x: x + (Math.random() - 0.5) * 4, y, vy: 6, gravity: 8, color: '#ffd257', life: 0.6 })
      return true
    })
    this.top.restore()
  }

  private shadow(ctx: Ctx, x: number, y: number, r: number): void {
    if (this.dense > 1) return softShadow(ctx, x, y - 0.5, r * 1.35, 4)
    ctx.globalAlpha = 0.5
    disc(ctx, this.feast ? '#3a7fb8' : this.theme === 2 ? '#1f4a33' : '#2f6b38', x, y - 1, r, 3)
    ctx.globalAlpha = 1
  }

  /** Rysuje coś na warstwie gruszki i przenosi na płótno piksel w piksel. */
  private stamp(home: Spot, dx: number, dy: number, paint: (ctx: Ctx) => void): void {
    const { stage, top } = this
    const [left, up] = [home.x - REACH.left, home.y - REACH.top]
    stage.clearRect(0, 0, REACH.width, REACH.height)
    stage.save()
    stage.translate(-glide(stage, left), -glide(stage, up))
    paint(stage)
    stage.restore()
    const [ax, ay] = [home.x + SPRITE_W / 2, home.y + 38]
    top.drawImage(
      stage.canvas,
      this.near((ax + dx) * RES) - Math.round((ax - left) * FINE),
      this.near((ay + dy) * RES) - Math.round((ay - up) * FINE),
      REACH.width * FINE,
      REACH.height * FINE
    )
  }

  private drawActor(actor: Actor, t: number, only?: 'cart' | 'pear'): void {
    const home = this.spot(actor.id)
    // Taczka zostaje na swoim miejscu, gdy gruszka idzie do stołu.
    const base = actor.seat ? this.base(actor.id) : home
    const [ax, ay] = [home.x + SPRITE_W / 2, home.y + 38]
    // Zajęcia sypią iskrami co klatkę, a klatek bywa różna liczba
    const emit: Emit = (p) => Math.random() < this.step * 24 && this.emit({ ...p, x: ax + (p.x - ax) * PEAR_SCALE, y: ay + (p.y - ay) * PEAR_SCALE })
    const { cart, pear, inCart } = this.poseActor(actor, t, this.stage, emit, only === 'cart' ? 0 : this.step)
    if (!inCart && only !== 'pear') this.stamp(base, 0, 0, cart)
    if (only === 'cart') return
    // Cień zostaje na ziemi, a gruszka może wisieć w powietrzu
    this.stamp(home, actor.dx, Math.max(0, actor.dy), (ctx) => inCart || moved(ctx, home.x + 21 + actor.now.x, 0, () => this.shadow(ctx, 0, home.y + 38, actor.dy < -4 ? 8 : 12)))
    this.stamp(home, actor.dx, actor.dy, pear)
    if (inCart) this.stamp(home, 0, 0, cart)
  }

  private base(id: AgentId): Spot {
    const units = RES * this.zoom
    return layout((this.canvas.width / units) * SCALE, (this.canvas.height / units) * SCALE)[id]
  }

  /** Przy stole: śpiewa, mówi, dzieli się opłatkiem i cieszy z prezentu. Zwraca podskok i to, co jest przed gruszką. */
  private dine(actor: Actor, t: number, pose: Pose, emit: Emit): { up: number; front: (ctx: Ctx, x: number, y: number) => void } {
    const { id } = actor
    const i = AGENT_IDS.indexOf(id)
    const age = !this.cheer ? 99 : this.still ? 3 : t - this.cheer.since
    const kind = this.cheer?.kind
    const talks = this.speaker?.who === id && t < this.speaker.until
    const home = this.spot(id)
    pose.left = pose.right = 0
    pose.bob = 0.5 + Math.sin(t * 1.9 + i) * 0.5
    pose.eyes = (t + i * 1.3) % 6 < 1.6 ? 'happy' : pose.eyes
    pose.festive = true
    if (talks) pose.mouth = Math.sin(t * 13) > 0 ? 'open' : 'smile'
    let up = 0
    let extra: ((ctx: Ctx, x: number, y: number) => void) | null = null
    if (kind === 'thanks' && age < 3.2) {
      up = Math.abs(Math.sin(age * 6 + i)) * 7
      Object.assign(pose, { eyes: 'happy', mouth: 'open' })
      if (Math.random() < 0.25) emit({ x: home.x + 12 + Math.random() * 20, y: home.y + 2, vx: (Math.random() - 0.5) * 14, vy: -20, gravity: 6, life: 1.2, color: '#ff6b8b', size: 2 })
      extra = (ctx, x, y) => emote(ctx, '♥', x + 17, y - 6)
    } else if (kind === 'wafer' && age < 9) {
      pose.eyes = 'happy'
      extra = (ctx, x, y) => drawWafer(ctx, x + 31, y + 21 + Math.sin(t * 2 + i))
    } else if (kind === 'gifts') {
      const open = age - i * DROP - OPEN
      if (open < 0) Object.assign(pose, { eyes: 'wide', mouth: 'open' })
      else if (open < 12) {
        up = open < 1.5 ? Math.abs(Math.sin(open * 6)) * 6 : 0
        pose.eyes = 'happy'
        extra = (ctx, x, y) => drawGift(ctx, id, x + 22, y - 11 + Math.sin(t * 2.4 + i) * 1.5)
      }
    }
    return {
      up,
      front: (ctx, x, y) => {
        moved(ctx, x, y + (pose.bob ?? 0), () => drawHat(ctx, 0, 0))
        extra?.(ctx, x, y)
      }
    }
  }

  private poseActor(actor: Actor, t: number, ctx: Ctx, emit: Emit, step: number): { cart: (ctx: Ctx) => void; pear: (ctx: Ctx) => void; inCart?: boolean } {
    const { id } = actor
    const home = this.spot(id)
    const base = this.base(id)
    const age = t - actor.since
    const foot = home.y + 38
    let x = home.x
    let y = home.y
    let cart = base.x + 38
    let cartBob = 0
    const pose: Pose = {}
    const crown = home.y - crestOf(id)
    let over: (() => void) | null = null
    let trick: Trick = {}
    const hand = () => ({ x: x + 37, y: y + 27 + snap(pose.bob ?? 0) })
    const walk = (speed: number) => {
      const stride = Math.sin(t * speed)
      pose.left = Math.max(0, stride) * 2.4
      pose.right = Math.max(0, -stride) * 2.4
      pose.bob = -Math.abs(stride)
    }
    // Mruganie i oddech ma każda, zawsze.
    if ((t + base.x * 0.37) % 3.7 < 0.14) pose.eyes = 'closed'
    pose.bob = 0.5 + Math.sin(t * 2 + base.x) * 0.5
    const [px, py] = [this.pointer.x - (home.x + 22), this.pointer.y - (home.y + 20)]
    if (this.pointer.x > -900) pose.gaze = [Math.max(-1, Math.min(1, px / 60)), Math.max(-1, Math.min(1, py / 60))]
    if (Math.hypot(px, py) < 70) pose.look = Math.abs(px) < 8 ? 0 : Math.sign(px)

    // Odsuwa się od taczki i robi swoje: maluje, muruje, tropi, pisze albo podlewa.
    const craft = (since: number, length: number, round: number) => {
      const open = Math.max(0, Math.min(1, since * 1.6, (length - since) * 1.6))
      const part = open * open * (3 - 2 * open)
      const [left, right] = ROOM[id]
      x -= left * part
      cart += right * part
      if (open < 1) return walk(12)
      pose.look = 1
      pose.bob = 0.5 + Math.sin(t * 8) * 0.5
      over = () => WORK[id][round % WORK[id].length]({ ctx, x: hand().x + 15, foot, hand: hand(), t, progress: Math.max(0, Math.min(1, (since - 0.7) / (length - 3))), emit })
    }

    let hatted: ((ctx: Ctx, x: number, y: number) => void) | null = null
    if (actor.seat === 1) {
      const table = this.dine(actor, t, pose, emit)
      y -= table.up
      hatted = table.front
    } else if (actor.seat) walk(12)
    else if (actor.meal !== null) {
      const eaten = this.still ? 0.7 : t - actor.meal
      const { index, at, chews, joy } = bite(eaten)
      pose.look = 0
      if (eaten > MEAL) actor.meal = null
      else if (joy) {
        y -= Math.abs(Math.sin(eaten * 6)) * 6
        pose.eyes = 'happy'
        over = () => emote(ctx, '♥', x + 14, crown - 4)
      } else if (chews) {
        pose.eyes = 'happy'
        pose.mouth = Math.sin(t * 24) > 0 ? 'open' : 'smile'
        pose.bob = 0.6 + Math.sin(t * 24) * 0.8
        const colors = crumbs(index)
        emit({ x: x + 22 + (Math.random() - 0.5) * 8, y: y + 27, vx: (Math.random() - 0.5) * 30, vy: -12, gravity: 90, life: 0.6, size: 1.5, color: colors[Math.random() < 0.5 ? 0 : 1] })
      } else {
        pose.eyes = 'wide'
        pose.mouth = 'open'
        pose.gaze = [0, -1]
        over = () => drawBite(ctx, index, at, x + 22, y + (sleek(ctx) ? 29 : 27) + (pose.bob ?? 0), t)
      }
    } else switch (actor.mode) {
      case 'working': {
        const cycle = age % (HAUL + CRAFT)
        if (cycle < HAUL) {
          // Wożenie taczki
          const shift = Math.sin((cycle / HAUL) * Math.PI * 2) * 12
          x += shift
          cart += shift
          walk(13)
          cartBob = -0.5 - Math.sin(t * 13) * 0.5
          if (Math.random() < 0.3) emit({ x: cart + 22, y: foot - 1, vx: -8, vy: -6, color: '#e9dcc0', life: 0.5 })
        } else {
          craft(cycle - HAUL, CRAFT, Math.floor(age / (HAUL + CRAFT)))
        }
        break
      }
      case 'waiting': {
        const jump = Math.abs(Math.sin(t * 5)) * 5
        y -= jump
        pose.eyes = 'wide'
        pose.mouth = 'open'
        over = () => emote(ctx, '!', x + 14, crown + (Math.sin(t * 6) > 0 ? 0 : -1))
        break
      }
      case 'queued':
        pose.bob = 4
        pose.look = Math.sin(t) > 0 ? 1 : -1
        over = () => emote(ctx, '…', x + 14, crown + 3)
        break
      case 'celebrate': {
        y -= Math.abs(Math.sin(age * 6)) * 9
        pose.eyes = 'happy'
        pose.mouth = 'open'
        pose.flip = Math.floor(age * 2) % 2 === 1
        const colors = ['#ffd257', '#e8476a', '#57aee0', '#76bd4a', '#ff8f70']
        if (Math.random() < 0.7) {
          emit({ x: home.x + 10 + Math.random() * 40, y: home.y - 4, vx: (Math.random() - 0.5) * 34, vy: -24, gravity: 34, life: 1.4, color: colors[Math.floor(Math.random() * 5)], size: 2 })
        }
        over = () => emote(ctx, '★', x + 14, crown - 4)
        break
      }
      case 'rest':
        pose.bob = 4
        pose.eyes = id === 'klapsa' || id === 'pestka' ? 'closed' : id === 'faworytka' ? 'happy' : pose.eyes
        if (id === 'klapsa') pose.bob = 4.5 + Math.sin(t * 1.4) * 0.5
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
            drawPear(ctx, id, home.x + Math.sin(t * 26) * (1 - grown), home.y + (1 - grown) ** 2 * 38, { eyes: grown < 1 ? 'closed' : 'wide' })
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
            trick = silly.play({ ctx, mid: x + 22, foot, crest: crestOf(id), at: since, rest: silly.length - since, t, pose, emit })
            x += trick.dx ?? 0
            y -= trick.up ?? 0
            over = trick.front ?? null
          }
        } else if (actor.action === 'look' && since < 2.4) pose.look = since < 1.2 ? -1 : 1
        else if (actor.action === 'hop' && since < Math.PI / 2) {
          y -= Math.abs(Math.sin(since * 6)) * 5
          pose.eyes = 'happy'
        } else if (actor.action === 'stroll' && since < 5) {
          x -= Math.sin((since / 5) * Math.PI) * 13
          pose.flip = since < 2.5
          walk(9)
        } else if (actor.action === 'hum' && since < 4) {
          pose.bob = 0.5 + Math.sin(t * 6) * 0.5
          pose.eyes = 'happy'
          over = () => emote(ctx, '♪', x + 14, crown + 3 + (pose.bob ?? 0))
        } else if (actor.action === 'chat' && since > 0 && since < 3.5) {
          pose.mouth = Math.sin(t * 12) > 0 ? 'open' : 'smile'
          over = () => emote(ctx, since < 1.8 ? '…' : id.length % 2 ? '♥' : '?', x + 14, crown + 3)
        } else if (actor.action === 'doze' && since < 6) {
          pose.eyes = 'closed'
          over = () => RESTS.klapsa({ ctx, x: x + 30, foot, hand: hand(), t, emit })
        }
      }
    }

    const pokedFor = t - actor.poked
    if (pokedFor < 0.9 && !this.still) {
      y -= Math.abs(Math.sin(pokedFor * 7)) * 8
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
    // Poza to cel, a postać dochodzi do niego w ułamku sekundy
    const { now } = actor
    const pull = (from: number, to: number, speed: number) => (this.still ? to : to + (from - to) * Math.exp(-step * speed))
    now.x = pull(now.x, x - home.x, 32)
    now.y = pull(now.y, y - home.y, 32)
    now.cart = pull(now.cart, cart - base.x, 32)
    now.bob = pull(now.bob, pose.bob ?? 0, 26)
    now.look = pull(now.look, pose.look ?? 0, 16)
    x = home.x + now.x
    y = home.y + now.y
    cart = base.x + now.cart
    pose.bob = now.bob
    pose.look = now.look
    return {
      cart: () =>
        moved(ctx, cart, 0, () => {
          this.shadow(ctx, 16, base.y + 38, 13)
          drawCart(ctx, id, 0, base.y, cart - base.x, cartBob)
        }),
      pear: () => {
        turned(ctx, trick.turn ?? 0, x + 22, y + (trick.belly ? 21 : 38), (c) => drawPear(c, id, x, y, pose))
        over?.()
        if (!actor.held) hatted?.(ctx, x, y)
      },
      inCart: trick.inCart
    }
  }
}
