import * as THREE from 'three'
import type { ActiveEffect, EffectCtx } from '../types'
import { clamp01, easeIn, easeOut, makeSparkPoints, rand } from '../helpers'

const LIFE = 1.3
const COUNT = 440

/** The card pixelates and spirals into a dark singularity, then implodes. */
export function blackhole({ scene, rect, color, cardTexture }: EffectCtx): ActiveEffect {
  const group = new THREE.Group()
  group.position.set(rect.cx, rect.cy, 0)
  scene.add(group)

  const cardMat = new THREE.MeshBasicMaterial({ map: cardTexture, transparent: true, side: THREE.DoubleSide })
  const card = new THREE.Mesh(new THREE.PlaneGeometry(rect.w, rect.h), cardMat)
  group.add(card)

  const pts = makeSparkPoints(COUNT, color, 8)
  pts.position.z = 1
  const pos = pts.geometry.attributes.position as THREE.BufferAttribute
  const arr = pos.array as Float32Array
  const r0 = new Float32Array(COUNT)
  const a0 = new Float32Array(COUNT)
  for (let i = 0; i < COUNT; i++) {
    const x = rand(-rect.w / 2, rect.w / 2)
    const y = rand(-rect.h / 2, rect.h / 2)
    r0[i] = Math.hypot(x, y)
    a0[i] = Math.atan2(y, x)
    arr[i * 3] = x
    arr[i * 3 + 1] = y
    arr[i * 3 + 2] = 0
  }
  group.add(pts)

  const discMat = new THREE.MeshBasicMaterial({ color: 0x05070e, transparent: true })
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 40), discMat)
  disc.position.z = 2
  group.add(disc)

  const ringMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 48), ringMat)
  ring.position.z = 3
  group.add(ring)

  const discR = Math.min(rect.w, rect.h) * 0.45

  return {
    update(t) {
      if (t >= LIFE) return false
      const p = t / LIFE
      cardMat.opacity = clamp01(1 - p / 0.22)

      const sp = easeIn(clamp01(p / 0.88))
      for (let i = 0; i < COUNT; i++) {
        const r = r0[i] * (1 - sp)
        const ang = a0[i] + sp * 7 + p
        arr[i * 3] = Math.cos(ang) * r
        arr[i * 3 + 1] = Math.sin(ang) * r
      }
      pos.needsUpdate = true
      ;(pts.material as THREE.PointsMaterial).opacity = 1 - clamp01((p - 0.7) / 0.3)

      const grow = easeOut(clamp01(p / 0.6))
      const implode = clamp01((p - 0.85) / 0.15)
      const ds = Math.max(0.001, discR * grow * (1 - implode))
      disc.scale.setScalar(ds)
      discMat.opacity = clamp01(1 - implode)

      const rr = discR * (0.4 + implode * 3)
      ring.scale.setScalar(Math.max(0.001, rr))
      ringMat.opacity = Math.sin(Math.PI * implode) * 0.9

      return true
    },
    dispose() {
      scene.remove(group)
      card.geometry.dispose()
      cardMat.dispose()
      pts.geometry.dispose()
      ;(pts.material as THREE.Material).dispose()
      disc.geometry.dispose()
      discMat.dispose()
      ring.geometry.dispose()
      ringMat.dispose()
    }
  }
}
