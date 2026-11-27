import type { EffectFactory } from './types'
import type { FinisherType } from '../../lib/effects'
import { repulsor } from './finishers/repulsor'
import { shatter } from './finishers/shatter'

/* Factories are added here as each finisher lands. Anything not yet wired falls
   back to the repulsor in the stage, so the app never breaks mid-build. */
export const REGISTRY: Partial<Record<FinisherType, EffectFactory>> = {
  repulsor,
  shatter
}
