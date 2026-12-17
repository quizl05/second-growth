import { donationAmounts, getPlot, myForest, plots, pricePerTree } from './content.ts'
import type { Plot } from './types.ts'
import type { MyForestRecord } from '../state/myForestStore.ts'

/*
  "Plant a tree" flow: 01 Plot · 02 Trees · 03 Certificate · 04 Review.
  The step lives in the URL (?step=2); the draft lives in sessionStorage, so a reload or a back/forward
  keeps what was typed, and closing the tab forgets it. Concept only: no money is taken.
*/

export const STEPS = ['Plot', 'Trees', 'Certificate', 'Review'] as const
export type StepNumber = 1 | 2 | 3 | 4
export const LAST_STEP: StepNumber = 4

export const MIN_TREES = 1
export const MAX_TREES = 250
export const NAME_MAX = 40
export const DEDICATION_MAX = 80
export const DEFAULT_PLOT = 'SG-07'
/** €20 = 5 trees, preselected as in the frame. */
export const DEFAULT_PRESET = 20

export const DRAFT_STORAGE_KEY = 'sg:plant-draft:v1'

export interface PlantDraft {
  plot: string
  /** A preset amount in € (4 / 20 / 60 / 120), or null when "Other" is used. */
  preset: number | null
  /** The "Other" input, as typed. */
  otherTrees: string
  name: string
  dedication: string
}

export const DEFAULT_DRAFT: PlantDraft = {
  plot: DEFAULT_PLOT,
  preset: DEFAULT_PRESET,
  otherTrees: '',
  name: '',
  dedication: '',
}

export const stepLabel = (n: StepNumber) => STEPS[n - 1]
export const pad2 = (n: number) => String(n).padStart(2, '0')

export function parseStep(value: string | null): StepNumber {
  const n = Number(value)
  return n === 2 || n === 3 || n === 4 ? n : 1
}

/* ---------- draft persistence ---------- */

export function loadDraft(): PlantDraft {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY)
    if (!raw) return DEFAULT_DRAFT
    const d = JSON.parse(raw) as Partial<PlantDraft>
    return {
      plot: typeof d.plot === 'string' && getPlot(d.plot) ? d.plot : DEFAULT_PLOT,
      preset: typeof d.preset === 'number' && donationAmounts.includes(d.preset) ? d.preset : d.preset === null ? null : DEFAULT_PRESET,
      otherTrees: typeof d.otherTrees === 'string' ? d.otherTrees.slice(0, 6) : '',
      name: typeof d.name === 'string' ? d.name.slice(0, 200) : '',
      dedication: typeof d.dedication === 'string' ? d.dedication.slice(0, 400) : '',
    }
  } catch {
    return DEFAULT_DRAFT
  }
}

export function saveDraft(draft: PlantDraft): void {
  try {
    window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft))
  } catch {
    // Storage unavailable: the flow still works for this page view.
  }
}

export function clearDraft(): void {
  try {
    window.sessionStorage.removeItem(DRAFT_STORAGE_KEY)
  } catch {
    // ignore
  }
}

/* ---------- amounts ---------- */

export const treesForEuro = (eur: number) => Math.round(eur / pricePerTree)
export const euroForTrees = (trees: number) => trees * pricePerTree

/** The "Other" input as a tree count, or null when it is not a whole number in range. */
export function parseOtherTrees(value: string): number | null {
  const t = value.trim()
  if (!/^\d+$/.test(t)) return null
  const n = Number(t)
  return n >= MIN_TREES && n <= MAX_TREES ? n : null
}

/** Trees in the draft, or null when the amount is not valid yet. */
export function draftTrees(draft: PlantDraft): number | null {
  if (draft.preset !== null) return treesForEuro(draft.preset)
  return parseOtherTrees(draft.otherTrees)
}

/* ---------- validation ---------- */

export interface StepErrors {
  trees?: string
  name?: string
  dedication?: string
}

export function validateStep(step: StepNumber, draft: PlantDraft): StepErrors {
  const errors: StepErrors = {}
  if (step === 2 && draftTrees(draft) === null) {
    errors.trees =
      draft.otherTrees.trim() === ''
        ? 'Choose an amount, or enter a number of trees.'
        : `Enter a whole number of trees from ${MIN_TREES} to ${MAX_TREES}.`
  }
  if (step === 3) {
    const name = draft.name.trim()
    if (name === '') errors.name = 'Add the name that goes on the certificate.'
    else if (name.length > NAME_MAX) errors.name = `Keep the name to ${NAME_MAX} characters or fewer.`
    if (draft.dedication.trim().length > DEDICATION_MAX) {
      errors.dedication = `Keep the dedication to ${DEDICATION_MAX} characters or fewer.`
    }
  }
  return errors
}

export const isStepValid = (step: StepNumber, draft: PlantDraft) => Object.keys(validateStep(step, draft)).length === 0

/** The furthest step that can be opened: every step before it is valid. */
export function maxReachableStep(draft: PlantDraft): StepNumber {
  for (let s = 1 as StepNumber; s < LAST_STEP; s = (s + 1) as StepNumber) {
    if (!isStepValid(s, draft)) return s
  }
  return LAST_STEP
}

/* ---------- plot figures ---------- */

/** Share of the plot's target planted, 0–100 (not rounded). */
export function plantedPercent(plot: Plot, extraTrees = 0): number {
  if (plot.target <= 0) return 100
  return Math.min(100, ((plot.planted + extraTrees) / plot.target) * 100)
}

/** "33.17%": two decimals so that a handful of trees still visibly moves the figure. */
export const formatPercentFine = (pct: number) => `${pct.toFixed(2).replace(/\.00$/, '')}%`

export const statusLabel = (plot: Plot) => plot.status.toUpperCase()

export const allPlots = plots

/* ---------- certificate ---------- */

const certPrefix = (plotId: string) => plotId.replace('-', '')

function certNumber(cert: string | undefined, prefix: string): number | null {
  if (!cert?.startsWith(`${prefix}-`)) return null
  const n = Number(cert.slice(prefix.length + 1))
  return Number.isFinite(n) ? n : null
}

/**
 * The next certificate for a plot, e.g. "SG07-3120": one past the highest number issued so far
 * (the plot's planted count, the sample certificate, and earlier demo donations in this browser).
 */
export function nextCertificate(plot: Plot, record: MyForestRecord): string {
  const prefix = certPrefix(plot.id)
  const issued = [
    plot.planted,
    certNumber(myForest.certificate, prefix) ?? 0,
    ...record.orders.map((o) => certNumber(o.certificate, prefix) ?? 0),
  ]
  return `${prefix}-${String(Math.max(...issued) + 1).padStart(4, '0')}`
}

const WORDS = [
  'Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty',
]

/** "Five trees" / "One tree" / "120 trees", for the certificate line. */
export function treesInWords(n: number): string {
  const count = n <= 20 ? WORDS[n] : String(n)
  return `${count} ${n === 1 ? 'tree' : 'trees'}`
}

/** "17 DEC 2026" */
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
export function issuedDate(date = new Date()): string {
  return `${pad2(date.getDate())} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}
