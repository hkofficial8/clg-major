import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import Sidebar from '../components/dashboard/Sidebar'
import TopBar from '../components/dashboard/TopBar'
import AddTransactionModal from '../components/transactions/AddTransactionModal'
import AddAccountModal from '../components/dashboard/AddAccountModal'
import CategorySpendDrawer from '../components/categorization/CategorySpendDrawer'
import { fetchProfile, fetchAccounts } from '../api/dashboardApi'
import { fetchCategorizationSummary } from '../api/categorizationApi'
import { createTransaction } from '../api/transactionApi'
import { clearSession } from '../lib/tokenStorage'
import { getErrorMessage } from '../lib/errorMessage'
import { formatCurrency, formatTxnDate } from '../lib/finance'
import { BROAD_CATEGORIES } from '../lib/broadCategories'
import { accountsExcludingDemo } from '../lib/accountsExcludingDemo'

const tooltipStyle = {
  backgroundColor: '#12151c',
  border: '1px solid #2a2f38',
  borderRadius: 8,
  fontSize: 12,
  color: '#e8e9ec',
}

/** Palette for pie slices — only applied to categories with spend > 0 (see chartData). */
const PIE_SLICE_COLORS = [
  '#d39b69',
  '#82ca9d',
  '#8884d8',
  '#ffc658',
  '#ff8042',
  '#8dd1e1',
  '#a4de6c',
  '#ff7c7c',
  '#83a6ee',
  '#8e44ad',
  '#2ecc71',
  '#3498db',
  '#1abc9c',
]

function pieFillForCategoryName(name) {
  const idx = BROAD_CATEGORIES.indexOf(name)
  const i = idx >= 0 ? idx : 0
  return PIE_SLICE_COLORS[i % PIE_SLICE_COLORS.length]
}

const AnalyticsPage = () => {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [accounts, setAccounts] = useState([])
  const [timeframe, setTimeframe] = useState('currentMonth')
  const [summaryPayload, setSummaryPayload] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [showAddAccount, setShowAddAccount] = useState(false)
  const [drawerCat, setDrawerCat] = useState(null)
  const pieWrapRef = useRef(null)
  const [pieBox, setPieBox] = useState({ w: 0, h: 0 })

  const loadSummary = useCallback(async () => {
    const uid = user?.id
    if (!uid) return
    setLoading(true)
    setError('')
    try {
      const res = await fetchCategorizationSummary(uid, timeframe)
      setSummaryPayload(res?.data ?? null)
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load categorization data.'))
    } finally {
      setLoading(false)
    }
  }, [user?.id, timeframe])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const me = await fetchProfile()
        if (cancelled) return
        setUser(me?.data?.user || null)
      } catch {
        if (!cancelled) setUser(null)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    fetchAccounts()
      .then((r) => setAccounts(r?.data?.accounts || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!user?.id) {
      setLoading(false)
      return
    }
    loadSummary()
  }, [user?.id, loadSummary])

  const handleLogout = () => {
    clearSession()
    navigate('/login', { replace: true })
  }

  const handleQuickAdd = async (payload) => {
    await createTransaction(payload)
    await loadSummary()
  }

  const userName = user?.name || user?.email || 'SpendFlow user'
  const userRole = user?.auth_provider ? `${user.auth_provider} account` : 'Spending overview'

  const uncategorizedCount = summaryPayload?.uncategorizedCount ?? 0
  const uncategorizedPreview = summaryPayload?.uncategorizedPreview ?? []
  const categories = summaryPayload?.categories ?? []
  const chartData = useMemo(() => {
    const withSpend = categories.filter((c) => Number(c.totalSpent) > 0)
    const total = withSpend.reduce((s, c) => s + c.totalSpent, 0)
    return withSpend.map((c) => ({
      name: c.name,
      value: c.totalSpent,
      percentage: total > 0 ? ((c.totalSpent / total) * 100).toFixed(1) : '0',
      fill: pieFillForCategoryName(c.name),
    }))
  }, [categories])

  const pieOuterRadius = useMemo(() => {
    const m = Math.min(pieBox.w, pieBox.h)
    if (m < 8) return 100
    // Leave room for margins, stroke, and tooltip; scale with the smaller box side.
    return Math.max(64, Math.round(m * 0.36))
  }, [pieBox.w, pieBox.h])

  useLayoutEffect(() => {
    const el = pieWrapRef.current
    if (!el) return
    const read = () => {
      const { width, height } = el.getBoundingClientRect()
      setPieBox({ w: Math.round(width), h: Math.round(height) })
    }
    read()
    if (typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(() => read())
    ro.observe(el)
    return () => ro.disconnect()
  }, [loading, chartData.length])

  const drawerRow = drawerCat ? categories.find((c) => c.name === drawerCat) : null

  return (
    <div className="min-h-screen bg-[#08090c] text-[#d7dae0]">
      <div className="mx-auto flex max-w-[1920px] flex-col lg:flex-row">
        <Sidebar onLogout={handleLogout} />

        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-7">
          <TopBar userName={userName} userRole={userRole} />

          <header className="mt-2 flex flex-col gap-4 border-b border-[#1c1f25] pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#7a7f8a]">
                SpendFlow · Categorization
              </p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#f5cda8] sm:text-3xl">
                Broad categories & tags
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#9aa0ab]">
                Assign a broad category to every transaction, layer custom tags for search, and set optional monthly
                budgets per category.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex rounded-lg border border-[#2a2d33] bg-[#12151b] p-0.5">
                {[
                  { key: 'currentMonth', label: 'Current month' },
                  { key: 'allTime', label: 'All time' },
                ].map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTimeframe(t.key)}
                    className={`rounded-md px-4 py-2 text-[11px] font-bold uppercase tracking-[0.1em] transition ${
                      timeframe === t.key
                        ? 'bg-[#d39b69] text-black shadow-[0_0_10px_rgba(211,155,105,0.2)]'
                        : 'text-[#8b8f9b] hover:text-[#d0d2d7]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowAdd(true)}
                className="shrink-0 rounded-xl border border-[#d39b69]/35 bg-gradient-to-b from-[#d39b69]/15 to-[#d39b69]/8 px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#f5cda8] shadow-[0_0_24px_-12px_rgba(211,155,105,0.4)] transition hover:border-[#d39b69]/55"
              >
                + Quick add
              </button>
            </div>
          </header>

          {error && (
            <div className="mt-6 rounded-lg border border-red-500/40 bg-red-950/20 px-4 py-4 text-sm text-red-200">
              {error}
            </div>
          )}

          {!loading && summaryPayload && uncategorizedCount === 0 && (
            <div className="mt-6 rounded-xl border border-emerald-500/25 bg-emerald-950/[0.12] px-5 py-3 text-sm text-emerald-100/95">
              <span className="font-semibold text-emerald-50">All set.</span> Every linked transaction in this period
              already has a broad category (nothing stuck in Uncategorized).
            </div>
          )}

          {!loading && uncategorizedCount > 0 && (
            <div
              role="alert"
              aria-live="polite"
              className="mt-6 flex items-start gap-4 rounded-xl border border-amber-500/40 bg-amber-500/[0.1] px-5 py-4 shadow-[0_0_40px_-18px_rgba(245,205,168,0.35)] ring-1 ring-amber-400/25"
            >
              <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-amber-500/30 bg-amber-500/15 text-lg text-amber-200">
                ⚠
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-200/95">Categorization alert</p>
                <p className="mt-1.5 text-sm font-semibold text-amber-50">
                  {uncategorizedCount === 1
                    ? '1 linked transaction is still Uncategorized'
                    : `${uncategorizedCount} linked transactions are still Uncategorized`}
                </p>
                <p className="mt-1 text-xs text-amber-100/75">
                  New activity defaults to Uncategorized until you pick a broad category here or on the Transactions page.
                </p>
                <p className="mt-1 text-xs leading-relaxed text-amber-100/80">
                  Only <span className="font-semibold text-amber-100">linked</span> transactions (assigned to a bank
                  account) are counted here. A row still needs a broad category when it is empty, not one of the official
                  labels, or a legacy value like Expense/Income — same rule as the Uncategorized bucket in this report
                  {timeframe === 'currentMonth' ? ' (current month, UTC).' : ' (all loaded rows in range).'}
                </p>
                {uncategorizedPreview.length > 0 && (
                  <ul className="mt-3 space-y-2 border-t border-amber-500/20 pt-3">
                    {uncategorizedPreview.map((row) => {
                      const d = formatTxnDate(row.date)
                      return (
                      <li
                        key={row.id}
                        className="flex flex-wrap items-baseline justify-between gap-2 text-[11px] text-amber-50/95"
                      >
                        <span className="min-w-0 font-medium text-amber-50">
                          {row.payee?.trim() ? row.payee : '—'}
                          <span className="ml-2 font-normal text-amber-100/70">
                            {d.month} {d.day} · {row.type}
                          </span>
                          <span className="ml-2 font-mono text-amber-50/90">{formatCurrency(row.amount)}</span>
                        </span>
                        <Link
                          to={`/transactions?txn=${encodeURIComponent(row.id)}`}
                          className="shrink-0 rounded-md border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-100 transition hover:border-amber-300/60 hover:bg-amber-500/25"
                        >
                          Open in transactions
                        </Link>
                      </li>
                      )
                    })}
                  </ul>
                )}
                {uncategorizedCount > uncategorizedPreview.length && (
                  <p className="mt-3 text-[11px] text-amber-100/75">
                    <Link
                      to="/transactions?needsCategory=1"
                      className="font-semibold text-amber-200 underline decoration-amber-400/50 underline-offset-2 hover:text-white"
                    >
                      View all needing a category in transactions
                    </Link>{' '}
                    ({uncategorizedCount - uncategorizedPreview.length} more in this view)
                  </p>
                )}
                <p className="mt-3 text-[11px] text-amber-100/65">
                  Tip: use <span className="font-semibold text-amber-100/90">Open in transactions</span> to jump straight to
                  that row; the side panel lets you set the category.
                </p>
              </div>
            </div>
          )}

          <div className="mt-8 space-y-8">
            <section className="rounded-xl border border-[#1e2229] bg-gradient-to-b from-[#101218] to-[#0a0c0f] p-5 sm:p-6">
              <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a7f8a]">
                Spending by category
              </h2>
              <p className="mt-1 text-[11px] text-[#5c6370]">Expense totals in the selected timeframe</p>
              <div
                ref={pieWrapRef}
                className="mt-4 w-full min-h-[200px] h-[clamp(200px,52vmin,420px)] sm:min-h-[240px] sm:h-[clamp(240px,48vmin,440px)]"
              >
                {loading ? (
                  <div className="flex h-full w-full items-center justify-center text-sm text-[#6b7080]">
                    Loading chart…
                  </div>
                ) : chartData.length === 0 ? (
                  <div className="flex h-full w-full items-center justify-center text-sm text-[#6b7080]">
                    No expense data for this view.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0} debounce={32}>
                    <PieChart margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
                      <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={0}
                        outerRadius={pieOuterRadius}
                        paddingAngle={1.5}
                        stroke="#0a0b0d"
                        strokeWidth={Math.max(1, Math.round(pieOuterRadius / 64))}
                        isAnimationActive={false}
                      >
                        {chartData.map((d) => (
                          <Cell key={d.name} fill={d.fill} />
                        ))}
                      </Pie>
                      <Tooltip
                        cursor={false}
                        contentStyle={tooltipStyle}
                        formatter={(value, _name, props) => [
                          `${formatCurrency(value)} (${props.payload.percentage}%)`,
                          props.payload.name,
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
              {!loading && chartData.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#1e2229] pt-4" aria-label="Categories shown in the pie chart">
                  {chartData.map((d) => (
                    <li key={d.name} className="flex items-center gap-2 text-[11px] text-[#9aa0ab]">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-sm ring-1 ring-white/10"
                        style={{ backgroundColor: d.fill }}
                        aria-hidden
                      />
                      <span className="font-medium text-[#d7dae0]">{d.name}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a7f8a]">Categories</h2>
              <p className="mt-1 text-sm text-[#6b7080]">Click a card to review transactions and set a monthly limit.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {loading
                  ? [1, 2, 3, 4, 5, 6].map((i) => (
                      <div key={i} className="h-28 animate-pulse rounded-xl border border-[#1a1d24] bg-[#0c0e12]" />
                    ))
                  : categories.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setDrawerCat(c.name)}
                        className="group flex flex-col rounded-xl border border-[#1e2229] bg-gradient-to-br from-[#101218] to-[#0c0e12] p-5 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition hover:border-[#d39b69]/40 hover:shadow-[0_0_32px_-12px_rgba(211,155,105,0.25)]"
                      >
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#7a7f8a]">Category</p>
                        <p className="mt-2 truncate text-lg font-semibold text-[#eceef3] group-hover:text-[#f5cda8]">
                          {c.name}
                        </p>
                        <p className="mt-3 font-mono text-xl text-[#f5cda8]">{formatCurrency(c.totalSpent)}</p>
                        {c.monthlyLimit != null && c.monthlyLimit > 0 && (
                          <p className="mt-2 text-[11px] text-[#6b7080]">
                            Budget cap {formatCurrency(c.monthlyLimit)}
                          </p>
                        )}
                      </button>
                    ))}
              </div>
            </section>
          </div>
        </main>
      </div>

      <CategorySpendDrawer
        open={!!drawerCat}
        onClose={() => setDrawerCat(null)}
        userId={user?.id}
        categoryName={drawerCat || ''}
        timeframe={timeframe}
        totalSpent={drawerRow?.totalSpent ?? 0}
        monthlyLimit={drawerRow?.monthlyLimit}
        onBudgetSaved={loadSummary}
      />

      <AddTransactionModal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        accounts={accountsExcludingDemo(accounts)}
        contextAddTxn={handleQuickAdd}
        onRequestAddAccount={() => {
          setShowAdd(false)
          setShowAddAccount(true)
        }}
      />

      <AddAccountModal
        isOpen={showAddAccount}
        onClose={() => setShowAddAccount(false)}
        onSuccess={() => {
          setShowAddAccount(false)
          fetchAccounts().then((r) => setAccounts(r?.data?.accounts || []))
        }}
      />
    </div>
  )
}

export default AnalyticsPage
