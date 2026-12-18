import { useId, useState, type Ref } from 'react'
import { TreeRow } from '../../components/TreeGlyph.tsx'
import { formatPrice } from '../../lib/catalog.ts'
import { cn } from '../../lib/cn.ts'
import Line from '../../components/Line.tsx'
import { donationAmounts, getPlot, plots, pricePerTree } from '../../lib/content.ts'
import {
  DEDICATION_MAX,
  MAX_TREES,
  MIN_TREES,
  NAME_MAX,
  draftTrees,
  euroForTrees,
  issuedDate,
  plantedPercent,
  statusLabel,
  treesForEuro,
  treesInWords,
  validateStep,
  type PlantDraft,
  type StepErrors,
} from '../../lib/plantFlow.ts'
import { imgAttrs, responsiveImage } from '../../lib/responsive.ts'

const burntAerial = responsiveImage('plots/plot-sg07-burnt-960')
const regrownAerial = responsiveImage('plots/plot-sg07-regrown-960')

export interface StepProps {
  draft: PlantDraft
  update: (patch: Partial<PlantDraft>) => void
  /** Errors to show now (after a Continue attempt, or per field after it was left). */
  errors: StepErrors
  headingRef: Ref<HTMLHeadingElement>
}

/** Same ring as the global :focus-visible on a dark ground, for labels wrapping a visually hidden radio. */
const radioFocus =
  'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-lichen has-focus-visible:shadow-[0_0_0_2px_var(--color-charcoal)]'

const trees = (n: number) => `${n} ${n === 1 ? 'TREE' : 'TREES'}`

/** Field ids, so the page can move focus to the first invalid field. */
export const FIELD_IDS = { trees: 'plant-other-trees', name: 'cert-name', dedication: 'cert-dedication' } as const

function StepHeading({ first, second, headingRef }: { first: string; second: string; headingRef: Ref<HTMLHeadingElement> }) {
  return (
    <h1 ref={headingRef} tabIndex={-1} data-reveal="lines" className="type-display-m outline-none lg:text-[4rem]">
      <Line>{first}</Line>{' '}
      <Line className="type-italic-line text-lichen">{second}</Line>
    </h1>
  )
}

/** Always in the DOM as a polite live region, so an error is announced the moment it appears. */
function FieldError({ id, children }: { id: string; children?: string }) {
  return (
    <p id={id} aria-live="polite" className={cn('type-small text-ember', !children && 'sr-only')}>
      {children}
    </p>
  )
}

/* ---------- 01 Plot ---------- */

export function PlotStep({ draft, update, headingRef }: StepProps) {
  return (
    <>
      <StepHeading first="Pick a plot" second="to bring back." headingRef={headingRef} />
      <fieldset role="radiogroup" className="min-w-0">
        <legend className="sr-only">Plot</legend>
        <div data-reveal="group" className="@container/plots grid grid-cols-2 gap-3 md:gap-4">
          {plots.map((p) => {
            const pct = Math.round(plantedPercent(p))
            return (
              <label
                key={p.id}
                data-reveal-item=""
                className={cn('group relative block h-40 cursor-pointer overflow-hidden rounded-card bg-soot md:h-52.5', radioFocus)}
              >
                <input
                  type="radio"
                  name="plot"
                  value={p.id}
                  checked={draft.plot === p.id}
                  onChange={() => update({ plot: p.id })}
                  className="sr-only"
                />
                <img
                  {...imgAttrs(p.status === 'burnt' ? burntAerial : regrownAerial, '(min-width: 768px) 320px, 100vw')}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 size-full object-cover"
                />
                {/*
                  Meta: id/status and name on the left, % on the right. Both blocks keep their natural width
                  and wrap, so when the card is too narrow the % drops onto its own line instead of overlapping.
                  Under ~300px a card (grid under 37rem) all four stack the same way.
                */}
                <span className="absolute inset-x-0 bottom-0 flex flex-col gap-x-3 gap-y-1 bg-charcoal/72 @min-[37rem]/plots:flex-row @min-[37rem]/plots:flex-wrap @min-[37rem]/plots:items-start @min-[37rem]/plots:justify-between px-3 py-2.5 md:px-4 md:py-3.5">
                  <span className="max-w-full">
                    <span className="block type-mono text-lichen">
                      {p.id} · {statusLabel(p)}
                    </span>
                    <span className="mt-0.5 block font-display text-lg leading-tight md:text-[1.375rem]">{p.name}</span>
                  </span>
                  <span className="max-w-full type-mono">{pct}% planted</span>
                </span>
                {/* Selected: lichen ring drawn over the photo. */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-card ring-2 ring-transparent ring-inset transition-[box-shadow] duration-150 group-hover:ring-ash group-has-checked:ring-lichen"
                />
              </label>
            )
          })}
        </div>
      </fieldset>
    </>
  )
}

/* ---------- 02 Trees ---------- */

export function TreesStep({ draft, update, errors, headingRef }: StepProps) {
  const count = draftTrees(draft)
  const hintId = useId()
  const errorId = useId()
  const other = draft.otherTrees
  const otherValid = draft.preset === null && count !== null

  return (
    <>
      <StepHeading first="How many" second="trees?" headingRef={headingRef} />
      <fieldset role="radiogroup" className="min-w-0" aria-describedby={errors.trees ? errorId : undefined}>
        <legend className="sr-only">Amount</legend>
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-3">
          {donationAmounts.map((eur) => (
            <label
              key={eur}
              className={cn(
                'flex cursor-pointer flex-col rounded-card border-2 border-hairline-dark p-3.5 transition-[border-color,background-color,color] duration-200 ease-out md:p-5',
                'hover:border-ash has-checked:border-lichen has-checked:bg-lichen has-checked:text-fern',
                radioFocus,
              )}
            >
              <input
                type="radio"
                name="amount"
                value={eur}
                checked={draft.preset === eur}
                onChange={() => update({ preset: eur, otherTrees: '' })}
                className="sr-only"
              />
              <span className="font-display text-[1.875rem] leading-none md:text-[2.5rem]">{formatPrice(eur)}</span>
              <span className="mt-1.5 type-mono">{trees(treesForEuro(eur))}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor={FIELD_IDS.trees} className="type-mono text-on-dark-muted">
          Or a number of trees
        </label>
        <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
          <input
            id={FIELD_IDS.trees}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={other}
            onChange={(e) => update({ otherTrees: e.target.value.replace(/\D/g, '').slice(0, 4), preset: null })}
            aria-invalid={errors.trees ? true : undefined}
            aria-describedby={`${hintId}${errors.trees ? ` ${errorId}` : ''}`}
            className={cn(
              'w-32 border-b bg-transparent py-1.5 font-display text-[2rem] leading-none text-mist placeholder:text-ash/60 focus-visible:border-lichen',
              errors.trees ? 'border-ember' : otherValid ? 'border-lichen' : 'border-ash',
            )}
          />
          <span id={hintId} className="pb-2 type-mono text-on-dark-muted">
            {otherValid ? `= ${formatPrice(euroForTrees(count))}` : `${MIN_TREES}–${MAX_TREES} trees · ${formatPrice(pricePerTree)} each`}
          </span>
        </div>
        <FieldError id={errorId}>{errors.trees}</FieldError>
      </div>

      {count !== null && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <TreeRow count={count} />
          <p className="type-mono">
            {trees(count)} · {formatPrice(euroForTrees(count))}
          </p>
        </div>
      )}

      <p className="type-mono text-on-dark-muted">€4 per sapling · planted by local crews in spring · concept pricing</p>
    </>
  )
}

/* ---------- 03 Certificate ---------- */

/** "Ada L." stays as it is; "Ada" gets its full stop. */
const withFullStop = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`)

interface TextFieldProps {
  id: string
  label: string
  value: string
  max: number
  error?: string
  required?: boolean
  large?: boolean
  placeholder?: string
  autoComplete?: string
  onChange: (value: string) => void
  onBlur: () => void
}

function TextField({ id, label, value, max, error, required, large, placeholder, autoComplete, onChange, onBlur }: TextFieldProps) {
  const counterId = `${id}-count`
  const errorId = `${id}-error`
  const length = value.trim().length
  return (
    <div className="flex max-w-130 flex-col gap-2">
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="type-mono text-on-dark-muted">
          {label}
        </label>
        <span id={counterId} className={cn('type-mono', length > max ? 'text-ember' : 'text-on-dark-muted')}>
          <span className="sr-only">Characters used: </span>
          {length} / {max}
        </span>
      </div>
      <input
        id={id}
        type="text"
        value={value}
        required={required}
        autoComplete={autoComplete}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${counterId}${error ? ` ${errorId}` : ''}`}
        className={cn(
          'border-b bg-transparent text-mist placeholder:text-ash/60 focus-visible:border-lichen',
          large ? 'py-2 font-display text-[1.75rem] leading-tight md:text-[2.25rem]' : 'py-2.5 text-lg',
          error ? 'border-ember' : 'border-ash',
        )}
      />
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  )
}

export function CertificateStep({
  draft,
  update,
  errors,
  headingRef,
  certificate,
}: StepProps & { certificate: string }) {
  // A field shows its error once it has been left; Continue shows them all (via `errors`).
  const [touched, setTouched] = useState({ name: false, dedication: false })
  const own = validateStep(3, draft)
  const shown = (field: 'name' | 'dedication') => (errors[field] || touched[field] ? own[field] : undefined)
  const plot = getPlot(draft.plot)!
  const count = draftTrees(draft) ?? 0
  const name = draft.name.trim()
  const dedication = draft.dedication.trim()

  return (
    <>
      <StepHeading first="Whose name" second="goes on it?" headingRef={headingRef} />
      <TextField
        id={FIELD_IDS.name}
        label="Name on the certificate"
        value={draft.name}
        max={NAME_MAX}
        required
        large
        autoComplete="name"
        error={shown('name')}
        onChange={(v) => update({ name: v })}
        onBlur={() => setTouched((t) => ({ ...t, name: true }))}
      />
      <TextField
        id={FIELD_IDS.dedication}
        label="Dedication · optional"
        value={draft.dedication}
        max={DEDICATION_MAX}
        placeholder="For the slope we used to camp on"
        error={shown('dedication')}
        onChange={(v) => update({ dedication: v })}
        onBlur={() => setTouched((t) => ({ ...t, dedication: true }))}
      />

      <section aria-label="Certificate preview" className="max-w-105 rounded-card bg-ash-light p-5 text-charcoal md:p-6">
        <div className="flex justify-between gap-4 type-mono-xs text-moss">
          <span>Certificate of planting</span>
          <span>No. {certificate}</span>
        </div>
        <p className="mt-4 font-display text-[1.5rem] leading-[1.15] md:text-[1.625rem]">
          {treesInWords(count)}, planted on a burnt slope{' '}
          <span className="type-italic-line">for {name ? withFullStop(name) : 'your name.'}</span>
        </p>
        {dedication && <p className="mt-3 type-small break-words text-soot">“{dedication}”</p>}
        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-hairline pt-4 type-mono-xs">
          <div>
            <dt className="text-moss">Plot</dt>
            <dd className="mt-1">
              {plot.id} {plot.name}
            </dd>
          </div>
          <div>
            <dt className="text-moss">Issued</dt>
            <dd className="mt-1">{issuedDate()}</dd>
          </div>
        </dl>
      </section>
    </>
  )
}

/* ---------- 04 Review ---------- */

export function ReviewStep({ draft, headingRef }: StepProps) {
  const plot = getPlot(draft.plot)!
  const count = draftTrees(draft) ?? 0
  const row = 'contents'
  const dt = 'type-mono text-on-dark-muted pt-1'
  return (
    <>
      <StepHeading first="Ready" second="to plant." headingRef={headingRef} />
      <dl className="grid max-w-140 grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)] gap-x-4 gap-y-3.5 border-t border-soot pt-5 text-[1.0625rem] md:grid-cols-[minmax(0,11.25rem)_minmax(0,1fr)]">
        <div className={row}>
          <dt className={dt}>Plot</dt>
          <dd>
            {plot.id} · {plot.name}
          </dd>
        </div>
        <div className={row}>
          <dt className={dt}>Trees</dt>
          <dd>
            {count} {count === 1 ? 'sapling' : 'saplings'}
          </dd>
        </div>
        <div className={row}>
          <dt className={dt}>Certificate</dt>
          <dd className="min-w-0 break-words">
            {draft.name.trim()}
            {draft.dedication.trim() && (
              <span className="mt-1 block type-small text-on-dark-muted">“{draft.dedication.trim()}”</span>
            )}
          </dd>
        </div>
        <div className={row}>
          <dt className={cn(dt, 'pt-3')}>Total</dt>
          <dd className="font-display text-[2rem] leading-tight">{formatPrice(euroForTrees(count))}</dd>
        </div>
      </dl>
    </>
  )
}
