import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import gsap from 'gsap'
import Container from '../components/Container.tsx'
import PillButton from '../components/PillButton.tsx'
import { ArrowRightIcon, ChevronLeftIcon } from '../components/icons.tsx'
import { usePrefersReducedMotion } from '../hooks/useMediaQuery.ts'
import { formatPrice } from '../lib/catalog.ts'
import { cn } from '../lib/cn.ts'
import { getPlot } from '../lib/content.ts'
import {
  LAST_STEP,
  STEPS,
  clearDraft,
  draftTrees,
  euroForTrees,
  loadDraft,
  maxReachableStep,
  pad2,
  parseStep,
  saveDraft,
  stepLabel,
  validateStep,
  type PlantDraft,
  type StepErrors,
  type StepNumber,
} from '../lib/plantFlow.ts'
import { FIELD_IDS, CertificateStep, PlotStep, ReviewStep, TreesStep } from '../sections/plant-flow/FlowSteps.tsx'
import PlotAside from '../sections/plant-flow/PlotAside.tsx'
import { nextCertificate } from '../lib/myForest.ts'
import { loadMyForest, recordForestOrder } from '../state/myForestStore.ts'

const SLIDE_PX = 40
const SLIDE_S = 0.35
const FADE_S = 0.25

const stepParams = (n: StepNumber) => new URLSearchParams(n === 1 ? {} : { step: String(n) })
const treesWord = (n: number) => (n === 1 ? 'tree' : 'trees')

/**
 * Step tabs: a row above the content from 768, the vertical rail from 1280.
 * Back to any done step; forward only as far as every step before it is valid.
 */
function StepRail({ step, maxStep, onGo }: { step: StepNumber; maxStep: StepNumber; onGo: (n: StepNumber) => void }) {
  return (
    <nav
      aria-label="Steps"
      className="hidden md:row-start-1 md:block lgx:col-span-2 xl:col-span-1 xl:col-start-1 xl:row-span-2"
    >
      <ol className="grid grid-cols-4 gap-1 type-mono xl:flex xl:flex-col">
        {STEPS.map((label, i) => {
          const n = (i + 1) as StepNumber
          const current = n === step
          const done = n < step
          const reachable = n <= maxStep
          return (
            <li key={label} className="min-w-0">
              <button
                type="button"
                onClick={() => reachable && !current && onGo(n)}
                aria-current={current ? 'step' : undefined}
                aria-disabled={!reachable || undefined}
                className={cn(
                  'min-h-11 w-full border-b-2 px-1 py-3 text-left transition-colors duration-200 ease-out xl:border-b-0 xl:border-l-2 xl:px-4',
                  current && 'border-lichen text-mist',
                  !current && reachable && 'cursor-pointer border-soot hover:border-ash hover:text-mist',
                  !current && (done ? 'text-ash-light' : reachable ? 'text-ash' : 'cursor-not-allowed border-soot text-ash/50'),
                )}
              >
                {pad2(n)} · {label}
                {done && <span className="sr-only"> (done)</span>}
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/** Phones: back button, "STEP 02 / 04 · TREES" and a four-segment bar instead of the rail. */
function MobileProgress({ step, onBack }: { step: StepNumber; onBack: () => void }) {
  return (
    <div className="md:hidden">
      <div className="flex items-center justify-between gap-3">
        {step > 1 ? (
          <button
            type="button"
            onClick={onBack}
            aria-label={`Back to step ${step - 1}, ${stepLabel((step - 1) as StepNumber)}`}
            className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-hairline-dark transition-colors duration-200 hover:border-ash"
          >
            <ChevronLeftIcon className="size-4" />
          </button>
        ) : (
          <span className="size-11" aria-hidden="true" />
        )}
        <p className="type-mono text-on-dark-muted">
          Step {pad2(step)} / {pad2(LAST_STEP)} · {stepLabel(step)}
        </p>
        <span className="size-11" aria-hidden="true" />
      </div>
      <div aria-hidden="true" className="mt-3 grid grid-cols-4 gap-1">
        {STEPS.map((label, i) => (
          <i key={label} className={cn('h-[3px]', i < step ? 'bg-lichen' : 'bg-soot')} />
        ))}
      </div>
    </div>
  )
}

export default function PlantATreePage() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const reduced = usePrefersReducedMotion()
  const [draft, setDraft] = useState<PlantDraft>(loadDraft)
  const [attempted, setAttempted] = useState<StepNumber | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const submitting = useRef(false)

  useEffect(() => saveDraft(draft), [draft])
  const update = useCallback((patch: Partial<PlantDraft>) => setDraft((d) => ({ ...d, ...patch })), [])

  // The URL asks for a step; never further than the draft allows (a deep link to ?step=4 with no name
  // lands on step 3). The URL is corrected in place so back/forward stay honest.
  const requested = parseStep(params.get('step'))
  const maxStep = maxReachableStep(draft)
  const step = Math.min(requested, maxStep) as StepNumber
  useEffect(() => {
    if (requested !== step || (params.has('step') && step === 1)) setParams(stepParams(step), { replace: true })
  }, [requested, step, params, setParams])

  const plot = getPlot(draft.plot)!
  const trees = draftTrees(draft)
  const total = trees !== null ? euroForTrees(trees) : null
  const certificate = useMemo(() => nextCertificate(plot, loadMyForest()), [plot])
  const errors: StepErrors = attempted === step ? validateStep(step, draft) : {}

  useEffect(() => {
    const previous = document.title
    document.title = `Plant a tree, step ${step} of ${LAST_STEP} — Second Growth`
    return () => {
      document.title = previous
    }
  }, [step])

  // Step change: the content slides in from the side it came from (fade only with reduced motion),
  // and focus moves to the new step's heading.
  const shownStep = useRef(step)
  useLayoutEffect(() => {
    if (shownStep.current === step) return
    const dir = step > shownStep.current ? 1 : -1
    shownStep.current = step
    setAttempted(null)
    headingRef.current?.focus()
    const el = contentRef.current
    if (!el) return
    const tween = reduced
      ? gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: FADE_S, ease: 'power1.out' })
      : gsap.fromTo(el, { x: SLIDE_PX * dir, opacity: 0 }, { x: 0, opacity: 1, duration: SLIDE_S, ease: 'power2.out' })
    return () => void tween.progress(1).kill()
  }, [step, reduced])

  const goTo = (n: StepNumber) => setParams(stepParams(n))

  const focusFirstError = (found: StepErrors) => {
    const field = (['trees', 'name', 'dedication'] as const).find((f) => found[f])
    if (field) document.getElementById(FIELD_IDS[field])?.focus()
  }

  const submit = () => {
    if (submitting.current || trees === null) return
    if (maxReachableStep(draft) !== LAST_STEP) {
      goTo(maxReachableStep(draft))
      return
    }
    submitting.current = true
    recordForestOrder({
      source: 'donation',
      plot: plot.id,
      trees,
      m2: 0,
      name: draft.name.trim(),
      dedication: draft.dedication.trim() || undefined,
      certificate: nextCertificate(plot, loadMyForest()),
    })
    clearDraft()
    navigate('/my-forest', { state: { planted: true } })
  }

  const next = () => {
    if (step === LAST_STEP) {
      submit()
      return
    }
    const found = validateStep(step, draft)
    if (Object.keys(found).length > 0) {
      setAttempted(step)
      focusFirstError(found)
      return
    }
    goTo((step + 1) as StepNumber)
  }
  const back = () => step > 1 && goTo((step - 1) as StepNumber)

  const submitLabel = `Plant ${trees ?? 0} ${treesWord(trees ?? 0)} — demo, no payment`
  const stepProps = { draft, update, errors, headingRef }

  return (
    <div className="min-h-[calc(100dvh-4.5rem)] bg-charcoal text-ash-light">
      {/*
        < 768   one column: progress bar, plot image, step.
        768+    step tabs on top, the step, the plot aside under it (image and figures side by side).
        1120+   tabs on top; the aside beside the step, which keeps at least 560px.
        1280+   the vertical rail, the step (≥560px) and the aside: three columns.
      */}
      <Container className="grid grid-cols-1 gap-6 pt-4 pb-8 md:gap-y-10 md:pt-10 md:pb-20 lgx:grid-cols-[minmax(35rem,1fr)_minmax(18rem,22rem)] lgx:gap-x-10 xl:grid-cols-[12.5rem_minmax(35rem,1fr)_minmax(18rem,26.25rem)] xl:gap-x-12 xl:gap-y-12 xl:pt-12">
        <StepRail step={step} maxStep={maxStep} onGo={goTo} />
        <MobileProgress step={step} onBack={back} />

        <PlotAside
          plot={plot}
          trees={trees}
          project={step >= 2}
          className="md:row-start-3 lgx:col-start-2 lgx:row-start-2 xl:col-start-3 xl:row-start-1"
        />

        <section
          aria-label={`Step ${step} of ${LAST_STEP}: ${stepLabel(step)}`}
          className="min-w-0 md:row-start-2 lgx:col-start-1 xl:col-start-2 xl:row-start-1"
        >
          <div ref={contentRef} className="flex flex-col gap-7">
            {step === 1 && <PlotStep {...stepProps} />}
            {step === 2 && <TreesStep {...stepProps} />}
            {step === 3 && <CertificateStep {...stepProps} certificate={certificate} />}
            {step === 4 && <ReviewStep {...stepProps} />}
          </div>

          {/* Desktop actions; phones use the sticky bar below. */}
          <div className="mt-9 hidden flex-wrap items-center gap-3 md:flex">
            {step > 1 && (
              <PillButton variant="outline" size="lg" onClick={back}>
                Back
              </PillButton>
            )}
            <PillButton variant="lichen" size="lg" arrow={step < LAST_STEP} onClick={next}>
              {step < LAST_STEP ? 'Continue' : submitLabel}
            </PillButton>
          </div>

          <p className="mt-8 type-small text-on-dark-muted md:hidden">
            Plot, crews and figures are part of a concept. No money is taken.
          </p>
        </section>
      </Container>

      {/* Phones: total and the next action stay in reach. */}
      <div className="sticky bottom-0 z-10 border-t border-soot bg-charcoal px-4 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden">
        <div className="flex justify-between gap-4 type-mono">
          <span className="text-on-dark-muted">Total · demo</span>
          <span>{total !== null && trees !== null ? `${formatPrice(total)} · ${trees} ${treesWord(trees)}` : 'No amount yet'}</span>
        </div>
        <button
          type="button"
          onClick={next}
          className="mt-2.5 flex h-13 w-full cursor-pointer items-center justify-between gap-3 rounded-full bg-lichen px-5 text-left font-semibold text-fern transition-colors duration-200 hover:bg-ash-light active:translate-y-px motion-reduce:active:translate-y-0"
        >
          <span className="min-w-0">{step < LAST_STEP ? 'Continue' : submitLabel}</span>
          <ArrowRightIcon className="size-4 shrink-0" />
        </button>
      </div>
    </div>
  )
}
