import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/*
  Scroll reveals, declared in markup and armed per page once the page transition has settled.

    data-reveal="lines"  headline: each [data-line] rises out of its own clip (italic lines a beat later)
    data-reveal="media"  photo frame: clips in from the bottom while its image settles from 1.08 to 1
    data-reveal="fade"   panel (HUD, certificate): fades up 24px
    data-reveal="rule"   hairline: draws left to right
    data-reveal="group"  container: its [data-reveal-item]s fade up 24px, staggered within each row
    data-reveal-delay="0.4"  extra delay in seconds

  Hidden state: CSS hides un-armed targets only under html.js-reveal (set by script, and only with
  motion allowed), so with JS off or reduced motion nothing is ever hidden. Arming swaps that for
  inline transforms/clips in the same frame. Transforms, clips and opacity only: no layout shift.
  Content that mounts later (a step change, a thumbnail switch) is shown as it is, without a reveal.
*/

const START = 'top 85%'
const RISE_Y = 24

function delayOf(el: Element): number {
  return Number((el as HTMLElement).dataset.revealDelay) || 0
}

/** The page's context while arming: tweens started later, by triggers, join it so cleanup reverts them too. */
let ctx: gsap.Context | null = null

/** One trigger per target, played once when its top crosses 85% of the viewport (or is past it). */
function onEnter(el: Element, play: () => void): void {
  const owner = ctx
  ScrollTrigger.create({ trigger: el, start: START, once: true, onEnter: () => void owner?.add(play) })
}

function armLines(el: HTMLElement): void {
  const lines = [...el.querySelectorAll<HTMLElement>('[data-line]')]
  const inners = lines.map((line) => line.firstElementChild as HTMLElement | null)
  // Room around each line for ascenders, descenders and italic overhang; the risen text sits below it.
  gsap.set(lines, { clipPath: 'inset(-0.18em -0.4em -0.24em -0.4em)' })
  gsap.set(inners, { yPercent: 125 })
  const base = delayOf(el)
  onEnter(el, () => {
    let italicSeen = false
    inners.forEach((inner, i) => {
      if (!inner) return
      if (!italicSeen && getComputedStyle(inner).fontStyle === 'italic') italicSeen = true
      gsap.to(inner, {
        yPercent: 0,
        duration: 0.9,
        ease: 'power4.out',
        delay: base + i * 0.08 + (italicSeen ? 0.12 : 0),
        onComplete: () => {
          gsap.set(inner, { clearProps: 'transform' })
          gsap.set(lines[i], { clearProps: 'clipPath' })
        },
      })
    })
  })
}

function armMedia(el: HTMLElement): void {
  const marked = el.querySelectorAll<HTMLElement>('[data-reveal-scale]')
  const scaled = marked.length ? [...marked] : [...el.querySelectorAll<HTMLElement>(':scope > img')]
  const round = getComputedStyle(el).borderTopLeftRadius
  const clip = (top: string) => `inset(${top} 0% 0% 0%${round && round !== '0px' ? ` round ${round}` : ''})`
  gsap.set(el, { clipPath: clip('100%') })
  gsap.set(scaled, { scale: 1.08 })
  onEnter(el, () => {
    const delay = delayOf(el)
    gsap.to(el, {
      clipPath: clip('0%'),
      duration: 1.1,
      ease: 'power3.inOut',
      delay,
      onComplete: () => void gsap.set(el, { clearProps: 'clipPath' }),
    })
    gsap.to(scaled, {
      scale: 1,
      duration: 1.4,
      ease: 'power3.out',
      delay,
      onComplete: () => void gsap.set(scaled, { clearProps: 'transform' }),
    })
  })
}

function armFade(el: HTMLElement): void {
  gsap.set(el, { opacity: 0, y: RISE_Y })
  onEnter(el, () =>
    gsap.to(el, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', delay: delayOf(el), clearProps: 'opacity,transform' }),
  )
}

function armRule(el: HTMLElement): void {
  gsap.set(el, { scaleX: 0, transformOrigin: '0% 50%' })
  onEnter(el, () =>
    gsap.to(el, { scaleX: 1, duration: 1, ease: 'power3.inOut', delay: delayOf(el) + 0.15, clearProps: 'transform,transformOrigin' }),
  )
}

function armGroup(el: HTMLElement): void {
  const items = [...el.querySelectorAll<HTMLElement>('[data-reveal-item]')]
  if (!items.length) return
  gsap.set(items, { opacity: 0, y: RISE_Y })
  const delay = delayOf(el)
  const owner = ctx
  // Items that cross the line together (a row) come in as one batch, 0.06 s apart.
  ScrollTrigger.batch(items, {
    start: START,
    once: true,
    onEnter: (batch) =>
      void owner?.add(() =>
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          duration: 0.7,
          ease: 'power3.out',
          stagger: 0.06,
          delay,
          overwrite: true,
          clearProps: 'opacity,transform',
        }),
      ),
  })
}

const ARM: Record<string, (el: HTMLElement) => void> = {
  lines: armLines,
  media: armMedia,
  fade: armFade,
  rule: armRule,
  group: armGroup,
}

function motionAllowed(): boolean {
  return document.documentElement.classList.contains('js-reveal')
}

/** Arms every reveal under `root`. Returns a cleanup that reverts the inline states and kills the triggers. */
export function armReveals(root: HTMLElement): () => void {
  const armed: HTMLElement[] = []
  const markArmed = (el: HTMLElement) => {
    el.setAttribute('data-reveal-armed', '')
    armed.push(el)
  }

  const pageCtx = gsap.context(() => {})
  ctx = pageCtx
  pageCtx.add(() => {
    const targets = root.querySelectorAll<HTMLElement>('[data-reveal]:not([data-reveal-armed])')
    targets.forEach((el) => {
      if (motionAllowed()) ARM[el.dataset.reveal ?? '']?.(el)
      markArmed(el)
    })
  })
  ctx = null

  // Later content is shown as it is.
  const mutations = new MutationObserver((records) => {
    for (const record of records) {
      record.addedNodes.forEach((node) => {
        if (!(node instanceof HTMLElement)) return
        const found = node.matches('[data-reveal]') ? [node] : []
        found.push(...node.querySelectorAll<HTMLElement>('[data-reveal]'))
        found.forEach((el) => {
          if (!el.hasAttribute('data-reveal-armed')) markArmed(el)
        })
      })
    }
  })
  mutations.observe(root, { childList: true, subtree: true })

  // Images and fonts settle the layout after arming: keep trigger positions current.
  let refreshTimer = 0
  const resize = new ResizeObserver(() => {
    window.clearTimeout(refreshTimer)
    refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 150)
  })
  resize.observe(root)

  // Reduced motion switched on while the page is open: drop every pending reveal, so nothing waits hidden.
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  const onMotionChange = () => {
    if (reducedQuery.matches) pageCtx.revert()
  }
  reducedQuery.addEventListener('change', onMotionChange)

  return () => {
    reducedQuery.removeEventListener('change', onMotionChange)
    window.clearTimeout(refreshTimer)
    resize.disconnect()
    mutations.disconnect()
    pageCtx.revert()
    armed.forEach((el) => el.removeAttribute('data-reveal-armed'))
  }
}
