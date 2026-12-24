import { drawCart } from './cart'
import { emote } from './jobs'
import { drawPear, type Pose } from './pear'
import { density, fluid } from './skin'
import { box, disc, due, FINE, GRID, INK, layer, line, moved, noise, outlined, pen, softShadow, turned, type Ctx } from './pixel'
import { gleam, prop, sleek } from './prop'
import { ctxAlpha } from './space'

/** Płótno bożka w jednostkach gruszki, z zapasem na wygłupy, i jego powiększenie na ekranie. */
export const IDOL = { w: 104, h: 92, zoom: FINE * GRID, foot: 3 }
/** Klikalna część, tuż wokół postaci. */
export const BODY = { w: 56, h: 58 }/** Ile trwa pojawianie się, w sekundach. */
const PORTAL = 1.4
/** Najdalej tyle pikseli od rogu ekranu dochodzi na spacerze. */
const STROLL = 520
const SPEED = 46
/** Rytm tańca: około 120 uderzeń na minutę. Prawdziwego tempa piosenki nie znamy. */
const TEMPO = Math.PI * 2

export interface IdolMood {
  working: boolean
  asking: boolean
  talking: boolean
  /** Rozmowa albo dymek: stoi w miejscu. */
  stay: boolean
  hover: boolean
  /** Gra muzyka: zakłada słuchawki i tańczy. */
  music: boolean
}

/** Wygłupy i ile trwają, w sekundach. */
export const ANTICS = { juggle: 6, hoop: 5, gum: 5, cart: 7, dance: 5, flip: 1.6, nap: 8, sneeze: 3.4 }
export type Antic = keyof typeof ANTICS
const KINDS = Object.keys(ANTICS) as Antic[]
/** Nie każdy wygłup da się zrobić w locie albo na cudzym ramieniu. */
const SPOTS: Record<Idol['place'], Antic[]> = { held: [], ground: KINDS, float: ['juggle', 'gum', 'flip', 'nap', 'sneeze'], sit: ['juggle', 'gum', 'nap', 'sneeze'] }

/** Bożek na pulpicie: stoi w rogu, spaceruje, wygłupia się, a przy pracy unosi się nad ziemią. */
export class Idol {
  mood: IdolMood = { working: false, asking: false, talking: false, stay: false, hover: false, music: false }
  private readonly ctx: Ctx
  readonly still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  private frame = 0
  private last = 0
  private x = 0
  private goal = 0
  private next = 0
  private lift = 0
  /** Jak bardzo założył słuchawki: od 0 do 1. */
  private tune = 0
  private hop = -9
  private antic: { kind: Antic; at: number } | null = null
  private bored = 0
  private before: Antic | null = null
  private stage: { way: 'in' | 'out'; at: number; done?: () => void } | null = null
  private gone = false
  /** Leci do biura albo z niego wraca. */
  flying = false
  private puffed = -9
  /** Stoi na ziemi, unosi się w kosmosie, siedzi na ramieniu albo na chmurce, albo ktoś go niesie. */
  place: 'ground' | 'float' | 'sit' | 'held' = 'ground'
  /** Ogląda coś przez lupę. */
  lens = false
  /** Stoi przy lewym boku, więc na spacer idzie w prawo. */
  mirror = false
  /** Obrót w nieważkości, w radianach. Kręci się rysunek, a nie płótno. */
  drift = 0
  /** Jak daleko odchodzi na spacer, w pikselach ekranu. */
  range = STROLL

  constructor(canvas: HTMLCanvasElement, private readonly onMove: (offset: number) => void) {
    canvas.width = IDOL.w * FINE
    canvas.height = IDOL.h * FINE
    this.ctx = pen(canvas, FINE)
    this.ctx.imageSmoothingEnabled = false
    this.frame = requestAnimationFrame(this.loop)
  }

  destroy(): void {
    cancelAnimationFrame(this.frame)
  }

  private now = () => performance.now() / 1000

  /** Od razu znika, bez animacji. */
  leave(): void {
    this.stage = null
    this.gone = true
  }

  /** Podskok, gdy przynosi wiadomość. */
  jump(): void {
    this.hop = this.now()
    this.antic = null
  }

  /** Wyskakuje z aureoli, która otwiera się na ziemi jak portal. */
  appear(): void {
    this.gone = false
    this.stage = this.still ? null : { way: 'in', at: this.now() }
  }

  /** Obraca się i znika w chmurce. */
  vanish(done: () => void): void {
    this.antic = null
    if (this.still) {
      this.gone = true
      done()
    } else this.stage = { way: 'out', at: this.now(), done }
  }

  /** Chmurka kurzu po lądowaniu. */
  puff(): void {
    this.puffed = this.now()
  }

  /** Ustala, jak daleko może spacerować. Null: tak daleko, jak zwykle. */
  settle(range: number | null): void {
    this.range = range ?? STROLL
    this.x = this.goal = 0
    this.next = 0
    this.onMove(0)
  }

  play(kind: Antic): void {
    if (!this.still) this.antic = { kind, at: this.now() }
  }

  /** Staje w rogu, zanim skoczy. */
  home(): void {
    this.gone = false
    this.stage = null
    this.x = this.goal = 0
    this.antic = null
    this.onMove(0)
  }

  private loop = (now: number): void => {
    this.frame = requestAnimationFrame(this.loop)
    if (!due(now - this.last)) return
    const step = Math.min(0.1, (now - this.last) / 1000)
    this.last = now
    this.paint(this.still ? 20 : now / 1000, step)
  }

  private walk(t: number, step: number): boolean {
    if (this.still || this.place !== 'ground') return false
    if (this.next === 0) this.next = t + 25 + Math.random() * 20
    if (this.mood.stay || this.mood.hover || this.antic) {
      // Do rozmowy wraca w róg, a z dymkiem zatrzymuje się tam, gdzie stoi.
      this.goal = this.mood.stay ? 0 : this.x
      this.next = Math.max(this.next, t + 6)
    } else if (t > this.next) {
      this.goal = this.x > 5 ? 0 : this.range * (0.2 + Math.random() * 0.8)
      this.next = t + Math.abs(this.goal - this.x) / SPEED + (this.goal ? 5 : 25) + Math.random() * 15
    }
    const left = this.goal - this.x
    if (Math.abs(left) < 1) return false
    this.x += Math.sign(left) * Math.min(Math.abs(left), step * SPEED * (this.mood.stay ? 5 : 1))
    this.onMove(this.x)
    return true
  }

  /** Z nudów wymyśla coś głupiego, ale nie w trakcie rozmowy ani pracy. */
  private fool(t: number, walking: boolean): void {
    const { mood } = this
    if (this.antic && t - this.antic.at > ANTICS[this.antic.kind]) this.antic = null
    if (this.still || walking || this.stage || this.flying || this.place === 'held' || mood.stay || mood.working || mood.asking) {
      if (!walking && !this.stage) this.antic = null
      this.bored = t + 4
      return
    }
    if (this.antic) return
    if (mood.music) this.bored = t + 4 // przy muzyce tańczy, zamiast się wygłupiać
    if (t < this.bored) return
    const kinds = KINDS.filter((kind) => kind !== this.before && SPOTS[this.place].includes(kind))
    this.before = kinds[Math.floor(Math.random() * kinds.length)]
    this.antic = { kind: this.before, at: t }
    this.bored = t + ANTICS[this.before] + 5 + Math.random() * 9
  }

  private paint(t: number, step: number): void {
    const { ctx, mood } = this
    const dense = density()
    const zoom = fluid()
    if (ctx.dense !== dense || ctx.zoom !== zoom) {
      ctx.dense = dense
      ctx.zoom = zoom
      ctx.canvas.width = IDOL.w * FINE * zoom
      ctx.canvas.height = IDOL.h * FINE * zoom
      ctx.imageSmoothingEnabled = false
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    if (this.gone) return
    ctx.setTransform(FINE * zoom, 0, 0, FINE * zoom, 0, 0)
    const walking = !this.stage && !this.flying && this.walk(t, step)
    this.fool(t, walking)
    this.lift += ((mood.working ? 6 : 0) - this.lift) * Math.min(1, step * 4)
    this.tune += ((mood.music ? 1 : 0) - this.tune) * (this.still ? 1 : Math.min(1, step * 6))
    const jump = Math.max(0, Math.sin(Math.min(1, (t - this.hop) / 0.45) * Math.PI)) * 8
    let up = this.lift + jump + (mood.working && !this.still ? Math.sin(t * 2.4) * 1.5 : 0)
    const [mid, ground] = [IDOL.w / 2, IDOL.h - IDOL.foot]

    const stage = this.stage
    const since = stage ? t - stage.at : 0
    if (stage?.way === 'in') {
      if (since > PORTAL) this.stage = null
      else return this.portal(t, since)
    } else if (stage?.way === 'out') {
      if (since > 1.25) {
        this.gone = true
        this.stage = null
        stage.done?.()
        return
      }
      up += Math.sin(Math.min(1, since / 0.55) * Math.PI * 0.5) * 16
    }
    const hidden = stage?.way === 'out' && since > 0.6

    if (!hidden) this.body(t, up, walking, stage?.way === 'out' ? since : 0)
    if (hidden) smoke(ctx, mid, ground - 36, (since - 0.6) / 0.65, 1.5)
    this.dust(t)
  }

  /** Aureola jako portal: rośnie na ziemi, wypuszcza bożka i wraca nad jego głowę. */
  private portal(t: number, since: number): void {
    const { ctx } = this
    const [mid, ground] = [IDOL.w / 2, IDOL.h - IDOL.foot]
    const soar = this.place === 'float' ? 12 : 0
    const wide = 0.3 + 1.9 * Math.sin(Math.min(1, since / 0.35) * Math.PI * 0.5)
    const home = Math.max(0, Math.min(1, (since - 1) / 0.4))
    const floor = ground - 3
    const [y, size] = [floor + (ground - 42.5 - soar - floor) * home ** 2 * (3 - 2 * home), wide + (1 - wide) * home]
    const shine = t * 14
    if (home < 0.35) {
      // Ciemne wnętrze z gwiazdkami
      ellipse(ctx, '#17495a', mid, y, 8 * size, 2 * size)
      for (let i = 0; i < 5; i++) if (Math.sin(t * 12 + i * 2) > 0) box(ctx, '#fffaea', mid + (noise(i) - 0.5) * 13 * size, y + (noise(i + 3) - 0.5) * 2 * size, 0.5, 0.5)
    }
    drawHalo(ctx, mid, y, shine, size, 'back')
    if (since > 0.3) {
      // Wyskakuje wysoko, opada i siada albo staje obok
      const p = Math.min(1, (since - 0.3) / 0.7)
      const up = p < 0.55 ? -46 + 64 * Math.sin((p / 0.55) * Math.PI * 0.5) : 18 * (1 - ((p - 0.55) / 0.45) ** 2)
      const pose: Pose = { eyes: 'happy', mouth: 'open', left: p < 1 ? 2 : 0, right: p < 1 ? 1 : 0, dangle: this.place === 'sit' }
      ctx.save()
      if (p < 0.4) {
        // Dopóki się wynurza, widać tylko to, co jest nad portalem
        ctx.beginPath()
        ctx.rect(0, 0, IDOL.w, Math.round((floor + 1.5) * FINE) / FINE)
        ctx.clip()
      }
      drawPear(ctx, 'bozek', mid - 22, ground - 39 - up - soar, pose)
      ctx.restore()
      if (p === 1 && this.puffed < this.stage!.at) this.puffed = t
    }
    drawHalo(ctx, mid, y, shine, size, 'front')
    // Iskry lecą w górę razem z nim
    for (let i = 0; i < 14; i++) {
      const life = (since - 0.25 - noise(i) * 0.4) / 0.7
      if (life > 0 && life < 1) box(ctx, i % 3 ? '#ffe391' : '#fffaea', mid + (noise(i + 4) - 0.5) * (22 + life * 26), floor - life * (24 + noise(i + 7) * 34), 1, 1)
    }
    this.dust(t)
  }

  private dust(t: number): void {
    const { ctx } = this
    const [mid, ground] = [IDOL.w / 2, IDOL.h - IDOL.foot]
    const dust = (t - this.puffed) / 0.55
    if (dust <= 0 || dust >= 1) return
    for (let i = 0; i < 12; i++) {
      const side = i % 2 ? 1 : -1
      ctxAlpha(ctx, 1 - dust, () => disc(ctx, i % 3 ? '#fdf0d0' : '#ffe9a8', mid + side * (8 + dust * (10 + noise(i) * 22)), ground - 1 - noise(i + 4) * 6 * dust, 3 * (1 - dust * 0.6)))
    }
  }

  private body(t: number, up: number, walking: boolean, leaving: number): void {
    const { ctx, mood } = this
    const [mid, ground] = [IDOL.w / 2, IDOL.h - IDOL.foot]
    const antic = this.antic
    const at = antic ? t - antic.at : 0
    const rest = antic ? ANTICS[antic.kind] - at : 0
    const kind = antic?.kind
    const stride = walking ? Math.sin(t * 11) : 0
    const glance = t % 9
    const pose: Pose = {
      left: Math.max(0, stride) * 3,
      right: Math.max(0, -stride) * 3,
      bob: walking ? -Math.abs(stride) * 0.8 : Math.sin(t * 2) * 0.5,
      eyes: mood.hover ? 'happy' : mood.asking ? 'wide' : mood.working ? 'closed' : t % 4.4 < 0.14 && !this.still ? 'closed' : 'open',
      look: walking ? 1 : glance < 1.2 ? -1 : 0,
      mouth: mood.talking && Math.sin(t * 16) > 0 ? 'open' : 'smile',
      // Róg jest po prawej, więc odchodząc od niego patrzy w lewo.
      flip: walking && this.goal > this.x !== this.mirror
    }
    let cx = mid
    let turn = 0
    let halo = 0
    let front: (() => void) | null = null
    const steps = (speed: number) => {
      const beat = Math.sin(t * speed)
      pose.left = Math.max(0, beat) * 3
      pose.right = Math.max(0, -beat) * 3
    }
    if (leaving) pose.flip = Math.floor(leaving * 14) % 2 === 1
    if (this.place === 'float') {
      // W nieważkości leniwie macha nogami
      up += 12
      Object.assign(pose, { left: 1.5 + Math.sin(t * 1.7) * 2, right: 1.5 - Math.sin(t * 1.3) * 2, bob: Math.sin(t * 1.1) })
    } else if (this.place === 'sit') {
      // Siedzi i dynda nogami
      Object.assign(pose, { dangle: true, bob: 0.5 + Math.sin(t * 2) * 0.5, left: Math.sin(t * 2.6) * 2.4, right: Math.sin(t * 2.6 + 1.9) * 2.4 })
    }
    else if (this.place === 'held') {
      // Trzymany w powietrzu przebiera nogami
      Object.assign(pose, { eyes: 'wide', mouth: 'open', left: Math.max(0, Math.sin(t * 13)) * 3, right: Math.max(0, -Math.sin(t * 13)) * 3 })
      turn = Math.sin(t * 5) * 0.12
    }
    if (leaving || this.flying) Object.assign(pose, { eyes: 'happy', mouth: 'open' })

    if (kind === 'dance') {
      steps(9)
      up += Math.abs(Math.sin(t * 9)) * 3
      cx += Math.sin(t * 4.5) * 7
      turn = Math.sin(t * 4.5) * 0.16
      Object.assign(pose, { eyes: 'happy', mouth: 'open', flip: Math.floor(at * 1.4) % 2 === 1 })
      front = () => emote(ctx, Math.floor(at) % 2 ? '♪' : '♥', cx + 12, ground - 34)
    } else if (kind === 'juggle') {
      Object.assign(pose, { eyes: 'wide', look: Math.round(Math.sin(t * 5)) })
      steps(5)
      front = () => {
        for (let i = 0; i < 4; i++) {
          const p = (t * 0.95 + i / 4) % 1
          const side = i % 2 ? 1 : -1
          fruit(ctx, cx + side * (p * 2 - 1) * 17, ground - 17 - Math.sin(p * Math.PI) * 42, i, side * p * Math.PI * 2)
        }
      }
    } else if (kind === 'hoop') {
      // Aureola spada na biodra i robi za hula-hoop
      halo = Math.min(1, at * 3, rest * 3)
      cx += Math.sin(t * 9) * 2.5
      turn = Math.sin(t * 9) * 0.09
      pose.eyes = 'happy'
    } else if (kind === 'gum') {
      const size = at < 3.6 ? 1 + Math.min(1, at / 3.4) * 12 + Math.sin(t * 7) * 0.4 : 0
      Object.assign(pose, { eyes: 'wide', mouth: 'open' })
      if (!size) Object.assign(pose, { eyes: at < 4 ? 'closed' : 'wide', bob: 1 })
      front = () => {
        if (size) {
          const y = ground - 14 - up + size * 0.2
          if (prop(ctx, 'guma', cx, y, { kx: size / 9.6, px: 10, py: 10 })) return
          disc(ctx, '#c94c3a', cx, y, size + 0.7)
          disc(ctx, '#ff8f70', cx, y, size)
          disc(ctx, '#ffd9bf', cx - size * 0.3, y - size * 0.35, size * 0.35)
        } else {
          const burst = Math.min(1, (at - 3.6) / 0.5)
          ctxAlpha(ctx, 1 - burst, () => {
            for (let i = 0; i < 14; i++) disc(ctx, i % 2 ? '#ff8f70' : '#ffd9bf', cx + Math.cos(i * 0.45) * (10 + burst * 18), ground - 14 + Math.sin(i * 0.45) * (10 + burst * 18), 2)
          })
          for (const [dx, dy] of [[-6, -19], [5, -14], [0, -9]]) disc(ctx, '#ff8f70', cx + dx, ground + dy, 2.2, 1.4)
        }
      }
    } else if (kind === 'cart') {
      // Wskakuje do taczki i jedzie na przejażdżkę
      const ride = Math.max(0, Math.min(1, (at - 0.5) * 2, (rest - 0.5) * 2))
      const drive = Math.sin(at * 2.1) * 13 * ride
      up += at < 0.6 ? Math.sin((at / 0.6) * Math.PI) * 18 : rest < 0.6 ? Math.sin((rest / 0.6) * Math.PI) * 18 : 0
      up += 21 * ride
      cx += drive
      Object.assign(pose, { eyes: 'happy', mouth: 'open', flip: Math.cos(at * 2.1) < 0 })
      turn = Math.sin(t * 12) * 0.03
      const back = Math.min(1, at * 4, rest * 4)
      front = () => ctxAlpha(ctx, back, () => drawCart(ctx, 'bozek', cx - 16, ground - 38, drive, Math.sin(t * 22) > 0.4 ? -0.5 : 0))
    } else if (kind === 'flip') {
      const p = Math.max(0, Math.min(1, (at - 0.25) / 0.85))
      pose.bob = at < 0.25 ? 3 : 0
      up += Math.sin(p * Math.PI) * 26
      turn = -p * Math.PI * 2
      Object.assign(pose, { eyes: p > 0 && p < 1 ? 'closed' : 'happy', mouth: 'open' })
      if (p === 1 && this.puffed < t - 1.2) this.puffed = t
    } else if (kind === 'nap') {
      const down = Math.min(1, at * 2, rest * 3)
      turn = 0.16 * down
      Object.assign(pose, { eyes: rest < 0.4 ? 'wide' : 'closed', bob: 2 * down + Math.sin(t * 1.6) * 0.7 })
      front = () => {
        const bubble = 2.2 + Math.sin(t * 1.6) * 1.7
        if (!prop(ctx, 'banka', cx + 8, ground - 17, { kx: bubble / 9.5, px: 10, py: 10 })) disc(ctx, '#cdeffa', cx + 8, ground - 17, bubble)
        for (let i = 0; i < 3; i++) {
          const p = (t * 0.4 + i / 3) % 1
          const [x, y, w] = [cx + 12 + p * 14, ground - 34 - p * 20, 3 + p * 3]
          ctxAlpha(ctx, 1 - p, () => snore(ctx, x, y, w))
        }
      }
    } else if (kind === 'sneeze') {
      const boom = at - 1.7
      if (boom < 0) Object.assign(pose, { eyes: 'closed', mouth: 'open', bob: -at * 1.2 })
      else Object.assign(pose, { eyes: boom < 0.5 ? 'closed' : 'wide', bob: boom < 0.4 ? 5 : 0 })
      turn = boom < 0 ? -at * 0.09 : boom < 0.4 ? 0.3 : 0
      // Kichnięcie wyrzuca aureolę w górę
      halo = boom > 0 && boom < 1.3 ? -Math.sin((boom / 1.3) * Math.PI) : 0
      front = () => {
        if (boom <= 0 || boom > 0.7) return
        for (let i = 0; i < 16; i++) ctxAlpha(ctx, 1 - boom / 0.7, () => box(ctx, i % 2 ? '#bfe9ff' : '#ffffff', cx + 12 + boom * (24 + noise(i) * 34), ground - 16 + (noise(i + 5) - 0.4) * 34 * boom, 1.5, 1.5))
      }
    }

    if (mood.music && !this.still && !kind && !walking && !leaving && !this.flying && !mood.asking && !mood.working && this.place !== 'held') {
      const beat = Math.sin(t * TEMPO)
      const move = mood.stay || mood.hover || this.place !== 'ground' ? 0 : Math.floor(t / 7) % 4
      pose.eyes = 'happy'
      if (move === 0) {
        // Kiwa się i przytupuje
        pose.bob = Math.abs(beat) * 1.5
        turn = Math.sin(t * TEMPO * 0.5) * 0.07
        if (this.place === 'ground') pose.right = Math.max(0, beat) * 2
      } else if (move === 1) {
        // Buja się na boki
        cx += Math.sin(t * TEMPO * 0.5) * 7
        turn = Math.sin(t * TEMPO * 0.5) * 0.2
        steps(TEMPO * 0.5)
      } else if (move === 2) {
        // Podskakuje i śpiewa
        up += Math.abs(beat) * 6
        steps(TEMPO)
        pose.mouth = beat > 0 ? 'open' : 'smile'
      } else {
        // Kroczek w bok z obrotem
        cx += Math.sin(t * TEMPO * 0.25) * 10
        up += Math.abs(beat) * 2
        steps(TEMPO)
        Object.assign(pose, { flip: Math.cos(t * TEMPO * 0.25) < 0, mouth: 'open' })
      }
    }

    // Cień i złote iskry
    // Na siedząco cień jest pod brzuszkiem, a nie pod butami
    if (this.place !== 'float' && this.place !== 'held') {
      const [floor, wide] = [this.place === 'sit' ? ground - 5 : ground, Math.max(5, (this.place === 'sit' ? 8 : 13) - up * 0.3)]
      if ((ctx.dense ?? 1) > 1) softShadow(ctx, cx, floor, wide * 1.35, 3)
      else ctxAlpha(ctx, 0.5, () => ellipse(ctx, INK, cx, floor, wide, 1.8))
    }
    const power = mood.working ? 1 : mood.hover ? 0.75 : 0.45
    for (let i = 0; i < 12; i++) {
      const life = (t * (0.25 + noise(i) * 0.3) + noise(i + 9)) % 1
      ctxAlpha(ctx, Math.sin(life * Math.PI) * power, () => box(ctx, i % 3 ? '#ffe27a' : '#ffffff', cx + (noise(i + 4) - 0.5) * 44, ground - life * 46 - up, 1, 1))
    }
    const floating = this.place === 'float'
    const top = ground - 42.5 - up + (pose.bob ?? 0) + Math.sin(t * 1.7) * 0.6
    const y = halo > 0 ? top + halo * 26 : top + halo * 34
    const shine = t * (mood.working ? 5 : kind === 'hoop' ? 9 : 1.6)
    const wide = 1 + Math.max(0, halo) * 0.95
    // Przy saltach i w kosmosie kręci się wokół brzucha, a przy bujaniu wokół stóp
    turned(ctx, turn + (floating ? this.drift : 0), cx, ground - up - (kind === 'flip' || floating ? 20 : 0), (c) => {
      if (halo > 0.4) moved(c, cx, y, () => drawHalo(c, 0, 0, shine, wide, 'back'))
      drawPear(c, 'bozek', cx - 22, ground - 39 - up, pose)
      if (this.tune > 0.05) moved(c, cx, ground - 39 - up + (pose.bob ?? 0) - (1 - this.tune) * 14, () => drawHeadphones(c, 0, 0))
      moved(c, cx + (halo > 0 ? Math.sin(t * 9) * 3 * halo : 0), y, () => drawHalo(c, 0, 0, shine, wide, halo > 0.4 ? 'front' : 'all'))
    })
    front?.()
    if (mood.music && !this.still && !kind) drawNotes(ctx, cx, ground - 24 - up, t)
    if (this.lens && !antic && !walking) drawLens(ctx, cx + 5 + (this.still ? 0 : Math.sin(t * 1.8) * 1.2), ground - 17 - up + (pose.bob ?? 0), t)
    if (mood.asking) emote(ctx, '!', cx + 13, ground - 36 - up - Math.abs(Math.sin(t * 4)) * 2)
  }
}

/** Literka Z nad śpiącym. */
export function snore(ctx: Ctx, x: number, y: number, w: number): void {
  if (sleek(ctx)) {
    line(ctx, '#ffffff', x, y, x + w, y, 0.6)
    line(ctx, '#ffffff', x + w, y, x, y + w, 0.6)
    line(ctx, '#ffffff', x, y + w, x + w, y + w, 0.6)
    return
  }
  box(ctx, '#ffffff', x, y, w, 1)
  for (let k = 0; k < w; k += 0.5) box(ctx, '#ffffff', x + w - k - 1, y + k, 1, 1)
  box(ctx, '#ffffff', x, y + w, w, 1)
}

/** Chmurka w rogu pulpitu, na której można posadzić bożka. */
export const PERCH = { w: 62, h: 28 }
export function drawPerch(canvas: HTMLCanvasElement, hot: boolean): void {
  const smooth = layer(PERCH.w, PERCH.h, FINE, density())
  if (hot) gleam(smooth, '201, 162, 80', PERCH.w / 2, PERCH.h / 2, PERCH.w / 2, PERCH.h / 2)
  if (prop(smooth, 'chmurka', 0, 0)) {
    Object.assign(canvas, { width: smooth.canvas.width, height: smooth.canvas.height })
    canvas.getContext('2d')!.drawImage(smooth.canvas, 0, 0)
    return
  }
  const paint = layer(PERCH.w, PERCH.h, FINE)
  const puffs = [[12, 17, 9, 8], [24, 11, 10, 9], [38, 12, 10, 9], [50, 17, 9, 8], [31, 18, 24, 7]] as const
  for (const [x, y, rx, ry] of puffs) disc(paint, hot ? '#ffcb47' : '#8fd6f2', x, y, rx, ry)
  for (const [x, y, rx, ry] of puffs) disc(paint, hot ? '#ffe391' : '#fffaea', x, y - 1.5, rx - 0.5, ry - 1.5)
  for (const side of [-1, 1]) {
    box(paint, INK, 31 + side * 7 - 1, 15, 2, 3)
    box(paint, '#ffb893', 31 + side * 12 - 1.5, 18, 3, 1.5)
  }
  box(paint, INK, 29, 18.5, 1, 1)
  box(paint, INK, 30, 19.5, 2, 1)
  box(paint, INK, 32, 18.5, 1, 1)
  const image = outlined(paint)
  canvas.width = image.width
  canvas.height = image.height
  canvas.getContext('2d')!.drawImage(image, 0, 0)
}

/** Lupa przy oku: szkło powiększa źrenicę, a rączka kończy się w dłoni. */
export function drawLens(ctx: Ctx, x: number, y: number, t: number): void {
  if (prop(ctx, 'lupa', x, y, { kx: 0.9, px: 9, py: 9 })) return
  for (const [color, size] of [[INK, 3], [ '#c9761d', 2]] as const) for (let i = 0; i < 9; i += 0.5) box(ctx, color, x + 4 + i * 0.8 - size / 2, y + 4 + i * 0.6 - size / 2, size, size)
  disc(ctx, INK, x, y, 7.5)
  disc(ctx, '#ffcb47', x, y, 7)
  disc(ctx, INK, x, y, 5.8)
  disc(ctx, '#cdeffa', x, y, 5.3)
  disc(ctx, INK, x + Math.sin(t * 1.1), y + 0.5, 3, 3.6)
  box(ctx, '#ffffff', x - 2 + Math.sin(t * 1.1), y - 2, 2, 2)
  box(ctx, '#ffffff', x - 4, y - 2.5, 1, 1)
}

/** Słuchawki. x: środek bożka, y: góra jego miejsca. */
export function drawHeadphones(ctx: Ctx, x: number, y: number): void {
  if (prop(ctx, 'sluchawki', x, y + 18, { px: 13, py: 14 })) return
  for (const [color, size] of [[INK, 2.5], ['#c94c3a', 1.5]] as const) {
    for (let a = Math.PI; a < Math.PI * 2; a += 0.04) box(ctx, color, x + Math.cos(a) * 9.5 - size / 2, y + 18 + Math.sin(a) * 12 - size / 2, size, size)
  }
  for (const side of [-1, 1]) {
    disc(ctx, INK, x + side * 10, y + 20, 3, 4.5)
    disc(ctx, '#c94c3a', x + side * 10, y + 20, 2.2, 3.7)
    disc(ctx, '#ff8f70', x + side * 10 - 0.5, y + 19, 1, 1.8)
  }
}

/** Nutki, które ulatują ze słuchawek. */
export function drawNotes(ctx: Ctx, x: number, y: number, t: number): void {
  for (let i = 0; i < 4; i++) {
    const life = (t * 0.4 + i / 4) % 1
    const side = i % 2 ? 1 : -1
    const [nx, ny] = [x + side * (14 + life * 9) + Math.sin(t * 3 + i) * 2, y - life * 24]
    ctxAlpha(ctx, Math.min(1, (1 - life) * 2), () => {
      if (prop(ctx, 'znak-3', nx, ny - 3, { kx: 0.65, px: 6, py: 6, turn: Math.sin(t * 3 + i) * 0.2 })) return
      for (const [color, grow] of [[INK, 0.5], [['#ffcb47', '#8fd6f2', '#ff8f70', '#a9d65c'][i], 0]] as const) {
        disc(ctx, color, nx, ny, 1.8 + grow, 1.4 + grow)
        box(ctx, color, nx + 1 - grow, ny - 6 - grow, 1 + grow * 2, 6 + grow * 2)
        box(ctx, color, nx + 1 - grow, ny - 6 - grow, 3.5 + grow * 2, 1.5 + grow * 2)
      }
    })
  }
}

/** Mała złota gruszka do żonglowania. */
export function fruit(ctx: Ctx, x: number, y: number, seed: number, turn = 0): void {
  if (prop(ctx, `owoc-${(seed % 4) + 1}`, x, y, { px: 5, py: 7.5, turn })) return
  const color = ['#f7b733', '#ef6a50', '#76bd4a', '#57aee0'][seed % 4]
  disc(ctx, INK, x, y + 1.5, 4, 3.7)
  disc(ctx, INK, x, y - 2, 2.6, 2.8)
  disc(ctx, color, x, y + 1.5, 3.3, 3)
  disc(ctx, color, x, y - 2, 1.9, 2.2)
  box(ctx, '#ffffff', x - 1.5, y, 1, 1.5)
  box(ctx, '#5b3a22', x, y - 6, 0.5, 2)
}

/** Kłąb dymu z gwiazdkami. at: od 0 do 1. */
export function smoke(ctx: Ctx, x: number, y: number, at: number, size: number): void {
  if (at < 0 || at >= 1) return
  const spread = 1 - (1 - at) ** 3
  if (sleek(ctx)) {
    ctxAlpha(ctx, 1 - at, () => {
      for (let i = 0; i < 16; i++) {
        const r = (3 + noise(i) * 12) * size * spread
        gleam(ctx, i % 3 ? '92, 96, 98' : '40, 38, 40', x + Math.cos(i * 0.57) * r * 1.3, y + Math.sin(i * 0.57) * r - at * 5, (9 + at * 9) * size * (0.6 + noise(i + 3) * 0.7), undefined, 'source-over')
      }
    })
    return
  }
  ctxAlpha(ctx, 1 - at * at, () => {
    for (let i = 0; i < 11; i++) {
      const angle = i * 0.57
      const r = (3 + noise(i) * 11) * size * spread
      disc(ctx, i % 3 ? '#fffaea' : '#e6c48a', x + Math.cos(angle) * r * 1.2, y + Math.sin(angle) * r, (7 - at * 5) * size * (0.6 + noise(i + 3) * 0.6))
    }
    for (let i = 0; i < 12; i++) {
      const r = (8 + spread * 26) * (0.7 + noise(i + 8) * 0.5)
      box(ctx, i % 2 ? '#ffe27a' : '#ffffff', x + Math.cos(i * 0.52) * r, y + Math.sin(i * 0.52) * r, 1.5, 1.5)
    }
  })
}

export function drawHalo(ctx: Ctx, x: number, y: number, shine: number, wide = 1, part: 'all' | 'front' | 'back' = 'all'): void {
  // Obie połówki z paczki leżą dokładnie na sobie
  const back = part === 'front' || prop(ctx, 'aureola-tyl', x, y, { kx: wide, px: 11, py: 4 })
  if (back && (part === 'back' || prop(ctx, 'aureola-przod', x, y, { kx: wide, px: 11, py: 4 }))) {
    if (part !== 'back') gleam(ctx, '255, 214, 120', x + Math.cos(shine) * 8.5 * wide, y + (part === 'front' ? Math.abs(Math.sin(shine)) : Math.sin(shine)) * 2.2 * wide, 1.6)
    return
  }
  const [from, to] = part === 'front' ? [0, Math.PI] : part === 'back' ? [Math.PI, Math.PI * 2] : [0, Math.PI * 2]
  for (const [color, size] of [['#8a4a0e', 1.5], ['#ffcf47', 1]] as const) {
    for (let a = from; a < to; a += 0.05) box(ctx, color, x + Math.cos(a) * 8.5 * wide - size / 2, y + Math.sin(a) * 2.2 * wide - size / 2, size, size)
  }
  if (part !== 'back') box(ctx, '#ffffff', x + Math.cos(shine) * 8.5 * wide - 0.5, y + (part === 'front' ? Math.abs(Math.sin(shine)) : Math.sin(shine)) * 2.2 * wide - 0.5, 1, 1)
}

export function ellipse(ctx: Ctx, color: string, cx: number, cy: number, rx: number, ry: number): void {
  if (sleek(ctx)) return disc(ctx, color, cx, cy, rx, ry)
  for (let dy = -ry; dy < ry; dy += 0.5) {
    const w = rx * Math.sqrt(Math.max(0, 1 - ((dy + 0.25) / ry) ** 2))
    if (w > 0) box(ctx, color, cx - w, cy + dy, w * 2, 0.5)
  }
}
