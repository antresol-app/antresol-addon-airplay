// A stand-in for @antresol/addon-sdk in the tests (vitest.config.ts aliases
// it here): the names the picker uses, addonApi over fetch and plain elements
// for `ui`.
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
import { vi } from 'vitest'

const say = (key: string, vars?: Record<string, string | number>) => (vars ? `${key} ${Object.values(vars).join(' ')}` : key)
export const useAddonT = () => say
export const useUser = () => ({ id: 1, name: 'Tester', isAdmin: false })

/** What the app's music player plays now. */
export const nowPlaying = { title: 'Song', playing: true, output: 'Kitchen' as string | undefined }
export const useNowPlaying = () => nowPlaying
export const attachAudioRemote = () => ({ active: false, update() {}, notice() {}, release() {} })

export const addonApi = (id: string) => {
  const call = async (method: string, path: string, body?: unknown) => {
    const res = await fetch(`/api/addons/${id}/x/${path}`, { method, body: body === undefined ? undefined : JSON.stringify(body) })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error)
    return data
  }
  return {
    get: (p: string) => call('GET', p),
    put: (p: string, body: unknown) => call('PUT', p, body),
    post: (p: string, body: unknown = {}) => call('POST', p, body),
  }
}

export type Call = { method: string; path: string; body: any }
/** Answers the addon's requests with what `answer` returns; the requests made so far. */
export function serve(answer: (call: Call) => object | Promise<object>) {
  const calls: Call[] = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    const call = { method: init.method ?? 'GET', path: url.replace(/^.*\/x\//, ''), body: init.body ? JSON.parse(init.body as string) : undefined }
    calls.push(call)
    return new Response(JSON.stringify(await answer(call)))
  })
  return calls
}

export const Icon = ({ name }: { name: string }) => <i>{name}</i>

export const ui = {
  Sheet: ({ title, children }: { title: string; children: ReactNode }) => (
    <div role="dialog" aria-label={title}>
      {children}
    </div>
  ),
  Notice: ({ title, children, actions }: { title?: ReactNode; children?: ReactNode; actions?: ReactNode }) => (
    <div role="alert">
      {title}
      {children}
      {actions}
    </div>
  ),
  Button: ({ children, onClick, type }: ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button type={type ?? 'button'} onClick={onClick}>
      {children}
    </button>
  ),
  Slider: ({ value, label, onChange }: { value: number; label: string; onChange: (v: number) => void }) => (
    <input type="range" min={0} max={100} aria-label={label} value={value} onChange={(e) => onChange(Number(e.target.value))} />
  ),
  TextField: ({ label, value, onChange }: InputHTMLAttributes<HTMLInputElement> & { label: string }) => <input aria-label={label} value={value} onChange={onChange} />,
}
