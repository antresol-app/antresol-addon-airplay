// The glyph of a speaker in the lists: the SDK's line icons where one fits (a
// box speaker, a round smart speaker, a screen, a laptop, a speaker with
// waves), and three drawn here in the same line (24 box, round caps) for what
// the set has none of: a set-top box, a cast device, a group.
import { Icon } from '@antresol/addon-sdk'
import type { Device } from './outputs'

const drawn = {
  // a small box that plays to a TV: a low rounded body with its light
  'set-top-box': (
    <>
      <rect x="3.5" y="6.5" width="17" height="11" rx="3.4" />
      <circle cx="12" cy="14" r="0.95" fill="currentColor" stroke="none" />
    </>
  ),
  // a cast device: a screen with the waves of the stream arriving at its corner
  cast: (
    <>
      <path d="M4 8V7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9a2.5 2.5 0 0 1-2.5 2.5H14" />
      <path d="M4 12.2A6.8 6.8 0 0 1 10.8 19M4 16a3 3 0 0 1 3 3" />
      <circle cx="4.7" cy="19" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  // several speakers under one name: one behind another
  group: (
    <>
      <path d="M8.5 5.5h7.6a2.4 2.4 0 0 1 2.4 2.4V16" />
      <rect x="4.5" y="8.5" width="11" height="11" rx="3" />
      <circle cx="10" cy="14" r="2.2" />
    </>
  ),
} as const

export function DeviceIcon({ device, size = 24 }: { device: Device; size?: number }) {
  switch (device) {
    case 'smart-speaker':
      return <Icon name="homepod" size={size} />
    case 'speaker':
      return <Icon name="speakerBox" size={size} />
    case 'tv':
      return <Icon name="tv" size={size} />
    case 'computer':
      return <Icon name="laptop" size={size} />
    case 'other':
      return <Icon name="speaker" size={size} />
    default:
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.9}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
          focusable="false"
          data-icon={device}
        >
          {drawn[device]}
        </svg>
      )
  }
}
