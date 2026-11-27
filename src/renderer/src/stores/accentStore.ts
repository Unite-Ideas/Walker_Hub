import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AccentStyle } from '../lib/accent'
import { ACCENT_STYLES } from '../lib/accent'

/* Where event/chip EFFECTS live. This is ours (renderer-side), kept apart from
   the engine: a calendar's COLOR is his (persisted in the family DB via the
   calendars IPC), but the holographic TREATMENT is a display choice, so it
   rides in localStorage keyed by calendar id. One global default, with
   per-calendar overrides. Chores and other person-colored surfaces fall back
   to the default so the whole wall reads as one system. */

interface AccentState {
  /** style used by any surface with no per-calendar override (and by chores) */
  defaultStyle: AccentStyle
  /** calendarId -> style, when the family wants that calendar to differ */
  byCalendar: Record<string, AccentStyle>
  setDefault(style: AccentStyle): void
  /** pass null to clear an override and fall back to the default */
  setForCalendar(calendarId: string, style: AccentStyle | null): void
}

export const useAccent = create<AccentState>()(
  persist(
    (set) => ({
      defaultStyle: 'outline',
      byCalendar: {},
      setDefault: (style) => set({ defaultStyle: style }),
      setForCalendar: (calendarId, style) =>
        set((s) => {
          const next = { ...s.byCalendar }
          if (style === null) delete next[calendarId]
          else next[calendarId] = style
          return { byCalendar: next }
        })
    }),
    {
      name: 'osl-accents',
      // a stored value from an older or hand-edited build must never crash a render
      onRehydrateStorage: () => (state) => {
        if (!state) return
        if (!ACCENT_STYLES.includes(state.defaultStyle)) state.defaultStyle = 'outline'
        for (const [id, st] of Object.entries(state.byCalendar)) {
          if (!ACCENT_STYLES.includes(st)) delete state.byCalendar[id]
        }
      }
    }
  )
)

/** Resolve the effect for a calendar: its override, else the global default.
    Call once per component and apply the returned fn in a loop (it is a hook). */
export function useAccentResolver(): (calendarId: string) => AccentStyle {
  const defaultStyle = useAccent((s) => s.defaultStyle)
  const byCalendar = useAccent((s) => s.byCalendar)
  return (calendarId: string) => byCalendar[calendarId] ?? defaultStyle
}
