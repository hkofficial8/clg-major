const severityRing = {
  positive: 'border-emerald-500/35 bg-emerald-950/15',
  warn: 'border-amber-500/35 bg-amber-950/15',
  info: 'border-sky-500/30 bg-sky-950/10',
}

const severityDot = {
  positive: 'bg-emerald-400',
  warn: 'bg-amber-400',
  info: 'bg-sky-400',
}

export default function AiInsightCards({ insights, loading }) {
  if (loading) {
    return (
      <section className="rounded-lg border border-[#1e2229] bg-[#0c0e12] p-5">
        <div className="h-4 w-40 animate-pulse rounded bg-[#1a1d24]" />
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg bg-[#14171e]" />
          ))}
        </div>
      </section>
    )
  }

  const list = insights?.insights || []

  return (
    <section className="rounded-lg border border-[#1e2229] bg-gradient-to-br from-[#101218] to-[#0c0e12] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a7f8a]">
          Smart summaries
        </h2>
        <span className="rounded border border-[#2a2f38] bg-[#0a0c0f] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#8b919c]">
          Rule-based
        </span>
      </div>
      <p className="mt-1 text-xs text-[#6b7080]">Pattern detection on your linked activity — no external ML.</p>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {list.map((ins) => {
          const sev = ins.severity === 'warn' || ins.severity === 'positive' ? ins.severity : 'info'
          return (
            <article
              key={ins.id}
              className={`rounded-lg border p-4 ${severityRing[sev]}`}
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${severityDot[sev]}`}
                  aria-hidden
                />
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[#f3f3f4]">{ins.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#b4b9c5]">{ins.body}</p>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
