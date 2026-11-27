import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { onBurst, type BurstEvent } from '../../lib/burst'

/* The chore-completion showpiece. A single full-screen WebGL overlay (one GL
   context, pointer-events-none) that detonates a GPU particle burst at a screen
   point in the kid's color: ~200 additive glowing particles with real depth, an
   expanding shockwave ring, and a core flash. Emitters are pooled and the RAF
   loop idles when nothing is firing, so it costs nothing at rest. The whole
   coordinate space is chosen so 1 world unit == 1 pixel on the z=0 plane, which
   makes placing a burst at clientX/clientY trivial. */

const POOL = 6
const PARTICLES = 200
const LIFE = 1.05 // seconds
const FOV = 50
const GRAVITY = 520 // px/s^2, gentle downward arc
const SPREAD = 190 // px, how far particles fly

const reduced = (): boolean =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

const easeOut = (p: number): number => 1 - Math.pow(1 - p, 3)

function flashTexture(): THREE.Texture {
  const s = 64
  const c = document.createElement('canvas')
  c.width = c.height = s
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.3, 'rgba(255,255,255,0.7)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, s, s)
  const tex = new THREE.CanvasTexture(c)
  tex.needsUpdate = true
  return tex
}

const vertexShader = `
  attribute float aSize;
  uniform float uTime;
  uniform float uDuration;
  uniform float uGravity;
  uniform float uDepthRef;
  uniform float uDpr;
  varying float vAlpha;
  void main() {
    float t = uTime;
    float life = clamp(t / uDuration, 0.0, 1.0);
    // 'position' is reused as per-particle velocity (px/s)
    vec3 pos = position * t + vec3(0.0, -0.5 * uGravity * t * t, 0.0);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    float fade = 1.0 - life;
    gl_PointSize = aSize * uDpr * (0.4 + 0.6 * fade) * (uDepthRef / max(-mv.z, 0.001));
    vAlpha = fade * fade;
  }
`

const fragmentShader = `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(uColor, a * vAlpha);
  }
`

interface Emitter {
  group: THREE.Group
  points: THREE.Points
  mat: THREE.ShaderMaterial
  vel: THREE.BufferAttribute
  size: THREE.BufferAttribute
  ring: THREE.Mesh
  ringMat: THREE.MeshBasicMaterial
  flash: THREE.Sprite
  flashMat: THREE.SpriteMaterial
  start: number
  active: boolean
}

export function BurstStage() {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      // let three create its own canvas each mount — StrictMode remounts the
      // effect in dev, and reusing one canvas's context across mounts renders
      // nothing on the second pass
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    } catch (err) {
      console.error('[burst] WebGL init failed', err) // TEMP debug
      return // no WebGL — the dashboard just goes without the burst
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    renderer.setPixelRatio(dpr)
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 100000)
    const flashTex = flashTexture()

    // camera distance so that 1 world unit == 1 px on the z=0 plane
    const halfTan = Math.tan((FOV * Math.PI) / 180 / 2)
    let depthRef = 1000
    const resize = (): void => {
      const w = window.innerWidth
      const h = window.innerHeight
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      depthRef = h / (2 * halfTan)
      camera.position.set(0, 0, depthRef)
      camera.lookAt(0, 0, 0)
      camera.updateProjectionMatrix()
      for (const e of pool) e.mat.uniforms.uDepthRef.value = depthRef
    }

    const makeEmitter = (): Emitter => {
      const geo = new THREE.BufferGeometry()
      const vel = new THREE.BufferAttribute(new Float32Array(PARTICLES * 3), 3)
      const size = new THREE.BufferAttribute(new Float32Array(PARTICLES), 1)
      geo.setAttribute('position', vel) // reused as velocity in the shader
      geo.setAttribute('aSize', size)
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uDuration: { value: LIFE },
          uGravity: { value: GRAVITY },
          uColor: { value: new THREE.Color('#35e0ff') },
          uDepthRef: { value: depthRef },
          uDpr: { value: dpr }
        },
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
      const points = new THREE.Points(geo, mat)
      points.frustumCulled = false

      const ringMat = new THREE.MeshBasicMaterial({
        color: '#35e0ff',
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      })
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 56), ringMat)

      const flashMat = new THREE.SpriteMaterial({
        map: flashTex,
        color: '#ffffff',
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
      const flash = new THREE.Sprite(flashMat)

      const group = new THREE.Group()
      group.add(points, ring, flash)
      group.visible = false
      scene.add(group)
      return { group, points, mat, vel, size, ring, ringMat, flash, flashMat, start: 0, active: false }
    }

    const pool: Emitter[] = Array.from({ length: POOL }, makeEmitter)
    resize()
    window.addEventListener('resize', resize)

    let raf = 0
    const loop = (): void => {
      const now = performance.now()
      let any = false
      for (const e of pool) {
        if (!e.active) continue
        const t = (now - e.start) / 1000
        if (t >= LIFE) {
          e.active = false
          e.group.visible = false
          continue
        }
        any = true
        const p = t / LIFE
        e.mat.uniforms.uTime.value = t
        // shockwave ring
        const r = 14 + easeOut(p) * SPREAD * 1.5
        e.ring.scale.set(r, r, 1)
        e.ringMat.opacity = Math.pow(1 - p, 1.5) * 0.55
        // core flash — punchy, gone in the first third
        const fp = Math.min(p * 3, 1)
        const fs = 70 + fp * 90
        e.flash.scale.set(fs, fs, 1)
        e.flashMat.opacity = Math.pow(1 - fp, 2)
      }
      renderer.render(scene, camera)
      raf = any ? requestAnimationFrame(loop) : 0
    }

    const fire = (ev: BurstEvent): void => {
      console.debug('[burst] stage.fire', ev, 'reduced=', reduced()) // TEMP debug
      if (reduced()) return
      const e = pool.find((x) => !x.active) ?? pool[0]
      // client coords -> centered world (y up); 1 unit == 1 px on z=0
      e.group.position.set(ev.x - window.innerWidth / 2, window.innerHeight / 2 - ev.y, 0)
      const col = new THREE.Color(ev.color)
      e.mat.uniforms.uColor.value = col
      e.ringMat.color = col
      // randomize this burst's particle velocities + sizes
      const v = e.vel.array as Float32Array
      const s = e.size.array as Float32Array
      for (let i = 0; i < PARTICLES; i++) {
        // random direction on a sphere
        const u = Math.random() * 2 - 1
        const th = Math.random() * Math.PI * 2
        const r = Math.sqrt(1 - u * u)
        const speed = (0.35 + Math.random() * 0.65) * SPREAD
        v[i * 3] = Math.cos(th) * r * speed
        v[i * 3 + 1] = u * speed + SPREAD * 0.35 // bias upward so it fountains
        v[i * 3 + 2] = Math.sin(th) * r * speed
        s[i] = 4 + Math.random() * 11
      }
      e.vel.needsUpdate = true
      e.size.needsUpdate = true
      e.start = performance.now()
      e.active = true
      e.group.visible = true
      if (!raf) raf = requestAnimationFrame(loop)
    }

    const unsub = onBurst(fire)
    // TEMP debug: confirms the stage mounted + WebGL is live, and gives a manual
    // trigger. In the DevTools console run __burst() to fire one at screen center.
    console.debug('[burst] stage ready', { w: window.innerWidth, h: window.innerHeight, depthRef })
    ;(window as unknown as { __burst?: (c?: string) => void }).__burst = (c = '#35e0ff') =>
      fire({ x: window.innerWidth / 2, y: window.innerHeight / 2, color: c })

    return () => {
      unsub()
      delete (window as unknown as { __burst?: unknown }).__burst
      window.removeEventListener('resize', resize)
      if (raf) cancelAnimationFrame(raf)
      for (const e of pool) {
        e.points.geometry.dispose()
        e.mat.dispose()
        e.ring.geometry.dispose()
        e.ringMat.dispose()
        e.flashMat.dispose()
      }
      flashTex.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return <div ref={containerRef} aria-hidden className="pointer-events-none fixed inset-0 z-[60]" />
}
