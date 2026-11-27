import * as THREE from 'three'
import type { ActiveEffect, EffectCtx } from '../types'
import { clamp01, easeOut, glowTexture, makeSparkPoints, randDir } from '../helpers'

const LIFE = 1.4
const DEBRIS = 70

const lerp = (a: number, b: number, x: number): number => a + (b - a) * x
const seg = (p: number, a: number, b: number): number => clamp01((p - a) / (b - a))

/** A reticle locks on, charges, then an orbital beam slams down and vaporizes it. */
export function orbital({ scene, rect, color, cardTexture }: EffectCtx): ActiveEffect {
  const group = new THREE.Group()
  group.position.set(rect.cx, rect.cy, 0)
  scene.add(group)

  const cardMat = new THREE.MeshBasicMaterial({ map: cardTexture, transparent: true, side: THREE.DoubleSide })
  const card = new THREE.Mesh(new THREE.PlaneGeometry(rect.w, rect.h), cardMat)
  group.add(card)

  const R = Math.max(rect.w, rect.h) * 0.7
  const addMat = (): THREE.MeshBasicMaterial =>
    new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  const reticle = new THREE.Group()
  const ring1 = new THREE.Mesh(new THREE.RingGeometry(R * 0.92, R, 48), addMat())
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(R * 0.5, R * 0.56, 40), addMat())
  const barH = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.1, 2), addMat())
  const barV = new THREE.Mesh(new THREE.PlaneGeometry(2, R * 2.1), addMat())
  reticle.add(ring1, ring2, barH, barV)
  reticle.position.z = 2
  group.add(reticle)

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true), beamMat)
  const beamTop = window.innerHeight / 2 - rect.cy + 140
  const beamBottom = -rect.h
  beam.position.y = (beamTop + beamBottom) / 2
  beam.scale.set(1, beamTop - beamBottom, 1)
  beam.position.z = 1
  group.add(beam)

  const flashMat = new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
  const flash = new THREE.Sprite(flashMat)
  flash.position.z = 3
  group.add(flash)

  const shockMat = addMat()
  const shock = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 48), shockMat)
  shock.position.z = 1
  group.add(shock)

  const debris = makeSparkPoints(DEBRIS, color, 8)
  const dpos = debris.geometry.attributes.position as THREE.BufferAttribute
  const darr = dpos.array as Float32Array
  const dvel = new Float32Array(DEBRIS * 3)
  const d = new THREE.Vector3()
  for (let i = 0; i < DEBRIS; i++) {
    randDir(d)
    const s = 120 + Math.random() * 220
    dvel[i * 3] = d.x * s
    dvel[i * 3 + 1] = Math.abs(d.y) * s * 0.6 + 60
    dvel[i * 3 + 2] = d.z * s
  }
  group.add(debris)

  return {
    update(t) {
      if (t >= LIFE) return false
      const p = t / LIFE

      const lock = easeOut(seg(p, 0, 0.4))
      const rScale = lerp(2.3, 1, lock)
      reticle.scale.setScalar(rScale)
      reticle.rotation.z += 0.05
      const retOpacity = (0.4 + 0.6 * lock) * (1 - seg(p, 0.5, 0.72))
      for (const m of [ring1, ring2, barH, barV]) (m.material as THREE.MeshBasicMaterial).opacity = retOpacity

      const strike = seg(p, 0.4, 0.52)
      const bw = lerp(rect.w * 0.03, rect.w * 0.16, easeOut(strike))
      beam.scale.set(bw, beamTop - beamBottom, bw)
      beamMat.opacity = (p > 0.4 ? 1 : 0) * (1 - seg(p, 0.52, 0.82)) * 0.85

      cardMat.opacity = 1 - seg(p, 0.42, 0.54)

      const fp = seg(p, 0.42, 0.62)
      flash.scale.setScalar(30 + 170 * fp)
      flashMat.opacity = Math.sin(Math.PI * fp) * 0.95

      const sw = seg(p, 0.44, 0.95)
      shock.scale.setScalar(Math.max(0.001, 20 + easeOut(sw) * rect.w * 1.4))
      shockMat.opacity = Math.pow(1 - sw, 1.5) * 0.7

      const dt = Math.max(0, t - 0.46)
      for (let i = 0; i < DEBRIS; i++) {
        darr[i * 3] = dvel[i * 3] * dt
        darr[i * 3 + 1] = dvel[i * 3 + 1] * dt - 0.5 * 700 * dt * dt
        darr[i * 3 + 2] = dvel[i * 3 + 2] * dt
      }
      dpos.needsUpdate = true
      ;(debris.material as THREE.PointsMaterial).opacity = p < 0.46 ? 0 : 1 - seg(p, 0.6, 1)

      return true
    },
    dispose() {
      scene.remove(group)
      for (const mesh of [card, ring1, ring2, barH, barV, beam, shock]) {
        mesh.geometry.dispose()
        ;(mesh.material as THREE.Material).dispose()
      }
      debris.geometry.dispose()
      ;(debris.material as THREE.Material).dispose()
      flashMat.dispose()
    }
  }
}
