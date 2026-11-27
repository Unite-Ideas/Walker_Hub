import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { onFinisher, type FinisherRequest } from '../../lib/effects'
import type { ActiveEffect, EffectCtx } from './types'
import { makeCardTexture } from './cardTexture'
import { REGISTRY } from './registry'
import { repulsor } from './finishers/repulsor'

/* The shared 3D stage for chore-completion finishers. One full-screen WebGL
   overlay (its own canvas each mount — StrictMode-safe), 1 world unit == 1px on
   the z=0 plane so a card's viewport rect drops straight in. Finishers are
   pooled as short-lived effects; the RAF loop idles when none are active. */

const FOV = 50

const reduced = (): boolean =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

interface Running {
  eff: ActiveEffect
  tex: THREE.Texture
  start: number
}

export function EffectStage() {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    } catch {
      return
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    renderer.setPixelRatio(dpr)
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 100000)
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
    }
    resize()
    window.addEventListener('resize', resize)

    const running: Running[] = []
    let raf = 0

    const loop = (): void => {
      const now = performance.now()
      for (let i = running.length - 1; i >= 0; i--) {
        const r = running[i]
        const t = (now - r.start) / 1000
        let alive = false
        try {
          alive = r.eff.update(t)
        } catch (err) {
          console.error('[effects] update failed', err)
        }
        if (!alive) {
          try {
            r.eff.dispose()
          } catch {
            /* ignore */
          }
          r.tex.dispose()
          running.splice(i, 1)
        }
      }
      renderer.render(scene, camera)
      raf = running.length ? requestAnimationFrame(loop) : 0
    }

    const fire = (req: FinisherRequest): void => {
      if (reduced()) return
      const tex = makeCardTexture({ title: req.title, color: req.color, stars: req.stars, w: req.w, h: req.h })
      const ctx: EffectCtx = {
        scene,
        rect: {
          cx: req.x + req.w / 2 - window.innerWidth / 2,
          cy: window.innerHeight / 2 - (req.y + req.h / 2),
          w: req.w,
          h: req.h
        },
        color: new THREE.Color(req.color),
        cardTexture: tex,
        depthRef,
        dpr
      }
      const factory = REGISTRY[req.type] ?? repulsor
      let eff: ActiveEffect
      try {
        eff = factory(ctx)
      } catch (err) {
        console.error('[effects] factory failed', err)
        tex.dispose()
        return
      }
      running.push({ eff, tex, start: performance.now() })
      if (!raf) raf = requestAnimationFrame(loop)
    }

    const unsub = onFinisher(fire)

    return () => {
      unsub()
      window.removeEventListener('resize', resize)
      if (raf) cancelAnimationFrame(raf)
      for (const r of running) {
        try {
          r.eff.dispose()
        } catch {
          /* ignore */
        }
        r.tex.dispose()
      }
      running.length = 0
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return <div ref={containerRef} aria-hidden className="pointer-events-none fixed inset-0 z-[60]" />
}
