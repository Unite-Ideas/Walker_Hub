import * as THREE from 'three'
import type { ActiveEffect, EffectCtx } from '../types'
import { clamp01, easeInOut, easeIn, easeOut, glowTexture } from '../helpers'

const LIFE = 1.9

const lerp = (a: number, b: number, x: number): number => a + (b - a) * x
const seg = (p: number, a: number, b: number): number => clamp01((p - a) / (b - a))

/** A saucer drops in, locks a tractor beam on the card, and beams it up. */
export function ufo({ scene, rect, color, cardTexture }: EffectCtx): ActiveEffect {
  const group = new THREE.Group()
  group.position.set(rect.cx, rect.cy, 0)
  scene.add(group)

  const SR = Math.max(rect.w * 0.45, 64)
  const hover = rect.h / 2 + 210

  // saucer
  const saucer = new THREE.Group()
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(SR, 28, 16),
    new THREE.MeshBasicMaterial({ color: 0x18222f })
  )
  body.scale.set(1, 0.32, 1)
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(SR * 0.5, 20, 12),
    new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.85 })
  )
  dome.scale.set(1, 0.8, 1)
  dome.position.y = SR * 0.16
  const rim = new THREE.Mesh(
    new THREE.RingGeometry(SR * 0.92, SR * 1.05, 40),
    new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
  )
  rim.rotation.x = Math.PI / 2
  const underglow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  )
  underglow.scale.set(SR * 1.6, SR * 0.9, 1)
  underglow.position.y = -SR * 0.25
  saucer.add(body, dome, rim, underglow)
  group.add(saucer)

  // tractor beam (open cone, point up at saucer, wide at card)
  const beamMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 32, 1, true), beamMat)
  group.add(beam)

  // card
  const cardMat = new THREE.MeshBasicMaterial({ map: cardTexture, transparent: true, side: THREE.DoubleSide })
  const card = new THREE.Mesh(new THREE.PlaneGeometry(rect.w, rect.h), cardMat)
  group.add(card)

  // pop flash
  const flashMat = new THREE.SpriteMaterial({
    map: glowTexture(),
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })
  const flash = new THREE.Sprite(flashMat)
  group.add(flash)

  return {
    update(t) {
      if (t >= LIFE) return false
      const p = t / LIFE

      const descend = easeOut(seg(p, 0, 0.22))
      const exit = easeIn(seg(p, 0.82, 1))
      const saucerY = hover + 320 * (1 - descend) + 820 * exit
      saucer.position.y = saucerY
      rim.rotation.z += 0.08

      const lift = easeInOut(seg(p, 0.35, 0.78))
      const shrink = seg(p, 0.76, 0.9)
      const cardY = lerp(0, hover * 0.8, lift)
      const scale = Math.max(0, lerp(1, 0.12, lift) * (1 - shrink))
      card.position.y = cardY
      card.scale.set(scale, scale, scale)
      card.rotation.y = lift * 11
      cardMat.opacity = 1 - seg(p, 0.8, 0.9)

      // beam spans saucer underside to card
      const saucerBottom = saucerY - SR * 0.3
      const bh = Math.max(1, saucerBottom - cardY)
      beam.position.y = (saucerBottom + cardY) / 2
      beam.scale.set(rect.w * 0.62, bh, rect.w * 0.62)
      const beamOn = seg(p, 0.12, 0.3) * (1 - seg(p, 0.82, 0.96))
      beamMat.opacity = 0.45 * beamOn * (0.82 + 0.18 * Math.sin(t * 22))

      const fp = seg(p, 0.74, 0.92)
      flash.position.y = saucerBottom
      flash.scale.setScalar(20 + 150 * fp)
      flashMat.opacity = Math.sin(Math.PI * fp) * 0.9

      return true
    },
    dispose() {
      scene.remove(group)
      for (const mesh of [body, dome, rim, beam, card]) {
        mesh.geometry.dispose()
        ;(mesh.material as THREE.Material).dispose()
      }
      // sprites share a global geometry — only dispose their materials
      ;(underglow.material as THREE.Material).dispose()
      flashMat.dispose()
    }
  }
}
