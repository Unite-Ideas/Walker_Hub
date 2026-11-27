import * as THREE from 'three'

export const rand = (a: number, b: number): number => a + Math.random() * (b - a)
export const easeOut = (p: number): number => 1 - Math.pow(1 - p, 3)
export const easeIn = (p: number): number => p * p * p
export const easeInOut = (p: number): number => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2)
export const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x)

/** random unit vector on a sphere */
export function randDir(out = new THREE.Vector3()): THREE.Vector3 {
  const u = Math.random() * 2 - 1
  const th = Math.random() * Math.PI * 2
  const r = Math.sqrt(1 - u * u)
  return out.set(Math.cos(th) * r, u, Math.sin(th) * r)
}

let _glow: THREE.Texture | null = null
/** soft radial sprite, shared across effects (additive particles, flashes) */
export function glowTexture(): THREE.Texture {
  if (_glow) return _glow
  const s = 64
  const c = document.createElement('canvas')
  c.width = c.height = s
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.35, 'rgba(255,255,255,0.65)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, s, s)
  _glow = new THREE.CanvasTexture(c)
  return _glow
}

/** additive glowing points helper: positions in world px, color, base size */
export function makeSparkPoints(count: number, color: THREE.Color, size = 9): THREE.Points {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
  const mat = new THREE.PointsMaterial({
    size,
    map: glowTexture(),
    color,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true
  })
  const pts = new THREE.Points(geo, mat)
  pts.frustumCulled = false
  return pts
}
