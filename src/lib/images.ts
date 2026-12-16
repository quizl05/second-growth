import type { Plant } from './types.ts'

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

/** The shared clearing without a plant, for the layered plant-page version. */
export const emptyClearing = catalogImage('forest/_empty-clearing.webp')
/** Moss background the monstera cutout sits on in the featured catalog card. */
export const featuredCardBg = catalogImage('extra/card-bg-moss.webp')
/** Depth map of the monstera cutout (optional effect). */
export const monsteraCutoutDepth = catalogImage('extra/monstera-cutout-depth.webp')
