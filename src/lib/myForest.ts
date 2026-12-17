import { getPlant, getPlot, myForest as sample, plots } from './content.ts'
import { issuedDate, plantedPercent, treesInWords } from './plantFlow.ts'
import type { ForestStage, PlantSlug, Plot } from './types.ts'
import type { ForestOrder, MyForestRecord } from '../state/myForestStore.ts'

/*
  My forest: every figure on the page is derived here from the localStorage record
  (src/state/myForestStore.ts) plus the concept data in plots.json. Nothing is stored twice.

  Tree numbers: each plot counts its trees. The visitor's trees continue from the plot's planted
  count, in order placed (a donation starts at its certificate number when that is further on),
  so a certificate SG07-3119 goes with tree #3119 and the ones after it.

  Species: a sapling from the shop is that species; trees funded by a houseplant or a donation are
  the plot's mix, dealt in turn (pine, birch, rowan, pine, …). Moss and ferns cover m², not trees.
*/

const SAPLING_SPECIES: Partial<Record<PlantSlug, string>> = {
  'scots-pine': 'Scots pine',
  'silver-birch': 'Silver birch',
  rowan: 'Rowan',
  'english-oak': 'English oak',
  'norway-spruce': 'Norway spruce',
}

const CONIFERS = new Set(['Scots pine', 'Norway spruce'])

export interface PlantedTree {
  no: number
  species: string
  plot: string
  /** Spring planting season, e.g. "APR 2027". */
  season: string
}

export interface SpeciesCount {
  species: string
  count: number
}

export interface Certificate {
  name: string
  number: string
  plot: Plot
  trees: number
  m2: number
  /** "12 pine · 5 birch" */
  speciesLine: string
  issued: string
  dedication?: string
  /** "Seventeen trees" / "3 m² of ground cover" */
  lead: string
  /** No donation yet: the certificate is the latest shop order's. */
  fromShop: boolean
}

export interface HistoryRow {
  id: string
  date: string
  kind: 'Shop order' | 'Donation'
  trees: number
  m2: number
  plot: string
}

export interface ForestSummary {
  /** The plot of the latest order: "Your corner of SG-07." */
  plot: Plot
  trees: number
  m2: number
  species: SpeciesCount[]
  /** The two newest trees, newest first. */
  latestTrees: PlantedTree[]
  /** Share of the plot planted now, the visitor's trees included (0–100). */
  plotPercent: number
  certificate: Certificate
  history: HistoryRow[]
  sensors: typeof sample.sensors
  stages: ForestStage[]
}

/** Donations go in with the spring crews: before April → this April, otherwise next April. */
export function plantingSeason(placedAt: string): string {
  const d = new Date(placedAt)
  const year = Number.isNaN(d.getTime()) ? new Date().getFullYear() : d.getMonth() < 3 ? d.getFullYear() : d.getFullYear() + 1
  return `APR ${year}`
}

/** "Scots pine" → "pine" */
export const shortSpecies = (species: string) => species.split(' ').at(-1)!.toLowerCase()

const certPrefix = (plotId: string) => plotId.replace('-', '')

function certNumber(cert: string | undefined, plotId: string): number | null {
  const prefix = `${certPrefix(plotId)}-`
  if (!cert?.startsWith(prefix)) return null
  const n = Number(cert.slice(prefix.length))
  return Number.isFinite(n) ? n : null
}

/** The species of each tree an order funds, in order. `mixIndex` carries the plot-mix turn across orders. */
function orderSpecies(order: ForestOrder, plot: Plot | undefined, mixIndex: { n: number }): string[] {
  const mix = plot?.species.length ? plot.species : ['Scots pine']
  const fromMix = (count: number) => Array.from({ length: count }, () => mix[mixIndex.n++ % mix.length])

  if (order.source === 'donation' || !order.lines?.length) return fromMix(Math.max(0, order.trees))
  const out: string[] = []
  for (const line of order.lines) {
    const plant = getPlant(line.slug)
    const size = plant?.sizes.find((s) => s.label === line.size)
    const count = (size?.trees ?? 0) * line.qty
    if (count <= 0) continue
    const species = SAPLING_SPECIES[line.slug]
    out.push(...(species ? Array.from({ length: count }, () => species) : fromMix(count)))
  }
  return out
}

/** Every tree in the record, numbered per plot, oldest first. */
export function numberTrees(record: MyForestRecord): PlantedTree[] {
  const counters = new Map<string, number>()
  const mixTurns = new Map<string, { n: number }>()
  const trees: PlantedTree[] = []
  for (const order of record.orders) {
    const plot = getPlot(order.plot)
    const last = counters.get(order.plot) ?? plot?.planted ?? 0
    let no = Math.max(last + 1, certNumber(order.certificate, order.plot) ?? 0)
    if (!mixTurns.has(order.plot)) mixTurns.set(order.plot, { n: 0 })
    const season = plantingSeason(order.placedAt)
    for (const species of orderSpecies(order, plot, mixTurns.get(order.plot)!)) {
      trees.push({ no, species, plot: order.plot, season })
      counters.set(order.plot, no)
      no += 1
    }
  }
  return trees
}

/** The next certificate for a plot, e.g. "SG07-3119": the number of the first tree it will cover. */
export function nextCertificate(plot: Plot, record: MyForestRecord): string {
  const numbered = numberTrees(record).filter((t) => t.plot === plot.id)
  const issued = record.orders.map((o) => (o.plot === plot.id ? (certNumber(o.certificate, plot.id) ?? 0) : 0))
  const next = Math.max(plot.planted, numbered.at(-1)?.no ?? 0, ...issued) + 1
  return `${certPrefix(plot.id)}-${String(next).padStart(4, '0')}`
}

function countSpecies(trees: PlantedTree[]): SpeciesCount[] {
  const counts = new Map<string, number>()
  for (const t of trees) counts.set(t.species, (counts.get(t.species) ?? 0) + 1)
  return [...counts].map(([species, count]) => ({ species, count })).sort((a, b) => b.count - a.count)
}

export const speciesLine = (species: SpeciesCount[]) =>
  species.length ? species.map((s) => `${s.count}\u00a0${shortSpecies(s.species)}`).join(' · ') : 'Ground cover'

/** Where a pinned tag can sit on the island photo (% of the 16:9 frame): conifers and broadleaves apart. */
const PIN_SPOTS = {
  conifer: [
    { x: 59, y: 29 },
    { x: 31.5, y: 31 },
  ],
  broadleaf: [
    { x: 40, y: 24 },
    { x: 69, y: 32 },
  ],
}

/** Pin positions for the latest trees: each on a tree of its own kind, never two on one spot. */
export function pinSpots(trees: PlantedTree[]): { x: number; y: number }[] {
  const used = { conifer: 0, broadleaf: 0 }
  return trees.map((t) => {
    const kind = CONIFERS.has(t.species) ? 'conifer' : 'broadleaf'
    return PIN_SPOTS[kind][used[kind]++ % PIN_SPOTS[kind].length]
  })
}

function certificateFor(record: MyForestRecord, trees: PlantedTree[]): Certificate {
  const donation = [...record.orders].reverse().find((o) => o.source === 'donation' && o.name && o.certificate)
  const order = donation ?? record.orders.at(-1)!
  const plot = getPlot(order.plot) ?? plots[0]
  const onPlot = trees.filter((t) => t.plot === plot.id)
  const m2 = record.orders.filter((o) => o.plot === plot.id).reduce((sum, o) => sum + o.m2, 0)
  return {
    name: donation?.name ?? 'Second Growth customer',
    number: donation?.certificate ?? order.id,
    plot,
    trees: onPlot.length,
    m2,
    speciesLine: speciesLine(countSpecies(onPlot)),
    issued: issuedDate(new Date(order.placedAt)),
    dedication: donation?.dedication,
    lead: onPlot.length > 0 ? treesInWords(onPlot.length) : `${m2} m² of ground cover`,
    fromShop: !donation,
  }
}

/** Everything My forest shows, or null when nothing has been planted yet (the empty state). */
export function summarise(record: MyForestRecord): ForestSummary | null {
  if (record.orders.length === 0) return null
  const trees = numberTrees(record)
  const latest = record.orders.at(-1)!
  const plot = getPlot(latest.plot) ?? plots[0]
  const onPlot = trees.filter((t) => t.plot === plot.id).length

  return {
    plot,
    trees: record.orders.reduce((sum, o) => sum + o.trees, 0),
    m2: record.orders.reduce((sum, o) => sum + o.m2, 0),
    species: countSpecies(trees),
    latestTrees: trees.slice(-2).reverse(),
    plotPercent: plantedPercent(plot, onPlot),
    certificate: certificateFor(record, trees),
    history: record.orders
      .map((o) => ({
        id: o.certificate ?? o.id,
        date: issuedDate(new Date(o.placedAt)),
        kind: o.source === 'donation' ? ('Donation' as const) : ('Shop order' as const),
        trees: o.trees,
        m2: o.m2,
        plot: o.plot,
      }))
      .reverse(),
    sensors: sample.sensors,
    stages: sample.stages,
  }
}
