import manifest from './image-manifest.json'

/*
  Responsive images. `scripts`-free: the variants (`name-w800.webp`, ...) and image-manifest.json are
  written once by the one-off optimiser (see README, "Images"). The base file keeps the original name
  and is the largest size actually shown (2x cap), so it is also the plain `src` fallback.
*/
const files = import.meta.glob(
  ['../assets/images/**/*.webp', '!../assets/images/plots/plot-sg07-{burnt,regrown}.webp'],
  { eager: true, query: '?url', import: 'default' },
) as Record<string, string>

const PREFIX = '../assets/images/'

export interface ResponsiveImage {
  src: string
  srcSet?: string
  width: number
  height: number
}

type Manifest = Record<string, { width: number; height: number; variants: number[] }>

/** `path` is relative to src/assets/images without extension, e.g. "hero/forest-burnt-bg". */
export function responsiveImage(path: string): ResponsiveImage {
  const entry = (manifest as Manifest)[path]
  const src = files[`${PREFIX}${path}.webp`]
  if (!entry || !src) throw new Error(`[responsive] unknown image: ${path}`)
  const sets = entry.variants.map((w) => `${files[`${PREFIX}${path}-w${w}.webp`]} ${w}w`)
  sets.push(`${src} ${entry.width}w`)
  return { src, srcSet: sets.join(', '), width: entry.width, height: entry.height }
}

/** Spread onto an <img>: `<img {...imgAttrs(image, '50vw')} alt="" />`. */
export function imgAttrs(image: ResponsiveImage, sizes: string) {
  return { src: image.src, srcSet: image.srcSet, sizes, width: image.width, height: image.height }
}
