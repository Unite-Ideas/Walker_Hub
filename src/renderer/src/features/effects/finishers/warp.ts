import * as THREE from 'three'
import type { ActiveEffect, EffectCtx } from '../types'
import { clamp01, easeIn, easeOut, glowTexture } from '../helpers'

const LIFE = 1.3

const seg = (p: number, a: number, b: number): number => clamp01((p - a) / (b - a))

/** A portal tears open behind the card; the card is sucked through, then it snaps shut. */
export function warp({ scene, rect, color, cardTexture }: EffectCtx): ActiveEffect {
  const group = new THREE.Group()
  group.position.set(rect.cx, rect.cy, 0)
  scene.add(group)

  const portalR = Math.max(rect.w, rect.h) * 0.75

  const glowBack = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
  )
  glowBack.position.z = -12
  glowBack.scale.setScalar(portalR * 1.6)
  group.add(glowBack)

  const portalMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  })
  const portal = new THREE.Mesh(new THREE.TorusGeometry(1, 0.14, 16, 48), portalMat)
  portal.position.z = -10
  group.add(portal)

  const cardMat = new THREE.MeshBasicMaterial({ map: cardTexture, transparent: true, side: THREE.DoubleSide })
  const card = new THREE.Mesh(new THREE.PlaneGeometry(rect.w, rect.h), cardMat)
  group.add(card)

  const flashMat = new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
  const flash = new THREE.Sprite(flashMat)
  flash.position.z = -8
  group.add(flash)

  return {
    update(t) {
      if (t >= LIFE) return false
      const p = t / LIFE

      const open = easeOut(seg(p, 0, 0.35))
      const collapse = seg(p, 0.8, 1)
      const pScale = Math.max(0.001, portalR * open * (1 - collapse))
      portal.scale.setScalar(pScale)
      portal.rotation.z += 0.12
      portalMat.opacity = (0.5 + 0.5 * open) * (1 - 0.3 * collapse)
      glowBack.material.opacity = 0.5 * open * (1 - collapse)
      glowBack.scale.setScalar(pScale * 1.6)

      const suck = easeIn(seg(p, 0.35, 0.82))
      const s = Math.max(0, 1 - suck)
      card.scale.set(s, s, s)
      card.position.z = -suck * 60
      card.rotation.z = suck * 10
      cardMat.opacity = 1 - seg(p, 0.68, 0.84)

      const fp = seg(p, 0.82, 1)
      flash.scale.setScalar(20 + 160 * fp)
      flashMat.opacity = Math.sin(Math.PI * fp) * 0.85

      return true
    },
    dispose() {
      scene.remove(group)
      portal.geometry.dispose()
      portalMat.dispose()
      card.geometry.dispose()
      cardMat.dispose()
      ;(glowBack.material as THREE.Material).dispose()
      flashMat.dispose()
    }
  }
}
