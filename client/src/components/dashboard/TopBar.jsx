const TopBar = ({ userName, userRole }) => {
  return (
    <header className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="relative w-full max-w-[520px]">
        <input
          type="text"
          placeholder="Search transactions, expenses..."
          className="w-full rounded-sm border border-[#1f2228] bg-[#0f1115] px-5 py-3 text-sm text-[#d8dbe1] placeholder:text-[#5f6572] outline-none focus:border-[#d39b69]/70"
        />
      </div>

      <div className="flex items-center gap-4 self-end lg:self-auto">
        <div className="flex items-center gap-2 text-[#a6aab3]">
          <span className="text-xs">🔔</span>
          <span className="text-xs">❔</span>
        </div>
        <div className="h-7 w-px bg-[#23262c]" />
        <div className="text-right">
          <p className="text-sm font-medium text-[#f6cfab]">{userName}</p>
          <p className="text-[11px] uppercase tracking-[0.1em] text-[#7d828f]">
            {userRole}
          </p>
        </div>
        <div className="grid h-8 w-8 place-items-center rounded-sm border border-[#2b2f37] bg-[#14171e] text-xs text-[#f5cda8]">
          AI
        </div>
      </div>
    </header>
  )
}

export default TopBar
