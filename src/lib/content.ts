import plantsJson from '../content/plants.json'
import plotsJson from '../content/plots.json'
import type { Category, MyForest, Plant, PlantsFile, Plot, PlotsFile } from './types.ts'

/*
  JSON imports infer loose types (arrays instead of tuples, string instead of unions),
  so the files are cast to their declared shapes and sanity-checked once in dev.
*/
const plantsFile = plantsJson as unknown as PlantsFile
const plotsFile = plotsJson as unknown as PlotsFile

if (import.meta.env.DEV) {
  const categoryIds = new Set(plantsFile.categories.map((c) => c.id))
  for (const p of plantsFile.plants) {
    if (!categoryIds.has(p.category)) console.error(`[content] ${p.slug}: unknown category "${p.category}"`)
    if (p.name.length !== 2) console.error(`[content] ${p.slug}: name must be [line1, line2]`)
    for (const s of p.sizes) {
      if ((s.trees == null) === (s.m2 == null)) console.error(`[content] ${p.slug} ${s.label}: needs exactly one of trees / m2`)
    }
  }
  for (const plot of plotsFile.plots) {
    if (plot.planted > plot.target) console.error(`[content] ${plot.id}: planted > target`)
  }
}

export const plants: readonly Plant[] = plantsFile.plants
export const categories: readonly Category[] = plantsFile.categories
export const plots: readonly Plot[] = plotsFile.plots
export const myForest: MyForest = plotsFile.myForest
export const pricePerTree: number = plotsFile.pricePerTree
export const donationAmounts: readonly number[] = plotsFile.amounts

export function getPlant(slug: string): Plant | undefined {
  return plants.find((p) => p.slug === slug)
}

export function getPlot(id: string): Plot | undefined {
  return plots.find((p) => p.id === id)
}

/** 0–1 share of the plot's target already planted. */
export function plotProgress(plot: Plot): number {
  return plot.target > 0 ? Math.min(1, plot.planted / plot.target) : 0
}
