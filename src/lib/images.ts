import type { Plant } from './types.ts'
import { responsiveImage, type ResponsiveImage } from './responsive.ts'

/*
  Every catalog image, keyed by its path relative to images/catalog/
  ("studio/rowan.webp", "forest/_empty-clearing.webp"). Vite fingerprints the URLs.
*/
const catalog = import.meta.glob<string>('../assets/images/catalog/**/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

const PREFIX = '../assets/images/catalog/'

function catalogImage(path: string): string {
  const url = catalog[PREFIX + path]
  if (!url) throw new Error(`[images] missing catalog image: ${path}`)
  return url
}

export interface PlantImages {
  /** Product on flat sage #94A184, 4:5 (monstera: transparent cutout, see featuredCardBg). */
  studio: string
  /** Plant on the shared mossy clearing, 4:5 (monstera: 16:9, different clearing). */
  forest: string
}

/** Resolve a plant's studio / forest images from the paths in plants.json. */
export function plantImages(plant: Pick<Plant, 'studio' | 'forest'>): PlantImages {
  return { studio: catalogImage(plant.studio), forest: catalogImage(plant.forest) }
}

const stripExt = (path: string) => path.replace(/\.webp$/, '')

/** The same two images with srcset variants and intrinsic sizes, for <img> tags. */
export function plantImageSets(plant: Pick<Plant, 'studio' | 'forest'>): { studio: ResponsiveImage; forest: ResponsiveImage } {
  return { studio: responsiveImage('catalog/' + stripExt(plant.studio)), forest: responsiveImage('catalog/' + stripExt(plant.forest)) }
}

/** 128 × 160 crop of a plant's forest photo, for the plant-page thumbnail strip (64 × 80 at 2×). */
export function plantThumb(plant: Pick<Plant, 'slug'>): string {
  return catalogImage(`thumbs/${plant.slug}.webp`)
}

const preloads = new Map<string, Promise<void>>()

/**
 * Fetch and decode an image once; later calls share the same promise. Resolves on failure too,
 * so callers never hang on a broken image (the <img> then shows its own fallback).
 */
export function preloadImage(src: string, srcSet?: string, sizes?: string): Promise<void> {
  let done = preloads.get(src)
  if (!done) {
    const img = new Image()
    img.decoding = 'async'
    // Same srcset and sizes as the <img> that will show it, so both pick the same file.
    if (srcSet) img.srcset = srcSet
    if (sizes) img.sizes = sizes
    img.src = src
    done = img.decode().catch(() => undefined)
    preloads.set(src, done)
  }
  return done
}

/** The shared clearing without a plant, for the layered plant-page version. */
export const emptyClearing = catalogImage('forest/_empty-clearing.webp')
/** Moss background the monstera cutout sits on in the featured catalog card. */
export const featuredCardBg = catalogImage('extra/card-bg-moss.webp')
/** Depth map of the monstera cutout (optional effect). */
export const monsteraCutoutDepth = catalogImage('extra/monstera-cutout-depth.webp')
