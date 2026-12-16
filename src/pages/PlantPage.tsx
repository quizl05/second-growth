import { useParams } from 'react-router-dom'
import { getPlant } from '../lib/content.ts'
import { plantImages } from '../lib/images.ts'
import Placeholder from './Placeholder.tsx'
import NotFoundPage from './NotFoundPage.tsx'

export default function PlantPage() {
  const { slug } = useParams()
  const plant = slug ? getPlant(slug) : undefined
  if (!plant) return <NotFoundPage />

  // Stage 1 smoke test: proves the loader and image map resolve. Replaced in Stage 8.
  const images = plantImages(plant)
  return (
    <Placeholder route={`/shop/${plant.slug}`} title={plant.name.join(' ')}>
      <div className="mt-6 flex gap-4">
        <img src={images.studio} alt={`${plant.name.join(' ')} on a sage studio background`} className="w-40" />
        <img src={images.forest} alt={`${plant.name.join(' ')} in a mossy forest clearing`} className="w-40" />
      </div>
    </Placeholder>
  )
}
