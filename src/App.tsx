import { Route, Routes } from 'react-router-dom'
import ForestPage from './pages/ForestPage.tsx'
import ShopPage from './pages/ShopPage.tsx'
import PlantPage from './pages/PlantPage.tsx'
import PlantATreePage from './pages/PlantATreePage.tsx'
import MyForestPage from './pages/MyForestPage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<ForestPage />} />
      <Route path="/shop" element={<ShopPage />} />
      <Route path="/shop/:slug" element={<PlantPage />} />
      <Route path="/plant" element={<PlantATreePage />} />
      <Route path="/my-forest" element={<MyForestPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
