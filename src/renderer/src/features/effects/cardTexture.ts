import * as THREE from 'three'

/* Draw a stand-in of the completed chore card to a canvas, so the 3D finishers
   have something that LOOKS like the card to shatter / beam up / crush. Rendered
   by hand (not an html2canvas snapshot) so it is fast, deterministic, and needs
   no extra dependency. Matches the chore-row look: dark card, accent edge + glow,
   a filled check, the title (struck through), and a star badge. */

export interface CardFace {
  title: string
  color: string
  stars: number
  w: number
  h: number
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export function makeCardTexture(face: CardFace): THREE.CanvasTexture {
  const s = 2 // supersample for crisp text
  const W = Math.max(2, Math.round(face.w * s))
  const H = Math.max(2, Math.round(face.h * s))
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  ctx.scale(s, s)
  const w = face.w
  const h = face.h
  const pad = 2
  const r = Math.min(16, h / 3)

  // body
  ctx.save()
  roundRect(ctx, pad, pad, w - pad * 2, h - pad * 2, r)
  ctx.fillStyle = 'rgba(14,27,46,0.96)'
  ctx.fill()
  // accent edge + inner glow
  ctx.save()
  roundRect(ctx, pad, pad, w - pad * 2, h - pad * 2, r)
  ctx.clip()
  ctx.shadowColor = face.color
  ctx.shadowBlur = 18
  ctx.lineWidth = 3
  ctx.strokeStyle = face.color
  roundRect(ctx, pad + 1.5, pad + 1.5, w - pad * 2 - 3, h - pad * 2 - 3, r)
  ctx.stroke()
  ctx.restore()
  ctx.restore()

  const cy = h / 2
  // check circle
  const cr = Math.min(h * 0.34, 22)
  const ccx = pad + 10 + cr
  ctx.beginPath()
  ctx.arc(ccx, cy, cr, 0, Math.PI * 2)
  ctx.fillStyle = face.color
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(ccx - cr * 0.42, cy)
  ctx.lineTo(ccx - cr * 0.1, cy + cr * 0.4)
  ctx.lineTo(ccx + cr * 0.45, cy - cr * 0.42)
  ctx.stroke()

  // title (struck through, muted — it was just completed)
  const textX = ccx + cr + 12
  ctx.fillStyle = 'rgba(215,243,255,0.65)'
  ctx.font = `600 ${Math.round(Math.min(h * 0.32, 20))}px Rajdhani, system-ui, sans-serif`
  ctx.textBaseline = 'middle'
  const maxText = w - textX - 44
  let title = face.title
  while (title.length > 1 && ctx.measureText(title).width > maxText) title = title.slice(0, -1)
  if (title !== face.title) title = title.slice(0, -1) + '…'
  ctx.fillText(title, textX, cy)
  const tw = Math.min(ctx.measureText(title).width, maxText)
  ctx.strokeStyle = 'rgba(215,243,255,0.5)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(textX, cy)
  ctx.lineTo(textX + tw, cy)
  ctx.stroke()

  // star badge
  if (face.stars > 0) {
    ctx.fillStyle = '#ffbe3d'
    ctx.font = `800 ${Math.round(Math.min(h * 0.3, 18))}px Rajdhani, system-ui, sans-serif`
    ctx.textAlign = 'right'
    ctx.fillText(`★ ${face.stars}`, w - pad - 12, cy)
    ctx.textAlign = 'left'
  }

  const tex = new THREE.CanvasTexture(c)
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}
