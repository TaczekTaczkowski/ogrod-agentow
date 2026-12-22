interface Waiting {
  start: () => void
  skip?: () => boolean
}

/** Pilnuje, żeby naraz pracowało najwyżej kilka gruszek. Reszta czeka w kolejce. */
export class Slots {
  private free: number
  private queue: Waiting[] = []

  constructor(count: number) {
    this.free = count
  }

  /**
   * Zwraca funkcję zwalniającą miejsce albo null, gdy czekanie przerwano. first: na początek kolejki.
   * skip: czy wolno wejść ponad limit. Potrzebuje tego ktoś, na kogo czekają gruszki zajmujące miejsca.
   */
  acquire(signal: AbortSignal, first = false, skip?: () => boolean): Promise<(() => void) | null> {
    return new Promise((resolve) => {
      const start = () => {
        signal.removeEventListener('abort', cancel)
        this.free--
        let released = false
        resolve(() => {
          if (released) return
          released = true
          this.free++
          this.next()
        })
      }
      const waiting: Waiting = { start, skip }
      const cancel = () => {
        this.queue = this.queue.filter((other) => other !== waiting)
        resolve(null)
      }
      if (signal.aborted) resolve(null)
      else if (this.free > 0 || skip?.()) start()
      else {
        if (first) this.queue.unshift(waiting)
        else this.queue.push(waiting)
        signal.addEventListener('abort', cancel, { once: true })
      }
    })
  }

  /** Wpuszcza tych, którym właśnie wolno wejść ponad limit. */
  letIn(): void {
    const ready = this.queue.filter((waiting) => waiting.skip?.())
    this.queue = this.queue.filter((waiting) => !ready.includes(waiting))
    for (const waiting of ready) waiting.start()
  }

  private next(): void {
    while (this.free > 0 && this.queue.length) this.queue.shift()!.start()
  }
}
