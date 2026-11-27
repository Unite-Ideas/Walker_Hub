import * as THREE from 'three'
import type { ActiveEffect, EffectCtx } from '../types'
import { clamp01, rand } from '../helpers'

const COLS = 6
const ROWS = 4
const LIFE = 1.25
const GRAVITY = 900

interface Shard {
  mesh: THREE.Mesh
  bx: number
  by: number
  vx: number
  vy: number
  vz: number
  rx: number
  ry: number
  rz: number
}

/** The card bursts into a grid of textured shards that tumble off and fall. */
export function shatter({ scene, rect, cardTexture }: EffectCtx): ActiveEffect {
  const group = new THREE.Group()
  group.position.set(rect.cx, rect.cy, 0)
  scene.add(group)

  const cw = rect.w / COLS
  const ch = rect.h / ROWS
  const shards: Shard[] = []
  const mats: THREE.Material[] = []

  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      const geo = new THREE.PlaneGeometry(cw, ch)
      const uL = i / COLS
      const uR = (i + 1) / COLS
      const vT = 1 - j / ROWS
      const vB = 1 - (j + 1) / ROWS
      ;(geo.attributes.uv.array as Float32Array).set([uL, vT, uR, vT, uL, vB, uR, vB])
      geo.attributes.uv.needsUpdate = true
      const mat = new THREE.MeshBasicMaterial({ map: cardTexture, transparent: true, side: THREE.DoubleSide })
      mats.push(mat)
      const mesh = new THREE.Mesh(geo, mat)
      const bx = -rect.w / 2 + (i + 0.5) * cw
      const by = rect.h / 2 - (j + 0.5) * ch
      mesh.position.set(bx, by, 0)
      group.add(mesh)
      const dx = bx / (rect.w / 2)
      const dy = by / (rect.h / 2)
      shards.push({
        mesh,
        bx,
        by,
        vx: dx * rand(60, 150) + rand(-40, 40),
        vy: dy * rand(40, 120) + rand(80, 220),
        vz: rand(-120, 120),
        rx: rand(-6, 6),
        ry: rand(-6, 6),
        rz: rand(-6, 6)
      })
    }
  }

  return {
    update(t) {
      if (t >= LIFE) return false
      const fade = clamp01(1 - (t - 0.15) / (LIFE - 0.15))
      for (const s of shards) {
        s.mesh.position.set(s.bx + s.vx * t, s.by + s.vy * t - 0.5 * GRAVITY * t * t, s.vz * t)
        s.mesh.rotation.set(s.rx * t, s.ry * t, s.rz * t)
        ;(s.mesh.material as THREE.MeshBasicMaterial).opacity = fade
      }
      return true
    },
    dispose() {
      scene.remove(group)
      for (const s of shards) s.mesh.geometry.dispose()
      for (const m of mats) m.dispose()
    }
  }
}
