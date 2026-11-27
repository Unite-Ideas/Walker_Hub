import * as THREE from 'three'
import type { ActiveEffect, EffectCtx } from '../types'
import { clamp01, makeSparkPoints, rand } from '../helpers'

const LIFE = 1.35
const COUNT = 340

/** The card disintegrates into embers that peel up off its face and wink out. */
export function ash({ scene, rect, color, cardTexture }: EffectCtx): ActiveEffect {
  const group = new THREE.Group()
  group.position.set(rect.cx, rect.cy, 0)
  scene.add(group)

  const cardMat = new THREE.MeshBasicMaterial({ map: cardTexture, transparent: true, side: THREE.DoubleSide })
  const card = new THREE.Mesh(new THREE.PlaneGeometry(rect.w, rect.h), cardMat)
  group.add(card)

  const embers = makeSparkPoints(COUNT, color, 7)
  embers.position.z = 1
  const pos = embers.geometry.attributes.position as THREE.BufferAttribute
  const arr = pos.array as Float32Array
  const base = new Float32Array(COUNT * 2)
  const vel = new Float32Array(COUNT * 2)
  const birth = new Float32Array(COUNT)
  const phase = new Float32Array(COUNT)
  for (let i = 0; i < COUNT; i++) {
    const bx = rand(-rect.w / 2, rect.w / 2)
    const by = rand(-rect.h / 2, rect.h / 2)
    base[i * 2] = bx
    base[i * 2 + 1] = by
    vel[i * 2] = rand(-14, 14)
    vel[i * 2 + 1] = rand(55, 130)
    birth[i] = (bx + rect.w / 2) / rect.w // dissolve sweeps left -> right
    phase[i] = rand(0, Math.PI * 2)
    arr[i * 3] = bx
    arr[i * 3 + 1] = by
    arr[i * 3 + 2] = 0
  }
  group.add(embers)

  return {
    update(t) {
      if (t >= LIFE) return false
      const p = t / LIFE
      cardMat.opacity = clamp01(1 - p / 0.6)
      for (let i = 0; i < COUNT; i++) {
        const lt = Math.max(0, t - birth[i] * 0.5)
        arr[i * 3] = base[i * 2] + vel[i * 2] * lt + Math.sin(t * 5 + phase[i]) * 6 * lt
        arr[i * 3 + 1] = base[i * 2 + 1] + vel[i * 2 + 1] * lt
      }
      pos.needsUpdate = true
      ;(embers.material as THREE.PointsMaterial).opacity = clamp01(1 - (p - 0.35) / 0.65)
      return true
    },
    dispose() {
      scene.remove(group)
      card.geometry.dispose()
      cardMat.dispose()
      embers.geometry.dispose()
      ;(embers.material as THREE.Material).dispose()
    }
  }
}
