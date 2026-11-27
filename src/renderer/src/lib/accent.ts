import type { CSSProperties } from 'react'
import { textOn } from './format'

/* One source of truth for turning an accent color + style into a chip look.
   Every event/card surface (month, week, day, agenda, home tiles, chores)
   renders through this, so the whole app matches even when layouts differ.
   Default is the holographic outline. */

export type AccentStyle = 'outline' | 'edge' | 'solid' | 'scanline'

export const ACCENT_STYLES: AccentStyle[] = ['outline', 'edge', 'solid', 'scanline']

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

export interface ChipTreatment {
  style: CSSProperties
  textColor: string
  timeColor: string
}

export function chipTreatment(color: string, style: AccentStyle = 'outline', allDay = false): ChipTreatment {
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
          boxShadow: `inset 0 0 16px ${rgba(color, 0.14)}, 0 0 10px ${rgba(color, 0.16)}`
        },
        textColor: 'var(--color-ink)',
        timeColor: color
      }
    case 'scanline':
      return {
        style: {
          backgroundColor: rgba(color, 0.08),
          border: `1px solid ${rgba(color, 0.5)}`,
          backgroundImage: `repeating-linear-gradient(0deg, ${rgba(color, 0.12)} 0, ${rgba(color, 0.12)} 1px, transparent 1px, transparent 4px)`,
          boxShadow: `0 0 10px ${rgba(color, 0.2)}`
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
          boxShadow: `0 0 9px ${rgba(color, 0.2)}, inset 0 0 8px ${rgba(color, 0.07)}`
        },
        textColor: 'var(--color-ink)',
        timeColor: color
      }
  }
}
