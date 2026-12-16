import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.tsx'
import ForestPage from './pages/ForestPage.tsx'
import ShopPage from './pages/ShopPage.tsx'
import PlantPage from './pages/PlantPage.tsx'
import PlantATreePage from './pages/PlantATreePage.tsx'
import MyForestPage from './pages/MyForestPage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'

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
