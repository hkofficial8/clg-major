import { formatInr } from '../../lib/formatInr'

export default function CategoryBreakdownPanel({ breakdown, loading }) {
  if (loading) {
    return (
      <div className="rounded-lg border border-[#1e2229] bg-[#0c0e12] p-4">
        <div className="h-4 w-40 animate-pulse rounded bg-[#1a1d24]" />
        <div className="mt-4 space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded bg-[#14171e]" />
          ))}
        </div>
      </div>
    )
  }

  const rows = breakdown || []

  return (
    <div className="flex h-full min-h-[280px] flex-col rounded-lg border border-[#1e2229] bg-[#0c0e12]">
      <div className="border-b border-[#1a1d24] px-4 py-3 sm:px-5">
        <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a7f8a]">
          Tag breakdown
        </h2>
        <p className="mt-0.5 text-[11px] text-[#5c6370]">Tag · amount · share of spend</p>
      </div>
      <div className="max-h-[320px] flex-1 overflow-y-auto">
        {rows.length === 0 ? (
          <p className="p-5 text-sm text-[#6b7080]">No breakdown rows yet.</p>
        ) : (
          <ul className="divide-y divide-[#161a22]">
            {rows.map((row) => (
              <li
                key={row.name}
                className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[#e8e9ec]">{row.name}</p>
                  <p className="font-mono text-xs text-[#9aa0ab]">{formatInr(row.value)}</p>
                </div>
                <span className="shrink-0 font-mono text-sm tabular-nums text-[#d0d2d7]">
                  {row.percentage}%
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
