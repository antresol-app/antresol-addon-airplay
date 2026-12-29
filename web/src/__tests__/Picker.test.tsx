import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Output, State } from '../outputs'
import { Picker } from '../Picker'
import { serve, type Call } from '../test/sdk'

let state: State
let calls: Call[]
/** Answers a PUT; a test may hold it back or fail it. */
let onPut: (call: Call) => object | Promise<object>
const pause = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

const speaker = (id: string, volume: number): Output => ({ id, name: id, kind: 'airplay', device: 'speaker', type: 'AirPlay 2', selected: true, volume })
const slider = (id: string) => screen.getByLabelText<HTMLInputElement>(`picker.volume ${id}`)
const drag = (id: string, value: number) => fireEvent.change(slider(id), { target: { value } })
const sent = (id: string) => calls.filter((c) => c.method === 'PUT' && c.path === `outputs/${id}`).map((c) => c.body.volume)
const reads = () => calls.filter((c) => c.path === 'state').length

function hide(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })
  fireEvent(document, new Event('visibilitychange'))
}

beforeEach(async () => {
  vi.useFakeTimers()
  state = { ready: true, outputs: [speaker('A', 10), speaker('B', 20)], status: { session: '', mine: false, state: 'stop', positionMs: 0, durationMs: 0, volume: 0 } }
  // the server takes a volume when it answers
  onPut = (c) => {
    state = { ...state, outputs: state.outputs.map((o) => (c.path === `outputs/${o.id}` ? { ...o, volume: c.body.volume } : o)) }
    return {}
  }
  calls = serve((c) => (c.method === 'PUT' ? onPut(c) : state))
  render(<Picker onClose={() => {}} />)
  await pause(0)
})
afterEach(() => {
  cleanup()
  hide(false)
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('a drag sends its values as it goes, and the last one', async () => {
  for (let v = 11; v <= 50; v++) {
    drag('A', v)
    await pause(25) // a second in all
  }
  expect(sent('A').length).toBeGreaterThanOrEqual(5)
  expect(sent('A').length).toBeLessThanOrEqual(8)
  await pause(200)
  expect(sent('A').at(-1)).toBe(50)
})

test('two speakers changed at once are both sent', async () => {
  drag('A', 11)
  drag('A', 12)
  drag('B', 21)
  await pause(400)
  expect(sent('A')).toEqual([11, 12])
  expect(sent('B')).toEqual([21])
})

test('a read during a drag does not move the slider back', async () => {
  let answer = () => {}
  const take = onPut
  onPut = async (c) => {
    await new Promise<void>((r) => (answer = r))
    return take(c)
  }
  drag('A', 70)
  await pause(2100) // the server still says 10
  expect(reads()).toBe(2)
  expect(slider('A').value).toBe('70')
  answer()
  await pause(2000)
  expect(slider('A').value).toBe('70')
  // from then on the server's word stands: somebody else turned it down
  state = { ...state, outputs: [speaker('A', 5), speaker('B', 20)] }
  await pause(2000)
  expect(slider('A').value).toBe('5')
})

test('a volume the server does not take falls back to its own', async () => {
  onPut = () => Promise.reject(new Error('down'))
  drag('A', 70)
  await pause(2100)
  expect(slider('A').value).toBe('10')
})

test('the last volume is sent after the picker is closed', async () => {
  drag('A', 11)
  drag('A', 12)
  cleanup()
  await pause(400)
  expect(sent('A')).toEqual([11, 12])
})

test('a hidden tab asks nothing and reads at once when shown', async () => {
  const before = reads()
  hide(true)
  await pause(20_000)
  expect(reads()).toBe(before)
  hide(false)
  await pause(0)
  expect(reads()).toBe(before + 1)
})
