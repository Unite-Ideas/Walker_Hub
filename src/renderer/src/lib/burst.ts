/* Tiny pub/sub so any surface can fire a particle burst at a screen point
   without prop-drilling. The single BurstStage (mounted in App) subscribes and
   does the WebGL work; callers just say where and what color. */

export interface BurstEvent {
  x: number
  y: number
  color: string
}

type Listener = (e: BurstEvent) => void

const listeners = new Set<Listener>()

export function onBurst(l: Listener): () => void {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Fire a burst at viewport coords (clientX/clientY). */
export function fireBurst(x: number, y: number, color: string): void {
  // TEMP debug: tells us whether a trigger reached the bus and if anyone is listening
  console.debug('[burst] fireBurst', { x, y, color, listeners: listeners.size })
  for (const l of listeners) l({ x, y, color })
}
