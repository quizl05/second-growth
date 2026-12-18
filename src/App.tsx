import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.tsx'
import ForestPage from './pages/ForestPage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'

// Everything but the forest hero is split per route; the chunks are fetched once the page is idle
// (see prefetchRoutes), so a first click rarely waits and never delays the hero.
const loaders = {
  shop: () => import('./pages/ShopPage.tsx'),
  plantPage: () => import('./pages/PlantPage.tsx'),
  plantFlow: () => import('./pages/PlantATreePage.tsx'),
  myForest: () => import('./pages/MyForestPage.tsx'),
}
const ShopPage = lazy(loaders.shop)
const PlantPage = lazy(loaders.plantPage)
const PlantATreePage = lazy(loaders.plantFlow)
const MyForestPage = lazy(loaders.myForest)

function prefetchRoutes() {
  const run = () => Object.values(loaders).forEach((load) => void load())
  const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 2000))
  const start = () => idle(run)
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start, { once: true })
}
if (typeof window !== 'undefined') prefetchRoutes()

// Temporary primitives sheet (Stage 2). Dev only: tree-shaken out of production builds.
const DevPage = import.meta.env.DEV ? lazy(() => import('./pages/DevPage.tsx')) : null

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<ForestPage />} />
        <Route path="/shop" element={<ShopPage />} />
        <Route path="/shop/:slug" element={<PlantPage />} />
        <Route path="/plant" element={<PlantATreePage />} />
        <Route path="/my-forest" element={<MyForestPage />} />
        {DevPage && (
          <Route
            path="/dev"
            element={
              <Suspense fallback={null}>
                <DevPage />
              </Suspense>
            }
          />
        )}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
