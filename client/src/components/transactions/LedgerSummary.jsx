const LedgerSummary = ({ linkedCount = 0, unlinkedCount = 0, onFilterLinked, onFilterUnlinked }) => {
  return (
    <div className="grid grid-cols-2 gap-3">
      {/* Linked Card */}
      <button
        type="button"
        onClick={onFilterLinked}
        className="ledger-card flex items-center justify-between px-5 py-4 text-left transition hover:border-[#38bd94]/30"
      >
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#6b7080]">
            Linked
          </p>
          <p className="mt-1.5 text-3xl font-bold tabular-nums text-[#f0f1f3]">
            {linkedCount}
          </p>
          <p className="mt-1 text-[10px] text-[#4a4f5a]">
            Ready for Reconciliation
          </p>
        </div>
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-[#38bd94]/10 text-[#38bd94]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
          </svg>
        </div>
      </button>

      {/* Unlinked Card */}
      <button
        type="button"
        onClick={onFilterUnlinked}
        className="ledger-card flex items-center justify-between px-5 py-4 text-left transition hover:border-[#d39b69]/30"
      >
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#6b7080]">
            Unlinked
          </p>
          <p className="mt-1.5 text-3xl font-bold tabular-nums text-[#f0f1f3]">
            {unlinkedCount}
          </p>
          <p className="mt-1 text-[10px] text-[#4a4f5a]">
            Requires Action
          </p>
        </div>
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-[#d39b69]/10 text-[#d39b69]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18.84 12.25l1.72-1.71h-.02a5.004 5.004 0 00-7.07-7.07l-1.72 1.71" />
            <path d="M5.17 11.75l-1.71 1.71a5 5 0 007.07 7.07l1.71-1.71" />
            <line x1="8" y1="2" x2="8" y2="5" />
            <line x1="2" y1="8" x2="5" y2="8" />
            <line x1="16" y1="19" x2="16" y2="22" />
            <line x1="19" y1="16" x2="22" y2="16" />
          </svg>
        </div>
      </button>
    </div>
  )
}

export default LedgerSummary
