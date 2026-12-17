import type { CategoryId, Plant, PlantSize } from './types.ts'
import { categories, plants } from './content.ts'

/*
  Catalog filters. State lives in the URL query so links, reloads and back/forward all work:
    /shop?category=saplings&light=sun&size=medium&trees=1
  Unknown or malformed values are ignored (treated as "any").
*/

export type LightFilter = 'sun' | 'part-shade' | 'shade'
export type SizeFilter = 'small' | 'medium' | 'large'

export interface CatalogFilters {
  category: CategoryId | null
  light: LightFilter | null
  size: SizeFilter | null
  /** Only items whose sizes count trees (not m² of ground cover). */
  treesOnly: boolean
}

export interface FilterOption<T extends string> {
  value: T
  label: string
}

export const LIGHT_OPTIONS: readonly FilterOption<LightFilter>[] = [
  { value: 'sun', label: 'Sun' },
  { value: 'part-shade', label: 'Sun to part shade' },
  { value: 'shade', label: 'Shade' },
]

export const SIZE_OPTIONS: readonly FilterOption<SizeFilter>[] = [
  { value: 'small', label: 'Small, under 25 cm' },
  { value: 'medium', label: 'Medium, 25–40 cm' },
  { value: 'large', label: 'Large, over 40 cm' },
]

/** Short labels for the dropdown button once a value is picked. */
export const SIZE_SHORT: Record<SizeFilter, string> = { small: 'Small', medium: 'Medium', large: 'Large' }

const PARAM = { category: 'category', light: 'light', size: 'size', treesOnly: 'trees' } as const

function pick<T extends string>(value: string | null, allowed: readonly T[]): T | null {
  return value !== null && (allowed as readonly string[]).includes(value) ? (value as T) : null
}

export function parseFilters(params: URLSearchParams): CatalogFilters {
  return {
    category: pick(params.get(PARAM.category), categories.map((c) => c.id)),
    light: pick(params.get(PARAM.light), LIGHT_OPTIONS.map((o) => o.value)),
    size: pick(params.get(PARAM.size), SIZE_OPTIONS.map((o) => o.value)),
    treesOnly: params.get(PARAM.treesOnly) === '1',
  }
}

/** Canonical query for a filter set: only active filters, in a fixed order. */
export function filtersToParams(filters: CatalogFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.category) params.set(PARAM.category, filters.category)
  if (filters.light) params.set(PARAM.light, filters.light)
  if (filters.size) params.set(PARAM.size, filters.size)
  if (filters.treesOnly) params.set(PARAM.treesOnly, '1')
  return params
}

export function hasActiveFilters(filters: CatalogFilters): boolean {
  return filters.category !== null || filters.light !== null || filters.size !== null || filters.treesOnly
}

/** care.light 5 = sun, 4 = sun to part shade, 3 and below = shade. */
export function lightBucket(plant: Plant): LightFilter {
  const level = plant.care.light[0]
  if (level >= 5) return 'sun'
  if (level === 4) return 'part-shade'
  return 'shade'
}

/** The first "<n> cm" in the card line, e.g. "BARE-ROOT · 30 CM · 1 TREE" → 30. */
export function cardHeightCm(plant: Plant): number | null {
  const match = /(\d+(?:\.\d+)?)\s*cm/i.exec(plant.card)
  return match ? Number(match[1]) : null
}

/** Small < 25 cm, medium 25–40 cm, large > 40 cm. */
export function sizeBucket(plant: Plant): SizeFilter | null {
  const cm = cardHeightCm(plant)
  if (cm === null) return null
  if (cm < 25) return 'small'
  if (cm <= 40) return 'medium'
  return 'large'
}

export function plantsTrees(plant: Plant): boolean {
  return plant.sizes.some((s) => s.trees != null)
}

/**
 * The size shown on the card: the one the card line describes (same cm value),
 * otherwise the first size.
 */
export function defaultSize(plant: Plant): PlantSize {
  const cm = cardHeightCm(plant)
  return plant.sizes.find((s) => cm !== null && cardHeightFromLabel(s.label) === cm) ?? plant.sizes[0]
}

function cardHeightFromLabel(label: string): number | null {
  const match = /(\d+(?:\.\d+)?)\s*cm/i.exec(label)
  return match ? Number(match[1]) : null
}

/**
 * "PLANTS 3 TREES" / "COVERS 2 m²" for a size. Already in mono-label case (m² stays lower case),
 * so render it with `normal-case`.
 */
export function impactLabel(size: PlantSize): string {
  if (size.trees != null) return `PLANTS ${size.trees} ${size.trees === 1 ? 'TREE' : 'TREES'}`
  return `COVERS ${size.m2} m²`
}

/** Plant page default: the middle size (index 1 of 3). */
export function middleSizeIndex(plant: Plant): number {
  return Math.floor((plant.sizes.length - 1) / 2)
}

/** Concept rule: one sapling replants one square metre of slope; ground cover counts its own m². */
export const M2_PER_TREE = 1

export function replantedM2(size: PlantSize): number {
  return size.trees != null ? size.trees * M2_PER_TREE : size.m2
}

/** Mono "1 TREE" / "3 TREES" / "2 m²" for a size (already in label case; render with normal-case). */
export function sizeUnitLabel(size: PlantSize): string {
  if (size.trees != null) return `${size.trees} ${size.trees === 1 ? 'TREE' : 'TREES'}`
  return `${size.m2} m²`
}

export function formatPrice(eur: number): string {
  return `€${eur}`
}

/** Every filter except category: what the "All" pill would show. */
function matchesNonCategory(plant: Plant, f: CatalogFilters): boolean {
  if (f.light && lightBucket(plant) !== f.light) return false
  if (f.size && sizeBucket(plant) !== f.size) return false
  if (f.treesOnly && !plantsTrees(plant)) return false
  return true
}

export function filterPlants(f: CatalogFilters): Plant[] {
  return plants.filter((p) => (f.category === null || p.category === f.category) && matchesNonCategory(p, f))
}

/** Count behind "All · N": the items the other filters let through, in any category. */
export function countAll(f: CatalogFilters): number {
  return plants.filter((p) => matchesNonCategory(p, f)).length
}

/** Singular label for the featured card's meta line. */
export const CATEGORY_SINGULAR: Record<CategoryId, string> = {
  saplings: 'Sapling',
  houseplants: 'Houseplant',
  'moss-ferns': 'Moss & ferns',
}
