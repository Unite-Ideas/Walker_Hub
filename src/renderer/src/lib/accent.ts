import type { CSSProperties } from 'react'
import { textOn } from './format'

/* One source of truth for turning an accent color + style into a chip look.
   Every event/card surface (month, week, day, agenda, home tiles, chores)
   renders through this, so the whole app matches even when layouts differ.
   Default is the holographic outline. */

export type AccentStyle = 'outline' | 'edge' | 'solid' | 'scanline'

export const ACCENT_STYLES: AccentStyle[] = ['outline', 'edge', 'solid', 'scanline']

/** Labels + one-line hints for the effect picker in Settings. */
export const ACCENT_STYLE_META: Record<AccentStyle, { label: string; hint: string }> = {
  outline: { label: 'Hologram', hint: 'Glowing hairline outline' },
  edge: { label: 'Edge', hint: 'Colored left bar' },
  solid: { label: 'Solid', hint: 'Filled block' },
  scanline: { label: 'Scanline', hint: 'Outline with scan texture' }
}

/* HUD-themed swatches for the calendar color picker — vivid on the dark lab
   background, drawn from the same family as the design tokens (cyan/azure/gold).
   The family can still pick any of these per calendar; people keep their own
   palette from the engine. */
export const HUD_ACCENTS: string[] = [
  '#35e0ff', // cyan (primary HUD)
  '#1484ff', // azure / ember
  '#5b8cff', // periwinkle
  '#7c6bff', // violet
  '#c061ff', // magenta
  '#ff5db1', // pink
  '#ff6b4a', // coral
  '#ffbe3d', // gold / sun
  '#9cff57', // lime
  '#38e8a0', // emerald
  '#2ad4c8', // teal
  '#c7d4e0' // steel
]

/* Glowing-neon identity colors for family members. Picked to stay distinct
   from each other on the dark lab background and to make the event chips pop.
   Existing people keep whatever color they already have; this just changes the
   swatches offered when adding or editing someone. */
export const PERSON_ACCENTS: string[] = [
  '#35e0ff', // cyan
  '#ff5db1', // hot pink
  '#9cff57', // lime
  '#ffbe3d', // gold
  '#c061ff', // magenta
  '#ff6b4a', // coral
  '#38e8a0', // emerald
  '#5b8cff', // blue
  '#ff4d6d', // red
  '#2ad4c8', // teal
  '#b16bff', // violet
  '#f5f06a' // electric yellow
]

function toRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '').trim()
  if (h.length === 3)
    h = h
      .split('')
      .map((c) => c + c)
      .join('')
  const n = parseInt(h, 16)
  if (Number.isNaN(n)) return [53, 224, 255]
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const rgba = (hex: string, a: number): string => {
  const [r, g, b] = toRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${a})`
}

const mq = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)') : null
const reduceMotion = (): boolean => !!mq?.matches

/* Stable 0..1 value from a seed string. Used to desync the per-chip animations
   (a negative animation-delay offsets each chip's phase) so a wall of events
   shimmers organically instead of pulsing in lockstep. */
function seedPhase(seed: string | undefined): number {
  if (!seed) return 0
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0
  return (h >>> 0) / 0xffffffff
}

export interface ChipTreatment {
  style: CSSProperties
  textColor: string
  timeColor: string
}

/* The effects are alive: scanline slowly scans (background-position), edge
   breathes its glow (box-shadow), hologram flickers (opacity). Each animation
   rides in the returned `style` and references @keyframes defined in global.css,
   so no call site has to opt in. Solid stays still. Honors reduced-motion. */
export function chipTreatment(
  color: string,
  style: AccentStyle = 'outline',
  allDay = false,
  seed?: string
): ChipTreatment {
  const animate = !reduceMotion() && style !== 'solid'
  const phase = seedPhase(seed)
  // negative delay, so each chip starts mid-cycle at its own phase
  const anim = (name: string, dur: number): CSSProperties =>
    animate ? { animation: `${name} ${dur.toFixed(2)}s linear ${(-phase * dur).toFixed(2)}s infinite` } : {}
  const animEase = (name: string, dur: number): CSSProperties =>
    animate ? { animation: `${name} ${dur.toFixed(2)}s ease-in-out ${(-phase * dur).toFixed(2)}s infinite` } : {}

  switch (style) {
    case 'solid':
      return {
        style: { backgroundColor: color, boxShadow: `0 0 12px ${rgba(color, 0.45)}` },
        textColor: textOn(color),
        timeColor: textOn(color)
      }
    case 'edge':
      return {
        style: {
          backgroundColor: rgba(color, 0.1),
          borderLeft: `3px solid ${color}`,
          boxShadow: `inset 0 0 16px ${rgba(color, 0.14)}, 0 0 10px ${rgba(color, 0.16)}`,
          // keyframes interpolate between these two glow levels
          ['--acc-a' as string]: rgba(color, 0.1),
          ['--acc-b' as string]: rgba(color, 0.32),
          ...animEase('osl-edge', 2.2 + phase * 1.0)
        } as CSSProperties,
        textColor: 'var(--color-ink)',
        timeColor: color
      }
    case 'scanline':
      return {
        style: {
          backgroundColor: rgba(color, 0.08),
          border: `1px solid ${rgba(color, 0.5)}`,
          backgroundImage: `repeating-linear-gradient(0deg, ${rgba(color, 0.12)} 0, ${rgba(color, 0.12)} 1px, transparent 1px, transparent 4px)`,
          boxShadow: `0 0 10px ${rgba(color, 0.2)}`,
          ...anim('osl-scan', 2.4)
        },
        textColor: 'var(--color-ink)',
        timeColor: color
      }
    case 'outline':
    default:
      return {
        style: {
          backgroundColor: allDay ? rgba(color, 0.1) : rgba(color, 0.045),
          border: `1px solid ${rgba(color, 0.6)}`,
          boxShadow: `0 0 9px ${rgba(color, 0.2)}, inset 0 0 8px ${rgba(color, 0.07)}`,
          ...anim('osl-flicker', 12 + phase * 5)
        },
        textColor: 'var(--color-ink)',
        timeColor: color
      }
  }
}
