import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { FINISHERS, randomFinisher, type FinisherType } from '../lib/effects'

/* Which finisher plays when a chore is completed. Renderer-side (localStorage):
   a global mode (random, or each person's signature move) plus a rare "crit"
   that occasionally upgrades to one of the dramatic finishers. */

const BIG: FinisherType[] = ['ufo', 'blackhole', 'orbital', 'warp', 'chomp']

interface FinisherState {
  mode: 'random' | 'signature'
  byPerson: Record<string, FinisherType>
  crit: boolean
  setMode(m: 'random' | 'signature'): void
  setForPerson(id: string, t: FinisherType): void
  setCrit(b: boolean): void
}

export const useFinisher = create<FinisherState>()(
  persist(
    (set) => ({
      mode: 'random',
      byPerson: {},
      crit: true,
      setMode: (mode) => set({ mode }),
      setForPerson: (id, t) => set((s) => ({ byPerson: { ...s.byPerson, [id]: t } })),
      setCrit: (crit) => set({ crit })
    }),
    {
      name: 'osl-finishers',
      onRehydrateStorage: () => (st) => {
        if (!st) return
        if (st.mode !== 'random' && st.mode !== 'signature') st.mode = 'random'
        for (const [k, v] of Object.entries(st.byPerson)) if (!FINISHERS.includes(v)) delete st.byPerson[k]
      }
    }
  )
)

/** Choose the finisher for a completing chore. Read at click time (not a hook). */
export function pickFinisher(personId: string): FinisherType {
  const s = useFinisher.getState()
  if (s.crit && Math.random() < 1 / 12) return BIG[Math.floor(Math.random() * BIG.length)]
  if (s.mode === 'signature') return s.byPerson[personId] ?? randomFinisher()
  return randomFinisher()
}
