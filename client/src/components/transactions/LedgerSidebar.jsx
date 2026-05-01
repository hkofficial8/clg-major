const LedgerSidebar = ({ linkedCount = 0, unlinkedCount = 0 }) => {
  return (
    <div className="flex h-full flex-col overflow-y-auto overscroll-y-contain bg-[#0c0e12]">
      <div className="border-b border-[#1a1c22] px-5 py-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#6b7080]">Overview</p>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-[#1f2127] bg-[#111419] px-4 py-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#6b7080]">
                Linked
              </span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#38bd94" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </svg>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[#f0f1f3]">
              {linkedCount}
            </p>
            <p className="mt-0.5 text-[10px] text-[#4a4f5a]">
              Ready for Reconciliation
            </p>
          </div>

          <div className="rounded-xl border border-[#1f2127] bg-[#111419] px-4 py-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#6b7080]">
                Unlinked
              </span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#d39b69" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18.84 12.25l1.72-1.71h-.02a5.004 5.004 0 00-7.07-7.07l-1.72 1.71" />
                <path d="M5.17 11.75l-1.71 1.71a5 5 0 007.07 7.07l1.71-1.71" />
              </svg>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[#f0f1f3]">
              {unlinkedCount}
            </p>
            <p className="mt-0.5 text-[10px] text-[#4a4f5a]">
              Requires Action
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LedgerSidebar
