/** Content types for src/content/*.json. All data is fictional concept data. */

export type CategoryId = 'saplings' | 'houseplants' | 'moss-ferns'

export type PlantSlug =
  | 'monstera'
  | 'scots-pine'
  | 'silver-birch'
  | 'rowan'
  | 'english-oak'
  | 'norway-spruce'
  | 'lady-fern'
  | 'moss-bowl'

/** A size either plants trees (saplings, houseplants) or covers ground in m² (moss, ferns). */
export type PlantSize =
  | { label: string; price: number; trees: number; m2?: never }
  | { label: string; price: number; m2: number; trees?: never }

/** [level 1–5, readout text] */
export type CareReading = [level: number, text: string]

export interface Plant {
  slug: PlantSlug
  no: string
  category: CategoryId
  /** [first line, italic second line] */
  name: [string, string]
  featured?: boolean
  /** Path relative to src/assets/images/catalog/, e.g. "studio/rowan.webp" */
  studio: string
  forest: string
  blurb: string
  card: string
  sizes: PlantSize[]
  care: { light: CareReading; water: CareReading; humidity: CareReading }
  /** [MONO LABEL, value] */
  extra: [string, string]
}

export interface Category {
  id: CategoryId
  label: string
}

export type PlotStatus = 'burnt' | 'replanting' | 'regrown'

export interface Plot {
  id: string
  name: string
  status: PlotStatus
  planted: number
  target: number
  areaHa: number
  canopyBy: number
  coords: string
  species: string[]
}

export interface ForestStage {
  label: string
  date: string
  current?: boolean
}

export interface MyForest {
  owner: string
  plot: string
  trees: number
  m2: number
  species: string
  certificate: string
  issued: string
  sensors: { soilMoisture: string; survival: string; nextCheck: string }
  stages: ForestStage[]
}

export interface PlantsFile {
  plants: Plant[]
  categories: Category[]
}

export interface PlotsFile {
  pricePerTree: number
  amounts: number[]
  plots: Plot[]
  myForest: MyForest
}
