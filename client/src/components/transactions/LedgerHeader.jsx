const FILTERS = [
  { key: 'all', label: 'ALL' },
  { key: 'linked', label: 'LINKED' },
  { key: 'unlinked', label: 'UNLINKED' },
]

const LedgerHeader = ({ activeFilter, onFilterChange, searchValue, onSearchChange, gmailActive, onQuickAdd }) => {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1a1c22] bg-[#0a0b0d] px-5 py-4">
      {/* Left — Title */}
      <div className="flex flex-wrap items-center gap-4">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-[#f0f1f3]">Transactions</h1>
        </div>

        {/* Filter Tabs */}
        <div className="flex rounded-lg border border-[#2a2d33] bg-[#12151b] p-0.5">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => onFilterChange(f.key)}
              className={`rounded-md px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.1em] transition-all duration-150 ${
                activeFilter === f.key
                  ? 'bg-[#d39b69] text-black shadow-[0_0_10px_rgba(211,155,105,0.2)]'
                  : 'text-[#8b8f9b] hover:text-[#d0d2d7]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Right — Quick add + Search + badges */}
      <div className="flex flex-wrap items-center gap-3">
        {onQuickAdd ? (
          <button
            type="button"
            onClick={onQuickAdd}
            className="shrink-0 rounded-xl border border-[#d39b69]/35 bg-gradient-to-b from-[#d39b69]/15 to-[#d39b69]/8 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#f5cda8] shadow-[0_0_24px_-12px_rgba(211,155,105,0.4)] transition hover:border-[#d39b69]/55 hover:from-[#d39b69]/25"
          >
            + Quick add
          </button>
        ) : null}

        {gmailActive && (
          <div className="hidden items-center gap-2 rounded-lg border border-[#2a2d33] bg-[#12151b] px-3 py-2 text-[11px] md:flex">
            <span className="text-[#d39b69]">⟳</span>
            <span className="font-semibold uppercase tracking-wider text-[#8b8f9b]">
              Gmail Sync: <span className="text-[#38bd94]">Active</span>
            </span>
          </div>
        )}

        <div className="relative min-w-0">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#5f6572]">🔍</span>
          <input
            type="text"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search transactions…"
            className="w-48 min-w-0 rounded-xl border border-[#23262d] bg-[#12151b] py-2 pl-8 pr-3 text-xs text-[#d0d2d7] placeholder-[#4a4d56] outline-none transition focus:border-[#d39b69]/40 focus:w-64"
          />
        </div>

        <div className="hidden items-center gap-1.5 rounded-lg border border-[#38bd94]/30 bg-[#38bd94]/8 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[#38bd94] sm:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-[#38bd94]" />
          Secure Connection
        </div>

        <button
          type="button"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#23262d] bg-[#12151b] text-[#8b8f9b] transition hover:border-[#3a3d46] hover:text-[#d0d2d7]"
          aria-label="Notifications"
        >
          🔔
        </button>
      </div>
    </header>
  )
}

export default LedgerHeader
