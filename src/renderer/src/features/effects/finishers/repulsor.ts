import * as THREE from 'three'
import type { ActiveEffect, EffectCtx } from '../types'
import { easeOut, glowTexture, makeSparkPoints, randDir } from '../helpers'

const LIFE = 1.05
const COUNT = 170
const SPREAD = 190

/** A repulsor detonation: additive particles + shockwave ring + core flash. */
export function repulsor({ scene, rect, color }: EffectCtx): ActiveEffect {
  const group = new THREE.Group()
  group.position.set(rect.cx, rect.cy, 0)
  scene.add(group)

  const pts = makeSparkPoints(COUNT, color, 10)
  const pos = pts.geometry.attributes.position as THREE.BufferAttribute
  const vel = new Float32Array(COUNT * 3)
  const d = new THREE.Vector3()
  for (let i = 0; i < COUNT; i++) {
    randDir(d)
    const speed = (0.35 + Math.random() * 0.65) * SPREAD
    vel[i * 3] = d.x * speed
    vel[i * 3 + 1] = d.y * speed + SPREAD * 0.3
    vel[i * 3 + 2] = d.z * speed
  }
  group.add(pts)

  const ringMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  })
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 56), ringMat)
  group.add(ring)

  const flashMat = new THREE.SpriteMaterial({
    map: glowTexture(),
    color: 0xffffff,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })
  const flash = new THREE.Sprite(flashMat)
  group.add(flash)

  return {
    update(t) {
      if (t >= LIFE) return false
      const p = t / LIFE
      const arr = pos.array as Float32Array
      for (let i = 0; i < COUNT; i++) {
        arr[i * 3] = vel[i * 3] * t
        arr[i * 3 + 1] = vel[i * 3 + 1] * t - 0.5 * 520 * t * t
        arr[i * 3 + 2] = vel[i * 3 + 2] * t
      }
      pos.needsUpdate = true
      ;(pts.material as THREE.PointsMaterial).opacity = 1 - p
      const r = 14 + easeOut(p) * SPREAD * 1.5
      ring.scale.set(r, r, 1)
      ringMat.opacity = Math.pow(1 - p, 1.5) * 0.55
      const fp = Math.min(p * 3, 1)
      const fs = 70 + fp * 90
      flash.scale.set(fs, fs, 1)
      flashMat.opacity = Math.pow(1 - fp, 2)
      return true
    },
    dispose() {
      scene.remove(group)
      pts.geometry.dispose()
      ;(pts.material as THREE.Material).dispose()
      ring.geometry.dispose()
      ringMat.dispose()
      flashMat.dispose()
    }
  }
}
