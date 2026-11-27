import * as THREE from 'three'
import type { ActiveEffect, EffectCtx } from '../types'
import { clamp01, easeIn, easeOut, makeSparkPoints, randDir } from '../helpers'

const LIFE = 1.15
const TEETH = 7
const DEBRIS = 60

const lerp = (a: number, b: number, x: number): number => a + (b - a) * x
const seg = (p: number, a: number, b: number): number => clamp01((p - a) / (b - a))

/** Two rows of teeth snap shut over the card and crush it. */
export function chomp({ scene, rect, color, cardTexture }: EffectCtx): ActiveEffect {
  const group = new THREE.Group()
  group.position.set(rect.cx, rect.cy, 0)
  scene.add(group)

  const cardMat = new THREE.MeshBasicMaterial({ map: cardTexture, transparent: true, side: THREE.DoubleSide })
  const card = new THREE.Mesh(new THREE.PlaneGeometry(rect.w, rect.h), cardMat)
  group.add(card)

  const toothW = (rect.w * 1.05) / TEETH
  const toothR = toothW * 0.48
  const toothH = rect.h * 0.85
  const toothMat = new THREE.MeshBasicMaterial({ color: 0xe6eef5, transparent: true })
  const gumMat = new THREE.MeshBasicMaterial({ color, transparent: true })

  const makeJaw = (down: boolean): THREE.Group => {
    const jaw = new THREE.Group()
    const gum = new THREE.Mesh(new THREE.BoxGeometry(rect.w * 1.15, toothH * 0.35, toothR * 2.2), gumMat)
    gum.position.y = down ? toothH * 0.17 : -toothH * 0.17
    jaw.add(gum)
    for (let i = 0; i < TEETH; i++) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(toothR, toothH, 10), toothMat)
      tooth.position.x = -rect.w * 0.525 + (i + 0.5) * toothW
      if (down) {
        tooth.rotation.z = Math.PI
        tooth.position.y = -toothH / 2
      } else {
        tooth.position.y = toothH / 2
      }
      jaw.add(tooth)
    }
    jaw.position.z = 2
    return jaw
  }
  const upper = makeJaw(true)
  const lower = makeJaw(false)
  group.add(upper, lower)

  const ringMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 48), ringMat)
  ring.position.z = 3
  group.add(ring)

  const debris = makeSparkPoints(DEBRIS, color, 8)
  const dpos = debris.geometry.attributes.position as THREE.BufferAttribute
  const darr = dpos.array as Float32Array
  const dvel = new Float32Array(DEBRIS * 3)
  const d = new THREE.Vector3()
  for (let i = 0; i < DEBRIS; i++) {
    randDir(d)
    const s = 120 + Math.random() * 200
    dvel[i * 3] = d.x * s
    dvel[i * 3 + 1] = d.y * s
    dvel[i * 3 + 2] = d.z * s
  }
  group.add(debris)

  const openGap = rect.h / 2 + 260
  const closedGap = rect.h / 2

  return {
    update(t) {
      if (t >= LIFE) return false
      const p = t / LIFE
      const close = easeIn(seg(p, 0, 0.32))
      const retract = easeOut(seg(p, 0.55, 1))
      const gap = lerp(openGap, closedGap, close) + retract * 180
      upper.position.y = gap
      lower.position.y = -gap
      const jawFade = 1 - seg(p, 0.7, 1)
      toothMat.opacity = jawFade
      gumMat.opacity = jawFade

      const crush = easeOut(seg(p, 0.28, 0.42))
      card.scale.y = Math.max(0.001, 1 - crush)
      cardMat.opacity = 1 - seg(p, 0.32, 0.5)

      const sw = seg(p, 0.32, 0.85)
      ring.scale.setScalar(Math.max(0.001, 20 + easeOut(sw) * rect.w * 1.1))
      ringMat.opacity = Math.pow(1 - sw, 1.5) * 0.7

      const dt = Math.max(0, t - 0.33)
      for (let i = 0; i < DEBRIS; i++) {
        darr[i * 3] = dvel[i * 3] * dt
        darr[i * 3 + 1] = dvel[i * 3 + 1] * dt - 0.5 * 650 * dt * dt
        darr[i * 3 + 2] = dvel[i * 3 + 2] * dt
      }
      dpos.needsUpdate = true
      ;(debris.material as THREE.PointsMaterial).opacity = p < 0.33 ? 0 : 1 - seg(p, 0.5, 1)

      return true
    },
    dispose() {
      scene.remove(group)
      card.geometry.dispose()
      cardMat.dispose()
      for (const jaw of [upper, lower]) jaw.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose() })
      toothMat.dispose()
      gumMat.dispose()
      ring.geometry.dispose()
      ringMat.dispose()
      debris.geometry.dispose()
      ;(debris.material as THREE.Material).dispose()
    }
  }
}
