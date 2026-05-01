import { formatInr } from '../../lib/formatInr'

export default function TagInsightsSection({ tags, month, loading }) {
  if (loading) {
    return (
      <section className="rounded-lg border border-[#1e2229] bg-[#0c0e12] p-5">
        <div className="h-4 w-32 animate-pulse rounded bg-[#1a1d24]" />
        <div className="mt-4 flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-9 w-28 animate-pulse rounded-full bg-[#14171e]" />
          ))}
        </div>
      </section>
    )
  }

  const list = tags || []

  return (
    <section className="rounded-lg border border-[#1e2229] bg-gradient-to-br from-[#101218] to-[#0c0e12] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a7f8a]">
          Tag intelligence
        </h2>
        {month && <span className="text-[10px] uppercase tracking-wider text-[#5c6370]">{month}</span>}
      </div>
      <p className="mt-1 text-xs text-[#6b7080]">
        Roll-up of optional tags on expense rows — separate from category classification.
      </p>

      {list.length === 0 ? (
        <p className="mt-4 text-sm text-[#6b7080]">No tagged spend this month.</p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {list.map((t) => (
            <div
              key={t.tag}
              className="inline-flex items-center gap-2 rounded-full border border-[#2a3040] bg-[#0a0c0f] px-3 py-2"
            >
              <span className="text-xs font-medium lowercase text-[#c4b5fd]">#{t.tag}</span>
              <span className="font-mono text-xs text-[#f5cda8]">{formatInr(t.amount)}</span>
              {t.count > 1 && (
                <span className="text-[10px] text-[#5c6370]">×{t.count}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
