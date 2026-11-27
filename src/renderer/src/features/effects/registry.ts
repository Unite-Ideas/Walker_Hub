import type { EffectFactory } from './types'
import type { FinisherType } from '../../lib/effects'
import { repulsor } from './finishers/repulsor'
import { shatter } from './finishers/shatter'
import { ash } from './finishers/ash'
import { ufo } from './finishers/ufo'
import { blackhole } from './finishers/blackhole'
import { orbital } from './finishers/orbital'
import { warp } from './finishers/warp'
import { chomp } from './finishers/chomp'

export const REGISTRY: Record<FinisherType, EffectFactory> = {
  repulsor,
  shatter,
  ash,
  ufo,
  blackhole,
  orbital,
  warp,
  chomp
}
