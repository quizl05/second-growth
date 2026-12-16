/**
 * Hero particles: ash flakes and a few ember sparks rising over the burnt slope; inside the regrown area
 * (the lens, or right of the split line) the same particles render as pale pollen.
 *
 * One transparent canvas, one THREE.Points draw call, positions computed in the vertex shader from
 * per-particle seeds and time (no per-frame CPU updates). Loaded with a dynamic import so `three`
 * never blocks first paint.
 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  NormalBlending,
  OrthographicCamera,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three'

export interface RevealState {
  mode: 'lens' | 'split'
  /** Lens centre, percent of the hero (0–100). */
  lensX: number
  lensY: number
  /** Lens scale (radius multiplier); the base radius follows the CSS breakpoint below. */
  lensScale: number
  /** Split line, percent of the hero width. */
  splitX: number
}

export interface HeroParticlesOptions {
  canvas: HTMLCanvasElement
  /** The hero section: sized, observed for visibility, listened to for the pointer. */
  host: HTMLElement
  /** Read every frame; must be cheap (a plain object, no layout reads). */
  getReveal: () => RevealState
  ashCount?: number
  emberCount?: number
}

export interface HeroParticles {
  destroy: () => void
}

const MAX_DPR = 1.5
/** Mirrors --lens-base in index.css: 250px from 1280px wide, 200px below. */
const lensBase = (width: number) => (width >= 1280 ? 250 : 200)

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform vec2 uSize;
  uniform vec3 uLens;      // x, y, radius in px
  uniform float uMode;     // 0 lens, 1 split
  uniform float uSplit;    // split line x in px
  uniform vec3 uPointer;   // x, y in px, strength 0–1
  uniform float uDpr;

  attribute vec4 aSeed;    // x, y, speed, phase — all 0–1
  attribute float aKind;   // 0 ash, 1 ember

  varying float vInside;
  varying float vKind;
  varying float vAlpha;

  void main() {
    float margin = 48.0;
    vec2 span = uSize + margin * 2.0;

    // Rise: ash slowly, embers faster. Wrap vertically.
    float speed = mix(9.0, 26.0, aSeed.z) + aKind * mix(28.0, 52.0, aSeed.z);
    float y = mod(aSeed.y * span.y - uTime * speed, span.y) - margin;

    // Gentle sideways drift: two slow sines, the second varying with height.
    float sway = sin(uTime * (0.25 + aSeed.z * 0.45) + aSeed.w * 6.2832) * (8.0 + 16.0 * aSeed.w)
               + sin(uTime * 0.11 + y * 0.012 + aSeed.w * 12.0) * 7.0;
    float x = aSeed.x * span.x - margin + sway;
    vec2 p = vec2(x, y);

    // Drift away from the cursor.
    vec2 d = p - uPointer.xy;
    float dist = max(length(d), 0.001);
    p += (d / dist) * uPointer.z * (1.0 - smoothstep(0.0, 190.0, dist)) * 30.0;

    // Regrown area: inside the lens, or right of the split line.
    float inLens = 1.0 - smoothstep(uLens.z * 0.82, uLens.z * 1.08, length(p - uLens.xy));
    float inSplit = smoothstep(uSplit - 8.0, uSplit + 8.0, p.x);
    vInside = mix(inLens, inSplit, uMode);
    vKind = aKind;

    float flicker = aKind > 0.5 ? 0.55 + 0.45 * sin(uTime * (5.0 + aSeed.w * 9.0) + aSeed.x * 40.0) : 1.0;
    vAlpha = flicker * mix(0.45, 0.9, aSeed.w);

    float size = aKind > 0.5 ? mix(2.2, 4.2, aSeed.z) : mix(2.4, 6.5, aSeed.w);
    gl_PointSize = mix(size, size * 1.25, vInside) * uDpr;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0.0, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uAsh;
  uniform vec3 uEmber;
  uniform vec3 uPollen;

  varying float vInside;
  varying float vKind;
  varying float vAlpha;

  void main() {
    float r = length(gl_PointCoord - 0.5);
    float soft = 1.0 - smoothstep(0.18, 0.5, r);
    vec3 burnt = mix(uAsh, uEmber, vKind);
    vec3 col = mix(burnt, uPollen, vInside);
    // Embers glow brighter; pollen a touch brighter than ash.
    float a = soft * vAlpha * mix(1.0, 1.5, vKind * (1.0 - vInside)) * mix(1.0, 1.15, vInside);
    if (a < 0.01) discard;
    gl_FragColor = vec4(col, min(a, 1.0));
  }
`

function token(name: string): Color {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return new Color(value || '#ffffff')
}

/** Throws if WebGL cannot be initialised; the caller falls back to the particle images. */
export function createHeroParticles({ canvas, host, getReveal, ashCount = 250, emberCount = 24 }: HeroParticlesOptions): HeroParticles {
  // Default premultiplied alpha: three's NormalBlending writes premultiplied colour, which the page composites correctly.
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' })
  renderer.setClearColor(0x000000, 0)
  const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
  renderer.setPixelRatio(dpr)

  const scene = new Scene()
  // Pixel space, y down, matching the DOM.
  const camera = new OrthographicCamera(0, 1, 0, 1, -1, 1)

  const count = ashCount + emberCount
  const seeds = new Float32Array(count * 4)
  const kinds = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    seeds.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4)
    kinds[i] = i < ashCount ? 0 : 1
  }
  const geometry = new BufferGeometry()
  // Positions are computed in the shader; three still wants a position attribute for the draw count.
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3))
  geometry.setAttribute('aSeed', new BufferAttribute(seeds, 4))
  geometry.setAttribute('aKind', new BufferAttribute(kinds, 1))

  const pollen = token('--color-lichen').lerp(token('--color-mist'), 0.55)
  const uniforms = {
    uTime: { value: 0 },
    uSize: { value: [1, 1] as [number, number] },
    uLens: { value: [0, 0, 0] as [number, number, number] },
    uMode: { value: 0 },
    uSplit: { value: 0 },
    uPointer: { value: [-9999, -9999, 0] as [number, number, number] },
    uDpr: { value: dpr },
    uAsh: { value: token('--color-ash-light') },
    uEmber: { value: token('--color-ember') },
    uPollen: { value: pollen },
  }
  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: NormalBlending,
  })
  const points = new Points(geometry, material)
  points.frustumCulled = false
  scene.add(points)

  // ---- size ----
  let width = 1
  let height = 1
  const resize = () => {
    width = Math.max(1, host.clientWidth)
    height = Math.max(1, host.clientHeight)
    renderer.setSize(width, height, false)
    camera.right = width
    camera.bottom = height
    camera.updateProjectionMatrix()
    uniforms.uSize.value[0] = width
    uniforms.uSize.value[1] = height
  }
  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(host)

  // ---- pointer (eased strength so the push fades in and out) ----
  const pointer = { x: -9999, y: -9999, target: 0, strength: 0 }
  const onMove = (e: PointerEvent) => {
    const r = host.getBoundingClientRect()
    pointer.x = e.clientX - r.left
    pointer.y = e.clientY - r.top
    pointer.target = 1
  }
  const onLeave = () => {
    pointer.target = 0
  }
  host.addEventListener('pointermove', onMove)
  host.addEventListener('pointerleave', onLeave)

  // ---- loop: runs only while the hero is on screen and the tab is visible ----
  let onScreen = true
  let last = 0
  let running = false
  const frame = (now: number) => {
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0
    last = now
    uniforms.uTime.value += dt
    pointer.strength += (pointer.target - pointer.strength) * Math.min(1, dt * 4)
    const p = uniforms.uPointer.value
    p[0] = pointer.x
    p[1] = pointer.y
    p[2] = pointer.strength

    const reveal = getReveal()
    uniforms.uMode.value = reveal.mode === 'split' ? 1 : 0
    const l = uniforms.uLens.value
    l[0] = (reveal.lensX / 100) * width
    l[1] = (reveal.lensY / 100) * height
    l[2] = lensBase(width) * reveal.lensScale
    uniforms.uSplit.value = (reveal.splitX / 100) * width

    renderer.render(scene, camera)
  }
  const update = () => {
    const shouldRun = onScreen && document.visibilityState === 'visible'
    if (shouldRun === running) return
    running = shouldRun
    last = 0
    renderer.setAnimationLoop(running ? frame : null)
  }
  const io = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    update()
  })
  io.observe(host)
  document.addEventListener('visibilitychange', update)
  update()

  return {
    destroy() {
      renderer.setAnimationLoop(null)
      io.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', update)
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
