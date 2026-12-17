import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Container from '../components/Container.tsx'
import Toast, { useToast } from '../components/Toast.tsx'
import { summarise } from '../lib/myForest.ts'
import CertificateCard, { certificateText } from '../sections/my-forest/CertificateCard.tsx'
import GrowthStages from '../sections/my-forest/GrowthStages.tsx'
import MyForestHero, { EmptyForestHero } from '../sections/my-forest/MyForestHero.tsx'
import OrderHistory from '../sections/my-forest/OrderHistory.tsx'
import { resetMyForest, useMyForestRecord } from '../state/myForestStore.ts'

const treesWord = (n: number) => (n === 1 ? 'tree' : 'trees')

export default function MyForestPage() {
  const record = useMyForestRecord()
  const summary = useMemo(() => summarise(record), [record])
  const { toast, show, hide } = useToast()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const previous = document.title
    document.title = 'My forest — Second Growth'
    return () => {
      document.title = previous
    }
  }, [])

  // Arriving from "Plant a tree": confirm once, then drop the flag so a reload doesn't repeat it.
  const planted = (location.state as { planted?: boolean } | null)?.planted === true
  useEffect(() => {
    if (!planted || !summary) return
    const latest = summary.history[0]
    show(`Planted: ${latest.trees} ${treesWord(latest.trees)} on ${latest.plot}. Demo, no payment taken.`)
    navigate('.', { replace: true, state: null })
    // Only on arrival.
  }, [planted])

  const share = useCallback(async () => {
    if (!summary) return
    const text = certificateText(summary.certificate)
    const url = `${window.location.origin}/my-forest`
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'My Second Growth certificate', text, url })
        return
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        // Share failed for another reason: fall through to the clipboard.
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`)
      show('Certificate text copied. Paste it anywhere to share.')
    } catch {
      show('Couldn’t reach the clipboard. Select the certificate text to copy it.')
    }
  }, [summary, show])

  const reset = useCallback(() => {
    resetMyForest()
    show('Demo data reset. Nothing planted yet.')
    // The page becomes the empty state; start the reader at its heading.
    requestAnimationFrame(() => headingRef.current?.focus())
  }, [show])

  return (
    <>
      {summary ? (
        <>
          <MyForestHero summary={summary} headingRef={headingRef} />
          <Container className="flex flex-col gap-16 pt-14 pb-20 md:gap-20 md:pt-16 md:pb-24">
            <div className="flex flex-wrap items-start gap-x-12 gap-y-12">
              <GrowthStages summary={summary} className="flex-[999_1_35rem]" />
              <CertificateCard
                cert={summary.certificate}
                onDownload={() => window.print()}
                onShare={share}
                className="flex-[1_1_27rem] lg:max-w-[28.75rem]"
              />
            </div>
            <OrderHistory rows={summary.history} onReset={reset} />
          </Container>
        </>
      ) : (
        <EmptyForestHero headingRef={headingRef} />
      )}
      <Toast toast={toast} onDone={hide} />
    </>
  )
}
