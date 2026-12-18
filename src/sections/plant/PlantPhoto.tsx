import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { useFinePointer, usePrefersReducedMotion } from '../../hooks/useMediaQuery.ts'
import { KEEP_SCROLL } from '../../hooks/useScrollReset.ts'
import { cn } from '../../lib/cn.ts'
import { getPlant, plants } from '../../lib/content.ts'
import { plantImageSets, plantThumb, preloadImage } from '../../lib/images.ts'
import type { Plant, PlantSlug } from '../../lib/types.ts'

gsap.registerPlugin(useGSAP)

/** Cross-fade between two plants on the same clearing. */
const FADE_S = 0.4
/** Pointer parallax: the scene is scaled up so a max shift never shows an edge. */
const PARALLAX_SCALE = 1.04
const PARALLAX_MAX_PX = 10

const plantName = (p: Plant) => p.name.join(' ')
const forestSet = (p: Plant) => plantImageSets(p).forest
/** The photo fills half the page from 1024, the full width below. */
const FOREST_SIZES = '(min-width: 1024px) 50vw, 100vw'
const load = (p: Plant) => {
  const { src, srcSet } = forestSet(p)
  return preloadImage(src, srcSet, FOREST_SIZES)
}
const prefetch = (p: Plant) => void load(p)

/** base = the photo on screen; top = the next one fading in over it. */
interface Layers {
  base: PlantSlug
  top: PlantSlug | null
}

/**
 * Keeps the photo one step behind the route: when the slug changes, the new forest photo is loaded and
 * decoded, faded in over the old one, and only then reported via onShown (so the text swaps after).
 * A switch mid-fade promotes the half-faded photo and starts the next fade from there.
 */
function useCrossfade(target: Plant, onShown: (slug: PlantSlug) => void) {
  const [layers, setLayers] = useState<Layers>({ base: target.slug, top: null })
  // Source of truth for async callbacks; React state mirrors it for rendering.
  const layersRef = useRef(layers)
  const topRef = useRef<HTMLImageElement>(null)
  const tween = useRef<gsap.core.Tween | null>(null)

  const commit = useCallback(
    (next: Layers) => {
      layersRef.current = next
      setLayers(next)
      if (!next.top) onShown(next.base)
    },
    [onShown],
  )

  useEffect(() => {
    const slug = target.slug
    let cancelled = false
    const current = layersRef.current
    if (current.top) {
      tween.current?.kill()
      commit({ base: current.top, top: null })
    }
    load(target).then(() => {
      if (cancelled) return
      const now = layersRef.current
      if (now.base !== slug && now.top !== slug) commit({ base: now.base, top: slug })
    })
    return () => {
      cancelled = true
    }
  }, [target, commit])

  // Fade the new top layer in before it is ever painted at full opacity.
  useLayoutEffect(() => {
    const el = topRef.current
    const top = layers.top
    if (!el || !top) return
    tween.current = gsap.fromTo(
      el,
      { opacity: 0 },
      { opacity: 1, duration: FADE_S, ease: 'power1.inOut', onComplete: () => commit({ base: top, top: null }) },
    )
  }, [layers.top, commit])

  useEffect(() => () => void tween.current?.kill(), [])

  return { layers, topRef }
}

/** Subtle pointer parallax on the scene (mouse only, motion allowed). */
function useParallax(frameRef: RefObject<HTMLDivElement | null>, sceneRef: RefObject<HTMLDivElement | null>, enabled: boolean) {
  useGSAP(
    () => {
      const frame = frameRef.current
      const scene = sceneRef.current
      if (!frame || !scene || !enabled) return
      gsap.set(scene, { scale: PARALLAX_SCALE })
      const opts = { duration: 0.8, ease: 'power3.out' }
      const toX = gsap.quickTo(scene, 'x', opts)
      const toY = gsap.quickTo(scene, 'y', opts)
      let rect = frame.getBoundingClientRect()
      const enter = () => {
        rect = frame.getBoundingClientRect()
      }
      const move = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return
        const nx = (e.clientX - rect.left) / rect.width - 0.5
        const ny = (e.clientY - rect.top) / rect.height - 0.5
        // Against the pointer, like the hero layers.
        toX(-nx * 2 * PARALLAX_MAX_PX)
        toY(-ny * 2 * PARALLAX_MAX_PX)
      }
      const leave = () => {
        toX(0)
        toY(0)
      }
      frame.addEventListener('pointerenter', enter)
      frame.addEventListener('pointermove', move)
      frame.addEventListener('pointerleave', leave)
      return () => {
        frame.removeEventListener('pointerenter', enter)
        frame.removeEventListener('pointermove', move)
        frame.removeEventListener('pointerleave', leave)
      }
    },
    { dependencies: [enabled], revertOnUpdate: true },
  )
}

/**
 * Thumbnail strip: every plant on the same clearing. Links with a roving tabindex (one tab stop;
 * ← → Home End move between them). Hover or focus starts loading that plant's full photo.
 */
function ClearingStrip({ current }: { current: PlantSlug }) {
  const currentIndex = plants.findIndex((p) => p.slug === current)
  const [focusIndex, setFocusIndex] = useState(currentIndex)
  const listRef = useRef<HTMLUListElement>(null)
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([])
  const reduced = usePrefersReducedMotion()

  // Follow the route (thumbnail click, back/forward) and keep the current thumbnail in view, scrolling
  // only the strip itself so the page never moves.
  useEffect(() => {
    setFocusIndex(currentIndex)
    const list = listRef.current
    const item = linkRefs.current[currentIndex]?.parentElement
    if (!list || !item || list.scrollWidth <= list.clientWidth) return
    list.scrollTo({
      left: item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2,
      behavior: reduced ? 'auto' : 'smooth',
    })
  }, [currentIndex, reduced])

  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const last = plants.length - 1
    let next: number
    if (e.key === 'ArrowRight') next = focusIndex === last ? 0 : focusIndex + 1
    else if (e.key === 'ArrowLeft') next = focusIndex === 0 ? last : focusIndex - 1
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = last
    else return
    e.preventDefault()
    setFocusIndex(next)
    // preventScroll: moving focus along the strip must never move the page.
    linkRefs.current[next]?.focus({ preventScroll: true })
  }

  return (
    <nav aria-label="Same clearing, different plant" className="absolute inset-x-3 bottom-3 hud-glass rounded-card p-2 md:inset-x-4 md:bottom-4 md:p-2.5">
      <ul
        ref={listRef}
        onKeyDown={onKeyDown}
        // Sideways gestures scroll the strip natively; vertical wheel still scrolls the page through Lenis.
        data-lenis-prevent-horizontal
        className="relative flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {plants.map((p, i) => {
          const isCurrent = p.slug === current
          return (
            <li key={p.slug} className="shrink-0 p-0.5">
              <Link
                ref={(el) => {
                  linkRefs.current[i] = el
                }}
                to={`/shop/${p.slug}`}
                preventScrollReset
                state={KEEP_SCROLL}
                tabIndex={i === focusIndex ? 0 : -1}
                aria-current={isCurrent ? 'page' : undefined}
                aria-label={plantName(p)}
                onFocus={() => {
                  setFocusIndex(i)
                  prefetch(p)
                }}
                onPointerEnter={() => prefetch(p)}
                className={cn(
                  'block h-20 w-16 overflow-hidden rounded-panel bg-olive ring-2 transition-opacity duration-200 ease-out',
                  isCurrent ? 'opacity-100 ring-lichen' : 'opacity-70 ring-transparent hover:opacity-100',
                )}
              >
                <img src={plantThumb(p)} alt="" width={128} height={160} decoding="async" className="size-full object-cover" />
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

interface PlantPhotoProps {
  /** The plant the route asks for. */
  target: Plant
  /** Called once the photo on screen is the given plant (after its fade). */
  onShown: (slug: PlantSlug) => void
  className?: string
}

/** Big forest photo on the shared clearing, the "same clearing" tag and the thumbnail strip. */
export default function PlantPhoto({ target, onShown, className }: PlantPhotoProps) {
  const reduced = usePrefersReducedMotion()
  const finePointer = useFinePointer()
  const frameRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  const { layers, topRef } = useCrossfade(target, onShown)
  useParallax(frameRef, sceneRef, finePointer && !reduced)

  const stack = layers.top ? [layers.base, layers.top] : [layers.base]

  return (
    <div
      ref={frameRef}
      data-reveal="media"
      className={cn('relative aspect-4/5 overflow-hidden rounded-card bg-fern lg:aspect-auto lg:min-h-[53.75rem]', className)}
    >
      {/* Scaled by the scroll reveal; the scene inside it carries the pointer parallax. */}
      <div data-reveal-scale="" className="absolute inset-0">
        <div ref={sceneRef} className="absolute inset-0">
          {stack.map((slug, i) => {
            const p = getPlant(slug)!
            const isTop = i === stack.length - 1
            return (
              <img
                key={slug}
                ref={i === 1 ? topRef : undefined}
                src={forestSet(p).src}
                srcSet={forestSet(p).srcSet}
                sizes={FOREST_SIZES}
                alt={isTop ? `${plantName(p)} in a mossy forest clearing` : ''}
                width={forestSet(p).width}
                height={forestSet(p).height}
                decoding="async"
                fetchPriority={i === 0 ? 'high' : undefined}
                className="absolute inset-0 size-full object-cover"
              />
            )
          })}
        </div>
      </div>
      <span className="absolute top-4 left-4 hud-glass rounded-xs px-3 py-2 type-mono md:top-5 md:left-5">
        Same clearing · different plant
      </span>
      <ClearingStrip current={target.slug} />
    </div>
  )
}
