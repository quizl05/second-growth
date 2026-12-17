import ForestHero from '../sections/ForestHero.tsx'
import { useDocumentTitle } from '../hooks/useDocumentTitle.ts'

export default function ForestPage() {
  useDocumentTitle('Forest')
  return <ForestHero />
}
