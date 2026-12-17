/**
 * Soft, blotchy lens mask drawn once on a canvas and returned as a data URL for `mask-image`.
 *
 * The canvas spans ±1.35 lens radii. The edge sits at 1 radius, pushed in or out by fractal noise
 * so it ranges over roughly 0.75–1.25 radii (≈25% ragged), with a soft falloff and a finer noise
 * grain on top so it reads as a dissolve, not a cut-out.
 */

/** Must match --mask-w in index.css (2 × this). */
export const MASK_EXTENT = 1.35
const SIZE = 256

/** Deterministic hash → [0, 1). */
function hash(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

function valueNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const a = hash(xi, yi, seed)
  const b = hash(xi + 1, yi, seed)
  const c = hash(xi, yi + 1, seed)
  const d = hash(xi + 1, yi + 1, seed)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

/** Fractal noise, roughly [0, 1]. */
function fbm(x: number, y: number, seed: number, octaves = 4): number {
  let sum = 0
  let amp = 0.5
  let norm = 0
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(x, y, seed + i * 17) * amp
    norm += amp
    x *= 2.03
    y *= 2.03
    amp *= 0.5
  }
  return sum / norm
}

const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}

let cached: string | null = null

/** Draws the mask once per page load (≈ a few ms at 256²) and caches the data URL. */
export function getLensMaskUrl(seed = 7): string {
  if (cached) return cached
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas unavailable')
  const img = ctx.createImageData(SIZE, SIZE)
  const half = SIZE / 2

  for (let py = 0; py < SIZE; py++) {
    for (let px = 0; px < SIZE; px++) {
      // Position in lens radii, centre = 0.
      const x = ((px + 0.5 - half) / half) * MASK_EXTENT
      const y = ((py + 0.5 - half) / half) * MASK_EXTENT
      const dist = Math.hypot(x, y)

      // Ragged edge: large blotches move the edge ±25% of the radius.
      const edge = 1 + (fbm(x * 1.4 + 11, y * 1.4 + 5, seed) - 0.5) * 0.62
      // Fine grain so the falloff dissolves rather than fades.
      const grain = (fbm(x * 6 + 3, y * 6 + 9, seed + 101, 3) - 0.5) * 0.12
      const alpha = 1 - smoothstep(edge - 0.2, edge + 0.03, dist + grain)

      const i = (py * SIZE + px) * 4
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255
      img.data[i + 3] = Math.round(alpha * 255)
    }
  }
  ctx.putImageData(img, 0, 0)
  cached = canvas.toDataURL('image/png')
  return cached
}

export function supportsMaskImage(): boolean {
  return (
    typeof CSS !== 'undefined' &&
    (CSS.supports('mask-image', 'url("x.png")') || CSS.supports('-webkit-mask-image', 'url("x.png")'))
  )
}

/**
 * The mask's half-opacity contour as an SVG path, in lens radii around 0,0 (scale it by the radius).
 * Same noise as the mask, so a stroke along it follows the ragged edge. The fine grain is left out.
 */
export function getLensEdgePath(seed = 7, points = 144): string {
  // alpha = 0.5 halfway through the falloff: dist ≈ edge - 0.085.
  const HALF = 0.085
  let d = ''
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2
    const c = Math.cos(a)
    const s = Math.sin(a)
    // The edge depends on position, so settle the radius along this ray by a few fixed-point steps.
    let r = 1
    for (let k = 0; k < 6; k++) {
      const edge = 1 + (fbm(r * c * 1.4 + 11, r * s * 1.4 + 5, seed) - 0.5) * 0.62
      r = edge - HALF
    }
    d += `${i ? 'L' : 'M'}${(r * c).toFixed(4)} ${(r * s).toFixed(4)}`
  }
  return `${d}Z`
}
