import { formatInr } from '../../lib/formatInr'

const cardBase =
  'relative overflow-hidden rounded-lg border border-[#1e2229] bg-gradient-to-br from-[#101218] to-[#0c0e12] p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]'

const glow = (color) => (
  <div
    className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-25 blur-2xl"
    style={{ background: color }}
    aria-hidden
  />
)

export default function AnalyticsSummaryCards({ summary, breakdown, loading }) {
  if (loading || !summary) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className={`${cardBase} animate-pulse`}>
            <div className="h-3 w-24 rounded bg-[#1a1d24]" />
            <div className="mt-4 h-8 w-36 rounded bg-[#1a1d24]" />
          </div>
        ))}
      </div>
    )
  }

  const topTagName = summary.topTag || '—'
  const topTagAmount =
    summary.topTag != null
      ? breakdown?.find((b) => b.name === summary.topTag)?.value ?? 0
      : 0
  const hi = summary.highestExpense

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div className={cardBase}>
        {glow('#c084fc')}
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7a7f8a]">
          Total spent (this month)
        </p>
        <p className="mt-3 font-mono text-2xl font-semibold tracking-tight text-[#f5cda8]">
          {formatInr(summary.totalSpent)}
        </p>
        <p className="mt-2 text-xs text-[#6b7080]">By transaction tags · linked · non-excluded</p>
      </div>

      <div className={cardBase}>
        {glow('#34d399')}
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7a7f8a]">
          Top spending tag
        </p>
        <p className="mt-3 text-xl font-semibold text-[#e8e9ec]">{topTagName}</p>
        <p className="mt-1 font-mono text-sm text-[#9aa0ab]">{formatInr(topTagAmount)}</p>
      </div>

      <div className={cardBase}>
        {glow('#fb7185')}
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7a7f8a]">
          Highest single expense
        </p>
        <p className="mt-3 font-mono text-2xl font-semibold text-[#f3f3f4]">
          {hi ? formatInr(hi.amount) : '—'}
        </p>
        {hi?.payee && <p className="mt-1 truncate text-xs text-[#9aa0ab]">{hi.payee}</p>}
        {!hi && <p className="mt-2 text-xs text-[#6b7080]">No expenses this month</p>}
      </div>

      <div className={cardBase}>
        {glow('#38bdf8')}
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7a7f8a]">
          Savings estimate
        </p>
        <p
          className={`mt-3 font-mono text-2xl font-semibold ${
            summary.savingsEstimate >= 0 ? 'text-emerald-300' : 'text-rose-300'
          }`}
        >
          {formatInr(summary.savingsEstimate)}
        </p>
        <p className="mt-2 text-xs text-[#6b7080]">Income − expenses (this month)</p>
      </div>
    </div>
  )
}
