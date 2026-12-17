import Placeholder from './Placeholder.tsx'
import { useDocumentTitle } from '../hooks/useDocumentTitle.ts'

export default function NotFoundPage() {
  useDocumentTitle('Page not found')
  return <Placeholder route="404" title="Nothing grows here yet" />
}
