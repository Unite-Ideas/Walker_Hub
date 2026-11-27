import { useEffect, useRef } from 'react'

/* HUD chrome: an animated reticle-field that sits behind the whole app, and a
   small arc-reactor for the header. Both are pure canvas, decorative, and
   pointer-events:none, so they never interfere with the UI. Ours (renderer). */

const CY = '#35e0ff'
const GOLD = '#ffbe3d'
const reduceMotion = (): boolean =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Full-screen animated reticle field behind everything (z-index: -1). */
export function HudBackground() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current
    const cx = cv?.getContext('2d')
    if (!cv || !cx) return
    let raf = 0
    let w = 0
    let h = 0
    const dots: { x: number; y: number; s: number; v: number }[] = []

    const resize = (): void => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      cv.width = Math.floor(w * dpr)
      cv.height = Math.floor(h * dpr)
      cx.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (dots.length === 0) {
        for (let i = 0; i < 60; i++) {
          dots.push({
            x: Math.random() * w,
            y: Math.random() * h,
            s: Math.random() * 1.8 + 0.6,
            v: Math.random() * 0.8 + 0.4
          })
        }
      }
    }
    resize()
    window.addEventListener('resize', resize)

    const frame = (t: number): void => {
      cx.clearRect(0, 0, w, h)
      // faint grid
      cx.strokeStyle = 'rgba(53,224,255,0.05)'
      cx.lineWidth = 1
      const g = 64
      for (let x = 0; x < w; x += g) {
        cx.beginPath()
        cx.moveTo(x, 0)
        cx.lineTo(x, h)
        cx.stroke()
      }
      for (let y = 0; y < h; y += g) {
        cx.beginPath()
        cx.moveTo(0, y)
        cx.lineTo(w, y)
        cx.stroke()
      }
      // sweeping scan line (clear vertical motion)
      const sy = ((t / 8) % (h + 160)) - 80
      const grad = cx.createLinearGradient(0, sy - 70, 0, sy + 70)
      grad.addColorStop(0, 'rgba(53,224,255,0)')
      grad.addColorStop(0.5, 'rgba(53,224,255,0.09)')
      grad.addColorStop(1, 'rgba(53,224,255,0)')
      cx.fillStyle = grad
      cx.fillRect(0, sy - 70, w, 140)

      // orbiting corner reticle (bottom-right)
      const ox = w - 150
      const oy = h - 140
      cx.save()
      cx.translate(ox, oy)
      cx.strokeStyle = 'rgba(53,224,255,0.28)'
      cx.lineWidth = 2
      cx.beginPath()
      cx.arc(0, 0, 76, t / 1100, t / 1100 + 5)
      cx.stroke()
      cx.beginPath()
      cx.arc(0, 0, 56, -t / 850, -t / 850 + 3.6)
      cx.stroke()
      cx.strokeStyle = 'rgba(255,190,61,0.22)'
      cx.beginPath()
      cx.arc(0, 0, 94, t / 1400, t / 1400 + 2.2)
      cx.stroke()
      cx.restore()
      // drifting particles
      cx.fillStyle = 'rgba(53,224,255,0.6)'
      cx.globalAlpha = 0.6
      for (const d of dots) {
        d.y -= d.v
        if (d.y < -4) d.y = h + 4
        cx.beginPath()
        cx.arc(d.x, d.y, d.s, 0, Math.PI * 2)
        cx.fill()
      }
      cx.globalAlpha = 1
      raf = requestAnimationFrame(frame)
    }

    if (reduceMotion()) frame(0)
    else raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={ref}
      aria-hidden
      style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', zIndex: -1, pointerEvents: 'none' }}
    />
  )
}

/** Small animated arc-reactor for the header. */
export function ArcReactor({ size = 54 }: { size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current
    const cx = cv?.getContext('2d')
    if (!cv || !cx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    cv.width = size * dpr
    cv.height = size * dpr
    cx.scale(dpr, dpr)
    let raf = 0
    const c = size / 2
    const k = size / 64

    const draw = (t: number): void => {
      cx.clearRect(0, 0, size, size)
      cx.save()
      cx.translate(c, c)
      cx.strokeStyle = CY
      cx.fillStyle = CY
      cx.shadowBlur = 12
      cx.shadowColor = CY
      cx.globalAlpha = 0.9
      cx.lineWidth = 2.5 * k
      cx.beginPath()
      cx.arc(0, 0, 13 * k, 0, Math.PI * 2)
      cx.stroke()
      cx.globalAlpha = 0.5
      cx.beginPath()
      cx.arc(0, 0, 7 * k, 0, Math.PI * 2)
      cx.fill()
      cx.globalAlpha = 0.85
      cx.lineWidth = 3.5 * k
      for (let i = 0; i < 8; i++) {
        const a = t / 1120 + (i / 8) * Math.PI * 2
        cx.beginPath()
        cx.moveTo(Math.cos(a) * 19 * k, Math.sin(a) * 19 * k)
        cx.lineTo(Math.cos(a) * 30 * k, Math.sin(a) * 30 * k)
        cx.stroke()
      }
      cx.globalAlpha = 0.6
      cx.lineWidth = 2 * k
      cx.beginPath()
      cx.arc(0, 0, 27 * k, -t / 2800, -t / 2800 + 4.2)
      cx.stroke()
      cx.strokeStyle = GOLD
      cx.shadowColor = GOLD
      cx.beginPath()
      cx.arc(0, 0, 30 * k, t / 2000, t / 2000 + 2.5)
      cx.stroke()
      cx.restore()
      raf = requestAnimationFrame(draw)
    }

    if (reduceMotion()) draw(0)
    else raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [size])

  return <canvas ref={ref} aria-hidden className="shrink-0" style={{ width: size, height: size }} />
}
