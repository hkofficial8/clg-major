const SpendFlowLogo = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="32" height="32" rx="7" fill="url(#auth-grad)" />
    <text x="16" y="23" fontFamily="'Helvetica Neue', Arial, sans-serif" fontSize="20" fontWeight="800" fill="white" textAnchor="middle">S</text>
    <defs>
      <linearGradient id="auth-grad" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#7c3aed" />
        <stop offset="100%" stopColor="#4f46e5" />
      </linearGradient>
    </defs>
  </svg>
)

const AuthLayout = ({ title, subtitle, children }) => {
  return (
    <div className="min-h-screen bg-[#090a0c] text-slate-100">
      <div className="mx-auto grid min-h-screen max-w-[1680px] grid-cols-1 lg:grid-cols-[300px_1fr]">
        <aside className="hidden border-r border-[#1d1f24] bg-[#0b0c0f] px-8 py-10 lg:flex lg:flex-col lg:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <SpendFlowLogo />
              <div>
                <p className="text-[25px] font-bold leading-none tracking-tight text-[#f5d2b3]">SpendFlow</p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.25em] text-[#5c4f40]">
                  Spending, simplified
                </p>
              </div>
            </div>

            <h1 className="mt-10 text-[38px] font-semibold leading-tight text-[#f4f4f4]">
              Your finances,<br/>under control.
            </h1>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#8b8e95]">
              Connect accounts, sync activity, and see where your money goes—clear charts and categories in one place.
            </p>
          </div>

          <p className="text-[10px] uppercase tracking-[0.24em] text-[#71665b]">SpendFlow</p>
        </aside>

        <main className="flex items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-[560px] rounded-sm border border-[#26282d] bg-[#0f1014] p-8 shadow-2xl shadow-black/40 sm:p-10">
            <div className="mb-6">
              <p className="text-[10px] uppercase tracking-[0.25em] text-[#9e7f5f]">
                SpendFlow
              </p>
              <h2 className="mt-3 text-4xl font-semibold text-[#f5f5f5]">{title}</h2>
              <p className="mt-2 text-sm text-[#8f949d]">{subtitle}</p>
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}

export default AuthLayout
