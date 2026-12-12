// The speakers as the server's GET state lists them (the Go OutputView, device.go
// names the kinds): one per output of OwnTone that is a device of the home
// network, never OwnTone's own sound card.
import type { Status } from './remote'

/** What an output is, for its icon and the line under its name. */
export type Device = 'speaker' | 'smart-speaker' | 'set-top-box' | 'tv' | 'cast' | 'computer' | 'group' | 'other'

export interface Output {
  id: string
  name: string
  /** The protocol. */
  kind: 'airplay' | 'chromecast' | 'other'
  device: Device
  /** OwnTone's own word for the protocol: «AirPlay 2», «Chromecast». */
  type: string
  /** OwnTone has it on (it may keep one on from before). */
  selected: boolean
  volume: number
  /** The device asks for a PIN it shows (pairing). */
  needsPin?: boolean
  /** A password-protected device. */
  locked?: boolean
}

export interface State {
  ready: boolean
  outputs: Output[]
  status: Status
  /** The compose block to add while OwnTone is not found (admins only). */
  compose?: string
}
