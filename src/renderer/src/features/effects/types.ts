import type * as THREE from 'three'

/* A finisher is a short, self-contained 3D animation played over a chore card
   when it is completed. The EffectStage gives each factory a scene, the card's
   rectangle in world space (1 unit == 1px, centered on screen), the kid's color,
   and a texture of the card face to manipulate. The returned object is ticked
   every frame until update() returns false, then disposed. */

export interface WorldRect {
  /** center x/y in world px (screen center is 0,0; +y is up) */
  cx: number
  cy: number
  w: number
  h: number
}

export interface EffectCtx {
  scene: THREE.Scene
  rect: WorldRect
  color: THREE.Color
  /** a canvas texture of the completed card face, aspect w:h */
  cardTexture: THREE.Texture
  /** camera distance; also the point-size perspective reference */
  depthRef: number
  dpr: number
}

export interface ActiveEffect {
  /** advance to elapsed seconds; return false when finished */
  update(t: number): boolean
  dispose(): void
}

export type EffectFactory = (ctx: EffectCtx) => ActiveEffect
