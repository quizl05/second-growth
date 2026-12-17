import gsap from 'gsap'
import { getLensEdgePath, getLensMaskUrl, MASK_EXTENT, supportsMaskImage } from './lensMask.ts'

/*
  "Regrowth" page transition.

  When the URL moves to another page (pushState, replaceState or popstate: before React renders the new
  route), the shell (header + main) is cloned into a fixed layer at the exact scroll position: the old
  page, frozen. The new page renders in the live shell on top of it and
  is revealed through the hero's noise mask, growing from the click point (centre for back/forward and
  keyboard) until it covers the viewport. A thin lichen ring rides the mask edge for the first half.
  Scroll jumps to top (or restores) in the same commit, under the frozen copy, so it is never seen.

  Reduced motion: a 0.2 s cross-fade of the new shell over the frozen copy.
  Reveals (lib/reveal.ts) wait for onSettled, so in-view content moves only once the mask is gone.
*/

const GROW_S = 0.7
const FADE_S = 0.2
/** The mask is solid out to at least ~0.43 radii; size the end so that inner core covers the far corner. */
const SOLID_CORE = 0.42
/** A click this recent started the navigation; older presses count as "no point" (centre). */
const PRESS_MAX_AGE_MS = 1500
/** A frozen copy no page has picked up by then is dropped. */
const ORPHAN_MS = 2000

type Point = { x: number; y: number }

let lastPress: (Point & { t: number }) | null = null
let snapshot: HTMLElement | null = null
let ring: SVGSVGElement | null = null
let shellInUse: HTMLElement | null = null
let tween: gsap.core.Animation | null = null
let ringTween: gsap.core.Tween | null = null
let running = false
let queued: string | null = null
let navigateTo: ((to: string) => void) | null = null
const settleListeners = new Set<() => void>()

/** Route identity for transitions: /shop/:slug counts as one page (thumbnail switches keep their own fade). */
export function transitionKey(pathname: string): string {
  return pathname.startsWith('/shop/') ? '/shop/:slug' : pathname
}

export function isTransitioning(): boolean {
  return running || snapshot !== null
}

/** Runs `cb` once no transition is pending or running (right away if idle). Returns an unsubscribe. */
export function onSettled(cb: () => void): () => void {
  if (!isTransitioning()) {
    cb()
    return () => {}
  }
  settleListeners.add(cb)
  return () => settleListeners.delete(cb)
}

export function registerNavigate(fn: ((to: string) => void) | null): void {
  navigateTo = fn
}

/** Document click (capture): remembers where the press was, and queues link clicks while a transition runs. */
export function handleDocumentClick(e: MouseEvent): void {
  // detail 0 = keyboard (Enter on a link, implicit form submit): no point, the mask grows from the centre.
  lastPress = e.detail === 0 ? null : { x: e.clientX, y: e.clientY, t: performance.now() }
  if (!isTransitioning()) return
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href]') : null
  if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return
  const url = new URL(link.href, window.location.href)
  if (url.origin !== window.location.origin) return
  if (url.pathname === window.location.pathname && url.hash) return // in-page anchor
  e.preventDefault()
  e.stopPropagation()
  const to = url.pathname + url.search + url.hash
  // Last click wins; a click on where we are already going is not a second navigation.
  queued = to === window.location.pathname + window.location.search + window.location.hash ? null : to
}

function pressPoint(fromCentre: boolean): Point {
  const press = lastPress
  lastPress = null
  if (!fromCentre && press && performance.now() - press.t < PRESS_MAX_AGE_MS) return { x: press.x, y: press.y }
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 }
}

let installed = false
let lastPathname = ''

/**
 * Freezes the old page whenever the URL moves to another page. React Router renders navigations in a
 * transition, after the URL has changed: by the time the old page unmounts its DOM is gone, so the copy
 * is taken here, while it is still on screen. Call once, before the router mounts.
 */
export function installPageTransitions(): void {
  if (installed) return
  installed = true
  lastPathname = window.location.pathname
  const beforeChange = (nextPathname: string) => {
    const shell = document.querySelector<HTMLElement>('[data-page-shell]')
    if (shell && transitionKey(nextPathname) !== transitionKey(lastPathname)) freezeOldPage(shell)
    lastPathname = nextPathname
  }
  for (const method of ['pushState', 'replaceState'] as const) {
    const original = history[method]
    history[method] = function (this: History, data: unknown, unused: string, url?: string | URL | null) {
      if (url != null) beforeChange(new URL(url, window.location.href).pathname)
      return original.call(this, data, unused, url)
    }
  }
  // Registered before the router's own listener; either way the router renders after this returns.
  window.addEventListener('popstate', () => beforeChange(window.location.pathname))
}

/** Old page, still on screen: freeze a copy of it under the shell. */
function freezeOldPage(shell: HTMLElement): void {
  if (isTransitioning()) finish(false)
  const rect = shell.getBoundingClientRect()
  const clone = shell.cloneNode(true) as HTMLElement

  // Canvases clone empty; copy what can be copied (WebGL without a preserved buffer stays blank).
  const from = shell.querySelectorAll('canvas')
  clone.querySelectorAll('canvas').forEach((canvas, i) => {
    try {
      canvas.getContext('2d')?.drawImage(from[i], 0, 0)
    } catch {
      /* tainted or lost context: leave it empty */
    }
  })
  clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'))
  clone.removeAttribute('id')
  clone.classList.remove('page-entering')
  clone.style.width = `${rect.width}px`
  clone.style.marginLeft = `${rect.left}px`

  const layer = document.createElement('div')
  layer.className = 'page-snapshot'
  layer.setAttribute('aria-hidden', 'true')
  layer.inert = true
  layer.append(clone)
  document.body.append(layer)
  // Its own scroll position, so sticky parts of the old page stay where they were.
  layer.scrollTop = Math.max(0, -rect.top)
  snapshot = layer

  // Safety: if no new page picks it up (it always should, within a render), drop it.
  window.setTimeout(() => {
    if (snapshot === layer && !running) finish(false)
  }, ORPHAN_MS)
}

/** New page mounted (same commit, before paint): hide it behind the mask and grow it in. */
export function revealNewPage(shell: HTMLElement, fromCentre: boolean): void {
  if (!snapshot || running) return
  running = true
  shellInUse = shell
  const point = pressPoint(fromCentre)
  shell.classList.add('page-entering')

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    tween = gsap.fromTo(shell, { opacity: 0 }, { opacity: 1, duration: FADE_S, ease: 'none', onComplete: () => finish(true) })
    return
  }

  const w = window.innerWidth
  const h = window.innerHeight
  const far = Math.max(
    Math.hypot(point.x, point.y),
    Math.hypot(w - point.x, point.y),
    Math.hypot(point.x, h - point.y),
    Math.hypot(w - point.x, h - point.y),
  )
  const state = { r: 0 }
  const useMask = supportsMaskImage()
  if (useMask) {
    const url = `url("${getLensMaskUrl()}")`
    shell.style.setProperty('mask-image', url)
    shell.style.setProperty('-webkit-mask-image', url)
    shell.style.setProperty('mask-repeat', 'no-repeat')
    shell.style.setProperty('-webkit-mask-repeat', 'no-repeat')
  }

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('class', 'page-ring')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', getLensEdgePath())
  path.setAttribute('vector-effect', 'non-scaling-stroke')
  svg.append(path)
  document.body.append(svg)
  ring = svg

  const apply = () => {
    // The shell moves when scroll jumps or the page wheels mid-transition; the point stays put on screen.
    const box = shell.getBoundingClientRect()
    if (useMask) {
      const size = state.r * 2 * MASK_EXTENT
      const pos = `${point.x - box.left - size / 2}px ${point.y - box.top - size / 2}px`
      shell.style.setProperty('mask-size', `${size}px ${size}px`)
      shell.style.setProperty('-webkit-mask-size', `${size}px ${size}px`)
      shell.style.setProperty('mask-position', pos)
      shell.style.setProperty('-webkit-mask-position', pos)
    } else {
      shell.style.clipPath = `circle(${state.r * SOLID_CORE}px at ${point.x - box.left}px ${point.y - box.top}px)`
    }
    path.setAttribute('transform', `translate(${point.x} ${point.y}) scale(${state.r})`)
  }
  apply()

  tween = gsap.to(state, {
    r: far / SOLID_CORE,
    duration: GROW_S,
    ease: 'power3.inOut',
    onUpdate: apply,
    onComplete: () => finish(true),
  })
  // The ring rides the edge for the first half, then fades out.
  ringTween = gsap.to(svg, { opacity: 0, duration: GROW_S * 0.2, delay: GROW_S * 0.32, ease: 'power1.out' })
}

/** Tear down. `natural`: it ran to the end, so focus the new page and play any queued click. */
function finish(natural: boolean): void {
  tween?.kill()
  ringTween?.kill()
  tween = ringTween = null
  snapshot?.remove()
  ring?.remove()
  snapshot = null
  ring = null
  const shell = shellInUse
  shellInUse = null
  if (shell) {
    shell.classList.remove('page-entering')
    for (const prop of ['mask-image', 'mask-repeat', 'mask-size', 'mask-position']) {
      shell.style.removeProperty(prop)
      shell.style.removeProperty(`-webkit-${prop}`)
    }
    shell.style.removeProperty('clip-path')
    shell.style.removeProperty('opacity')
  }
  running = false

  if (natural && shell) {
    // The page's own effects set document.title on mount, so it is already current here.
    const heading = shell.querySelector<HTMLElement>('main h1')
    if (heading) {
      if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1')
      heading.focus({ preventScroll: true })
    }
  }

  const listeners = [...settleListeners]
  settleListeners.clear()
  listeners.forEach((cb) => cb())

  if (natural && queued) {
    const to = queued
    queued = null
    navigateTo?.(to)
  } else if (!natural) {
    queued = null
  }
}
