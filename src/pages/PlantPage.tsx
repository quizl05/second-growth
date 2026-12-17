import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import Container from '../components/Container.tsx'
import { getPlant } from '../lib/content.ts'
import type { Plant, PlantSlug } from '../lib/types.ts'
import PlantDetails from '../sections/plant/PlantDetails.tsx'
import PlantPhoto from '../sections/plant/PlantPhoto.tsx'
import NotFoundPage from './NotFoundPage.tsx'

/**
 * /shop/:slug. Stays mounted while the slug changes between plants, so the photo can cross-fade:
 * the photo follows the route; the text follows the photo (it swaps once the fade has finished).
 */
function PlantView({ plant }: { plant: Plant }) {
  const [shownSlug, setShownSlug] = useState<PlantSlug>(plant.slug)
  const shown = getPlant(shownSlug) ?? plant

  useEffect(() => {
    const previous = document.title
    document.title = `${plant.name.join(' ')} — Second Growth`
    return () => {
      document.title = previous
    }
  }, [plant])

  return (
    <Container className="grid grid-cols-1 gap-8 pt-4 pb-20 md:pt-6 lg:grid-cols-12 lg:gap-12 lg:pt-10 lg:pb-24">
      <PlantPhoto target={plant} onShown={setShownSlug} className="lg:col-span-7" />
      <PlantDetails key={shown.slug} plant={shown} className="lg:col-span-5" />
    </Container>
  )
}

export default function PlantPage() {
  const { slug } = useParams()
  const plant = slug ? getPlant(slug) : undefined
  if (!plant) return <NotFoundPage />
  return <PlantView plant={plant} />
}
