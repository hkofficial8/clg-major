import { formatInr } from '../../lib/formatInr'

/**
 * Month-over-month analytics placeholder — historical compare coming later.
 */
export default function MonthlyComparison({ monthLabel, currentTotalSpent, loading }) {
  return (
    <section className="relative overflow-hidden rounded-lg border border-[#1e2229] bg-gradient-to-br from-[#101218] to-[#0c0e12] p-5 sm:p-6">
      <div className="pointer-events-none absolute inset-0 bg-[#08090c]/55 backdrop-blur-[1px]" aria-hidden />
      <div className="relative z-[1]">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a7f8a]">
              Month over month
            </h2>
            {monthLabel && (
              <p className="mt-1 text-sm text-[#9aa0ab]">
                Current period{' '}
                <span className="font-mono text-[#f5cda8]">{monthLabel}</span>
              </p>
            )}
          </div>
          <span className="rounded-md border border-[#d39b69]/40 bg-[#1a1510] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f5cda8]">
            Coming soon
          </span>
        </div>

        {!loading && typeof currentTotalSpent === 'number' && (
          <p className="relative z-[1] mt-4 text-sm text-[#9aa0ab]">
            This month&apos;s tagged spend total:{' '}
            <span className="font-mono text-[#e8e9ec]">{formatInr(currentTotalSpent)}</span>
          </p>
        )}

        {loading && (
          <div className="relative z-[1] mt-6 space-y-3">
            <div className="h-4 w-48 animate-pulse rounded bg-[#1a1d24]" />
            <div className="h-20 animate-pulse rounded-lg bg-[#14171e]" />
          </div>
        )}

        {!loading && (
          <p className="relative z-[1] mt-4 max-w-xl text-xs leading-relaxed text-[#6b7080]">
            Side-by-side tag trends vs last month will ship here next — the card stays in layout so the
            analytics center still reads complete.
          </p>
        )}
      </div>
    </section>
  )
}
