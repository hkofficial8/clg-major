import { NavLink } from 'react-router-dom'

const primaryNav = [
  { key: 'dashboard', label: 'Dashboard', icon: '◧', to: '/dashboard' },
  { key: 'transaction', label: 'Transaction', icon: '◫', to: '/transactions' },
  { key: 'bills', label: 'Bills', icon: '◍', to: '/bills' },
  { key: 'smartinsight', label: 'Smart Insight', icon: '✧', to: '/sight' },
  { key: 'categorization', label: 'Categorization', icon: '◬', to: '/analytics' },
]

const footerNav = [{ key: 'settings', label: 'Settings', icon: '●', to: '/settings' }]

const baseCls = 'mb-1 flex w-full items-center gap-3 rounded-sm px-4 py-3 text-left text-[15px] uppercase tracking-[0.12em] transition'
const activeCls = 'border-l border-[#d39b69] bg-[#121419] text-[#f5cda8]'
const inactiveCls = 'text-[#d0d2d7] hover:bg-[#111317]'

const SpendFlowIcon = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="32" height="32" rx="7" fill="url(#sb-grad)" />
    <text x="16" y="23" fontFamily="'Helvetica Neue', Arial, sans-serif" fontSize="20" fontWeight="800" fill="white" textAnchor="middle">S</text>
    <defs>
      <linearGradient id="sb-grad" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#7c3aed" />
        <stop offset="100%" stopColor="#4f46e5" />
      </linearGradient>
    </defs>
  </svg>
)

const Sidebar = ({ onLogout }) => {
  return (
    <aside className="flex min-h-screen shrink-0 flex-col overflow-y-auto border-r border-[#1c1f25] bg-[#0a0b0d] text-[#d0d2d7] lg:h-full lg:min-h-0 lg:w-[255px]">
      <div className="flex items-center gap-3 border-b border-[#16181d] px-5 py-5">
        <SpendFlowIcon />
        <div>
          <p className="text-[26px] font-bold leading-none tracking-tight text-[#f5cda8]">SpendFlow</p>
          <p className="mt-1 text-[9px] uppercase tracking-[0.24em] text-[#5c5349]">
            Spending, simplified
          </p>
        </div>
      </div>

      <nav className="px-4 pt-5">
        {primaryNav.map((item) =>
          item.to ? (
            <NavLink
              key={item.key}
              to={item.to}
              className={({ isActive }) =>
                `${baseCls} ${isActive ? activeCls : inactiveCls}`
              }
            >
              <span className="text-sm">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ) : (
            <button
              key={item.key}
              type="button"
              className={`${baseCls} ${inactiveCls}`}
            >
              <span className="text-sm">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ),
        )}
      </nav>

      <div className="mt-10 px-4 pb-6 lg:mt-16 lg:pb-7">
        {footerNav.map((item) =>
          item.to ? (
            <NavLink
              key={item.key}
              to={item.to}
              className={({ isActive }) =>
                `mb-2 flex w-full items-center gap-3 rounded-sm px-4 py-3 text-left text-[14px] uppercase tracking-[0.12em] transition ${isActive ? activeCls : 'text-[#d0d2d7] hover:bg-[#111317]'}`
              }
            >
              <span className="text-sm">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ) : (
            <button
              key={item.key}
              type="button"
              className="mb-2 flex w-full items-center gap-3 rounded-sm px-4 py-3 text-left text-[14px] uppercase tracking-[0.12em] text-[#d0d2d7] transition hover:bg-[#111317]"
            >
              <span className="text-sm">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ),
        )}

        <button
          type="button"
          onClick={onLogout}
          className="mt-3 w-full rounded-sm border border-[#2a2d34] bg-[#111317] px-3 py-3 text-[11px] font-semibold uppercase tracking-[0.25em] text-[#f5cda8] transition hover:border-[#d39b69]/60"
        >
          Logout
        </button>
      </div>
    </aside>
  )
}

export default Sidebar
