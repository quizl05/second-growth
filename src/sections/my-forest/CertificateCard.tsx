import { createPortal } from 'react-dom'
import PillButton from '../../components/PillButton.tsx'
import { cn } from '../../lib/cn.ts'
import type { Certificate } from '../../lib/myForest.ts'

/** "Nikita D." stays as it is; "Nikita" gets its full stop. */
const withFullStop = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`)

/** One line of text for Share and the clipboard. */
export function certificateText(cert: Certificate): string {
  return `${cert.lead}, planted on a burnt slope (${cert.plot.id} ${cert.plot.name}) for ${withFullStop(cert.name)} Certificate No. ${cert.number}, Second Growth. A concept: no money was taken.`
}

interface CardBodyProps {
  cert: Certificate
  print?: boolean
}

function CardBody({ cert, print = false }: CardBodyProps) {
  const fields: [string, string][] = [
    ['Plot', `${cert.plot.id} ${cert.plot.name}`],
    ['Coordinates', cert.plot.coords.replace(' · ', ' ')],
    ['Species', cert.speciesLine],
    ['Issued', cert.issued],
  ]
  return (
    <>
      <div className={cn('flex justify-between gap-4 text-moss', print ? 'type-mono' : 'type-mono-xs')}>
        <span>Certificate of planting</span>
        <span className="text-right">No. {cert.number}</span>
      </div>
      <p className={cn('font-display leading-[1.15] font-light text-pretty', print ? 'text-[2.75rem]' : 'text-[clamp(1.625rem,1.4rem+0.6vw,1.875rem)]')}>
        {cert.lead}, planted on a burnt slope <span className="italic">for {withFullStop(cert.name)}</span>
      </p>
      {cert.dedication && <p className="type-small break-words text-soot">“{cert.dedication}”</p>}
      <dl className={cn('grid grid-cols-2 gap-x-4 gap-y-3 border-t border-hairline pt-4', print ? 'type-mono' : 'type-mono-xs')}>
        {fields.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-moss">{label}</dt>
            <dd className="mt-1 break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}

interface CertificateCardProps {
  cert: Certificate
  onDownload: () => void
  onShare: () => void
  className?: string
}

/**
 * The certificate from the latest donation (or, with shop orders only, the latest order).
 * A print copy is portalled into <body>: "Download PDF" opens the print dialog, which prints that copy alone.
 */
export default function CertificateCard({ cert, onDownload, onShare, className }: CertificateCardProps) {
  return (
    <>
      <section
        aria-label="Your certificate"
        data-reveal="fade"
        className={cn('flex flex-col gap-4 rounded-card border border-hairline bg-paper p-6 text-charcoal md:p-8', className)}
      >
        <CardBody cert={cert} />
        <div className="flex flex-wrap gap-2 pt-2">
          <PillButton variant="dark" size="lg" onClick={onDownload} className="min-w-36 flex-1">
            Download PDF
          </PillButton>
          <PillButton variant="outline" size="lg" onClick={onShare} className="min-w-36 flex-1">
            Share
          </PillButton>
        </div>
        <p className="type-small text-moss">A concept certificate. No money was taken.</p>
      </section>

      {createPortal(
        <div className="cert-print text-charcoal">
          <div className="mx-auto mt-[20mm] flex max-w-[150mm] flex-col gap-6 rounded-card border border-hairline p-[12mm]">
            <p className="font-display text-xl italic">Second Growth</p>
            <CardBody cert={cert} print />
            <p className="type-small text-moss">
              A concept by Second Growth. The plot, crews and figures are fictional; no money was taken.
            </p>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
