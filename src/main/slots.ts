/** Pilnuje, żeby naraz pracowało najwyżej kilka gruszek. Reszta czeka w kolejce. */
export class Slots {
  private free: number
  private queue: Array<() => void> = []

  constructor(count: number) {
    this.free = count
  }

  /** Zwraca funkcję zwalniającą miejsce albo null, gdy czekanie przerwano. first: na początek kolejki. */
  acquire(signal: AbortSignal, first = false): Promise<(() => void) | null> {
    return new Promise((resolve) => {
      const start = () => {
        signal.removeEventListener('abort', cancel)
        this.free--
        let released = false
        resolve(() => {
          if (released) return
          released = true
          this.free++
          this.queue.shift()?.()
        })
      }
      const cancel = () => {
        this.queue = this.queue.filter((other) => other !== start)
        resolve(null)
      }
      if (signal.aborted) resolve(null)
      else if (this.free > 0) start()
      else {
        if (first) this.queue.unshift(start)
        else this.queue.push(start)
        signal.addEventListener('abort', cancel, { once: true })
      }
    })
  }
}
