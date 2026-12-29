// The volumes this tab sets. A drag sends its first value at once, then one
// at most every SEND_MS and never two at a time, and always its last one. Until
// the server has it, the volume set here stands over the one a read brings.

const SEND_MS = 150

interface Held {
  value: number
  /** The value sent last. */
  sent?: number
  /** A value is on its way, or the pause after it runs. */
  busy?: boolean
}

export class Volumes {
  private readonly held = new Map<string, Held>()
  private readonly put: (id: string, volume: number) => Promise<unknown>

  constructor(put: (id: string, volume: number) => Promise<unknown>) {
    this.put = put
  }

  /** The volume set here for an output, unless the server's is as new. */
  get(id: string): number | undefined {
    return this.held.get(id)?.value
  }

  set(id: string, value: number) {
    let h = this.held.get(id)
    if (!h) this.held.set(id, (h = { value }))
    h.value = value
    if (!h.busy) void this.send(id, h)
  }

  private async send(id: string, h: Held) {
    h.busy = true
    let failed = false
    while (h.sent !== h.value) {
      h.sent = h.value
      const pause = new Promise((r) => setTimeout(r, SEND_MS))
      failed = await this.put(id, h.value).then(
        () => false,
        () => true,
      )
      await pause
    }
    h.busy = false
    // a volume the server did not take: its own word stands
    if (failed) this.held.delete(id)
  }

  /** Call it before a read, and what it returns when the read has come: the
   *  volumes the server had before the read are then in it. */
  reading(): () => void {
    const known = [...this.held].filter(([, h]) => !h.busy).map(([id, h]) => ({ id, h, value: h.value }))
    return () => {
      for (const { id, h, value } of known) if (!h.busy && h.value === value && this.held.get(id) === h) this.held.delete(id)
    }
  }
}
