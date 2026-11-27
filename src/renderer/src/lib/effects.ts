/* Pub/sub for completion finishers. Any surface (the chore board, a settings
   preview) fires a request with the card's viewport rect + the chore's look; the
   single EffectStage (mounted in App) does the WebGL work. */

export type FinisherType =
  | 'repulsor'
  | 'shatter'
  | 'ash'
  | 'ufo'
  | 'blackhole'
  | 'orbital'
  | 'warp'
  | 'chomp'

export const FINISHERS: FinisherType[] = [
  'repulsor',
  'shatter',
  'ash',
  'ufo',
  'blackhole',
  'orbital',
  'warp',
  'chomp'
]

export const FINISHER_LABELS: Record<FinisherType, string> = {
  repulsor: 'Repulsor',
  shatter: 'Shatter',
  ash: 'Dissolve',
  ufo: 'Abduction',
  blackhole: 'Black hole',
  orbital: 'Orbital strike',
  warp: 'Warp portal',
  chomp: 'Chomp'
}

export interface FinisherRequest {
  type: FinisherType
  /** card rect in viewport px (as from getBoundingClientRect) */
  x: number
  y: number
  w: number
  h: number
  color: string
  title: string
  stars: number
}

type Listener = (r: FinisherRequest) => void
const listeners = new Set<Listener>()

export function onFinisher(l: Listener): () => void {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function fireFinisher(r: FinisherRequest): void {
  for (const l of listeners) l(r)
}

export function randomFinisher(): FinisherType {
  return FINISHERS[Math.floor(Math.random() * FINISHERS.length)]
}
