import { useEffect, useRef, useState } from 'react'
import PillButton from '../../components/PillButton.tsx'
import type { HistoryRow } from '../../lib/myForest.ts'
import Line from '../../components/Line.tsx'

const treesText = (row: HistoryRow) => {
  const parts = []
  if (row.trees > 0) parts.push(`${row.trees} ${row.trees === 1 ? 'tree' : 'trees'}`)
  if (row.m2 > 0) parts.push(`${row.m2} m²`)
  return parts.join(' + ') || '0 trees'
}

/** Newest first. "Reset demo data" asks once, inline, before it clears the record. */
export default function OrderHistory({ rows, onReset }: { rows: HistoryRow[]; onReset: () => void }) {
  const [confirming, setConfirming] = useState(false)
  const groupRef = useRef<HTMLDivElement>(null)
  const resetRef = useRef<HTMLButtonElement>(null)
  const opened = useRef(false)

  useEffect(() => {
    if (confirming) groupRef.current?.querySelector<HTMLButtonElement>('[data-cancel]')?.focus()
    else if (opened.current) resetRef.current?.focus()
    opened.current = confirming
  }, [confirming])

  return (
    <section aria-labelledby="history-title" className="flex flex-col gap-5">
      <h2 id="history-title" data-reveal="lines" className="font-display text-[1.75rem] leading-tight font-normal">
        <Line>Order history</Line>
      </h2>
      {/* Scrolls sideways on phones; focusable so the keyboard can scroll it too. */}
      <div tabIndex={0} role="region" aria-label="Orders" data-lenis-prevent-horizontal className="overflow-x-auto">
        <table className="w-full min-w-[36rem] border-collapse text-left type-mono">
          <thead className="text-moss">
            <tr className="border-b border-hairline">
              <th scope="col" className="py-2.5 pr-4 font-normal">Date</th>
              <th scope="col" className="py-2.5 pr-4 font-normal">Type</th>
              <th scope="col" className="py-2.5 pr-4 font-normal">Planted</th>
              <th scope="col" className="py-2.5 pr-4 font-normal">Plot</th>
              <th scope="col" className="py-2.5 font-normal">No.</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-hairline">
                <td className="py-3 pr-4 whitespace-nowrap">{row.date}</td>
                <td className="py-3 pr-4 whitespace-nowrap">{row.kind}</td>
                <td className="py-3 pr-4 whitespace-nowrap">{treesText(row)}</td>
                <td className="py-3 pr-4 whitespace-nowrap">{row.plot}</td>
                <td className="py-3 whitespace-nowrap text-soot">{row.id}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {confirming ? (
        <div
          ref={groupRef}
          role="group"
          aria-labelledby="reset-question"
          onKeyDown={(e) => e.key === 'Escape' && setConfirming(false)}
          className="flex flex-wrap items-center gap-3"
        >
          <p id="reset-question" className="type-small text-soot">
            Remove every demo order and the certificate from this browser?
          </p>
          <PillButton variant="dark" size="md" onClick={onReset}>
            Reset demo data
          </PillButton>
          <PillButton data-cancel variant="outline" size="md" onClick={() => setConfirming(false)}>
            Cancel
          </PillButton>
        </div>
      ) : (
        <button
          ref={resetRef}
          type="button"
          onClick={() => setConfirming(true)}
          className="-mx-1 min-h-11 cursor-pointer self-start px-1 type-small text-soot underline decoration-hairline underline-offset-4 transition-colors duration-200 hover:text-charcoal hover:decoration-charcoal"
        >
          Reset demo data
        </button>
      )}
    </section>
  )
}
