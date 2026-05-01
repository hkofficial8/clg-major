import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import Sidebar from '../components/dashboard/Sidebar'
import TopBar from '../components/dashboard/TopBar'
import { fetchProfile } from '../api/dashboardApi'
import { fetchSightDashboard } from '../api/sightApi'
import { connectGmail, fetchGmailStatus } from '../api/gmailApi'
import { clearSession } from '../lib/tokenStorage'
import { getErrorMessage } from '../lib/errorMessage'
import { formatCurrency } from '../lib/finance'
import { canAccessFinancialData } from '../lib/gmailGate'

/** SpendFlow app shell — matches Dashboard / Analytics. */
const PAGE_BG = 'bg-[#08090c]'
const MAIN_TEXT = 'text-[#d7dae0]'
const MUTED = 'text-[#9aa0ab]'
const HEADING = 'text-[#f5cda8]'
const CARD =
  'rounded-2xl border border-[#1e2229] bg-gradient-to-b from-[#101218] to-[#0a0c0f] shadow-[0_8px_30px_rgba(0,0,0,0.35)]'
const CARD_INNER = 'rounded-xl border border-[#1c1f25] bg-[#0c0e12]/80'

const DONUT_COLORS = [
  '#d39b69',
  '#82ca9d',
  '#8884d8',
  '#ffc658',
  '#ff8042',
  '#8dd1e1',
  '#a4de6c',
  '#83a6ee',
]

const priorityBorder = {
  high: 'border-l-[#ea580c]',
  medium: 'border-l-[#3b82f6]',
  low: 'border-l-[#2dd4bf]',
}

const accentBadge = {
  warning: 'bg-orange-500/10 text-orange-200/95 ring-1 ring-orange-500/25',
  info: 'bg-blue-500/10 text-blue-200/95 ring-1 ring-blue-500/25',
  success: 'bg-teal-500/10 text-teal-200/95 ring-1 ring-teal-500/25',
}

const healthLabelClass = {
  Good: 'text-emerald-400',
  Warning: 'text-amber-400',
  Critical: 'text-red-400',
}

function SkeletonBlock({ className = '' }) {
  return <div className={`animate-pulse rounded-2xl bg-[#12151c] ${className}`} />
}

const IconTrend = () => (
  <svg className="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
    <path d="M4 18V6M8 14l4-4 4 4 4-6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

const SightDashboard = () => {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [gmailChecked, setGmailChecked] = useState(false)
  const [gmailConnected, setGmailConnected] = useState(false)
  const [dashboard, setDashboard] = useState(null)
  const [dashboardLoading, setDashboardLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const loadDashboard = useCallback(
    async (uid, isRefresh) => {
      if (!uid) return
      if (isRefresh) setRefreshing(true)
      else setDashboardLoading(true)
      setError('')
      try {
        const res = await fetchSightDashboard(uid)
        setDashboard(res?.data ?? null)
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load insights.'))
        setDashboard(null)
      } finally {
        setDashboardLoading(false)
        setRefreshing(false)
      }
    },
    [],
  )

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const me = await fetchProfile()
        if (cancelled) return
        setUser(me?.data?.user || null)
      } catch {
        if (!cancelled) setUser(null)
      } finally {
        if (!cancelled) setProfileLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!user?.id) return
    let cancelled = false
    ;(async () => {
      if (canAccessFinancialData(user)) {
        if (!cancelled) {
          setGmailConnected(true)
          setGmailChecked(true)
        }
        await loadDashboard(user.id, false)
        return
      }
      try {
        const g = await fetchGmailStatus()
        if (cancelled) return
        setGmailConnected(Boolean(g?.data?.connected))
      } catch {
        if (!cancelled) setGmailConnected(false)
      } finally {
        if (!cancelled) setGmailChecked(true)
      }
      await loadDashboard(user.id, false)
    })()
    return () => {
      cancelled = true
    }
  }, [user, loadDashboard])

  const handleRefresh = () => {
    if (user?.id) loadDashboard(user.id, true)
  }

  const handleConnectGmail = async () => {
    setError('')
    try {
      const res = await connectGmail('/sight')
      const url = res?.data?.url
      if (!url) throw new Error('Gmail URL not received')
      window.location.href = url
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Unable to start Gmail connection')
    }
  }

  const handleLogout = () => {
    clearSession()
    navigate('/login', { replace: true })
  }

  const userName = user?.name || user?.email || 'SpendFlow user'
  const userRole = user?.auth_provider ? `${user.auth_provider} account` : 'Spending overview'

  const summary = dashboard?.monthlySummary
  const cf = dashboard?.cashflowHealth
  const donut = dashboard?.categoryDonut ?? []
  const bills = dashboard?.upcomingBills ?? []
  const merchants = dashboard?.topMerchants ?? []
  const cards = dashboard?.highlightCards ?? []
  const hasTransactions = Boolean(dashboard?.hasTransactions)

  const initialLoad =
    profileLoading || Boolean(user?.id && (!gmailChecked || dashboardLoading))
  const showGmailEmpty = gmailChecked && !gmailConnected
  const showSoftEmpty = gmailConnected && !hasTransactions && !initialLoad

  const expensePct = cf?.income > 0 ? Math.min(100, Math.round((cf.expense / cf.income) * 100)) : cf?.expense > 0 ? 100 : 0

  return (
    <div className={`min-h-screen ${PAGE_BG} ${MAIN_TEXT}`}>
      <div className="mx-auto flex max-w-[1920px] flex-col lg:flex-row">
        <Sidebar onLogout={handleLogout} />

        <main className={`flex-1 ${PAGE_BG} px-4 py-5 sm:px-6 lg:px-7`}>
          <TopBar userName={userName} userRole={userRole} />

          <header className="mt-2 flex flex-col gap-4 border-b border-[#1c1f25] pb-6 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#7a7f8a]">SpendFlow · Smart Insight</p>
              <h1 className={`mt-2 text-2xl font-semibold tracking-tight sm:text-3xl ${HEADING}`}>Smart Insight</h1>
              <p className={`mt-2 max-w-xl text-sm ${MUTED}`}>
                See where your money is going and improve your spending habits
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing || !user?.id || showGmailEmpty}
              className="shrink-0 rounded-xl border border-[#2a2d34] bg-[#111317] px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#f5cda8] shadow-[0_0_20px_-10px_rgba(211,155,105,0.35)] transition hover:border-[#d39b69]/50 hover:bg-[#16181d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {refreshing ? 'Refreshing…' : 'Refresh Insights'}
            </button>
          </header>

          {error ? (
            <div className="mt-6 rounded-xl border border-red-500/40 bg-red-950/20 px-4 py-3 text-sm text-red-200">
              {error}
            </div>
          ) : null}

          {initialLoad ? (
            <div className="mt-8 space-y-8">
              <div className="grid gap-4 sm:grid-cols-2">
                <SkeletonBlock className="h-36" />
                <SkeletonBlock className="h-36" />
                <SkeletonBlock className="h-36" />
                <SkeletonBlock className="h-36" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <SkeletonBlock className="h-24" />
                <SkeletonBlock className="h-24" />
                <SkeletonBlock className="h-24" />
                <SkeletonBlock className="h-24" />
              </div>
              <SkeletonBlock className="h-28" />
              <div className="grid gap-6 lg:grid-cols-2">
                <SkeletonBlock className="h-64" />
                <SkeletonBlock className="h-64" />
              </div>
            </div>
          ) : showGmailEmpty ? (
            <div className={`mx-auto mt-16 max-w-lg ${CARD} px-8 py-14 text-center`}>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#d39b69]/30 bg-[#d39b69]/10 text-[#f5cda8]">
                <IconTrend />
              </div>
              <h2 className={`mt-6 text-lg font-semibold ${HEADING}`}>Connect Gmail to generate smart financial insights</h2>
              <p className={`mt-3 text-sm ${MUTED}`}>
                Link your inbox so SpendFlow can surface spending patterns, bills, and trends here.
              </p>
              <button
                type="button"
                onClick={handleConnectGmail}
                className="mt-8 rounded-xl border border-[#d39b69]/40 bg-gradient-to-b from-[#d39b69]/20 to-[#d39b69]/10 px-6 py-3 text-sm font-semibold text-[#f5cda8] transition hover:border-[#d39b69]/60"
              >
                Connect Gmail
              </button>
            </div>
          ) : showSoftEmpty ? (
            <div className={`mx-auto mt-16 max-w-lg ${CARD} px-8 py-14 text-center`}>
              <h2 className={`text-lg font-semibold ${HEADING}`}>No activity yet</h2>
              <p className={`mt-3 text-sm ${MUTED}`}>
                Once transactions appear, this dashboard will show summaries, categories, and tips automatically.
              </p>
              <button
                type="button"
                onClick={() => navigate('/transactions')}
                className="mt-8 rounded-xl border border-[#2a2d34] bg-[#111317] px-6 py-3 text-sm font-semibold text-[#d7dae0] transition hover:border-[#d39b69]/40"
              >
                Go to transactions
              </button>
            </div>
          ) : (
            <div className="mt-8 space-y-10 pb-20">
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a7f8a]">Highlights</h2>
                {cards.length === 0 ? (
                  <p className={`mt-3 text-sm ${MUTED}`}>No highlight insights for this period yet.</p>
                ) : (
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    {cards.map((card) => (
                      <article
                        key={card.id}
                        className={`group ${CARD} border-l-[4px] ${priorityBorder[card.priority] || priorityBorder.medium} p-5 transition hover:-translate-y-0.5 hover:border-[#2a3038]`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex gap-4">
                            <div className="mt-0.5 text-[#d39b69]/90 transition group-hover:text-[#f5cda8]">
                              <IconTrend />
                            </div>
                            <div className="min-w-0">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${accentBadge[card.accent] || accentBadge.info}`}
                              >
                                {card.badge}
                              </span>
                              <h3 className={`mt-2 text-base font-semibold ${HEADING}`}>{card.title}</h3>
                              <p className={`mt-1 text-sm ${MUTED}`}>{card.description}</p>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate(card.action?.path || '/dashboard')}
                          className="mt-4 w-full rounded-lg border border-[#2a2d34] bg-[#111317] py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#f5cda8] transition hover:border-[#d39b69]/45"
                        >
                          {card.action?.label || 'View Details'}
                        </button>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              <section>
                <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a7f8a]">Monthly summary</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { label: 'Total Income', value: summary?.totalIncome, hint: 'This month' },
                    { label: 'Total Expense', value: summary?.totalExpense, hint: 'This month' },
                    { label: 'Savings', value: summary?.savings, hint: 'Income − expense', savingsTone: true },
                    { label: 'Upcoming bills', value: summary?.upcomingBillsCount, hint: 'Next 30 days', format: 'count' },
                  ].map((s) => (
                    <div key={s.label} className={`${CARD} p-5 transition hover:border-[#2a3038]`}>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#7a7f8a]">{s.label}</p>
                      <p
                        className={`mt-2 text-2xl font-semibold tabular-nums ${
                          s.savingsTone && Number(s.value) < 0 ? 'text-red-400' : HEADING
                        }`}
                      >
                        {s.format === 'count' ? String(s.value ?? 0) : formatCurrency(s.value ?? 0)}
                      </p>
                      <p className={`mt-1 text-xs ${MUTED}`}>{s.hint}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className={`${CARD} p-6`}>
                <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a7f8a]">Cashflow health</h2>
                <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className={`text-sm ${MUTED}`}>Income</p>
                    <p className={`text-lg font-semibold ${HEADING}`}>{formatCurrency(cf?.income ?? 0)}</p>
                  </div>
                  <div>
                    <p className={`text-sm ${MUTED}`}>Expense</p>
                    <p className={`text-lg font-semibold ${HEADING}`}>{formatCurrency(cf?.expense ?? 0)}</p>
                  </div>
                  <div>
                    <p className={`text-sm ${MUTED}`}>Health</p>
                    <p className={`text-lg font-semibold ${healthLabelClass[cf?.label] || 'text-[#9aa0ab]'}`}>
                      {cf?.label ?? '—'}
                    </p>
                  </div>
                </div>
                <div className="mt-5 h-3 w-full overflow-hidden rounded-full bg-[#0a0b0d] ring-1 ring-[#1c1f25]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#d39b69] to-[#a16207] transition-all duration-500"
                    style={{ width: `${expensePct}%` }}
                  />
                </div>
                <p className={`mt-2 text-xs ${MUTED}`}>Expense as a share of income (capped at 100%)</p>
              </section>

              <section className="grid gap-6 lg:grid-cols-2">
                <div className={`${CARD} p-6`}>
                  <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a7f8a]">Top spending categories</h2>
                  <div className="mt-4 h-[260px] w-full min-h-[200px]">
                    {donut.length === 0 ? (
                      <div className={`flex h-full items-center justify-center text-sm ${MUTED}`}>
                        No expense categories this month.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                        <PieChart>
                          <Pie data={donut} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={56} outerRadius={88} paddingAngle={2}>
                            {donut.map((slice, i) => (
                              <Cell key={`${slice.name}-${i}`} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#12151c',
                              border: '1px solid #2a2f38',
                              borderRadius: 12,
                            }}
                            labelStyle={{ color: '#e8e9ec' }}
                            formatter={(v) => formatCurrency(v)}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                <div className={`${CARD} p-6`}>
                  <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a7f8a]">Upcoming bills</h2>
                  <ul className="mt-4 space-y-3">
                    {bills.length === 0 ? (
                      <li className={`text-sm ${MUTED}`}>No active bills scheduled.</li>
                    ) : (
                      bills.map((b) => (
                        <li
                          key={b.id}
                          className={`flex flex-wrap items-center justify-between gap-2 ${CARD_INNER} px-4 py-3 transition hover:border-[#2a3038]`}
                        >
                          <div>
                            <p className={`font-medium ${HEADING}`}>{b.name}</p>
                            <p className={`text-xs ${MUTED}`}>
                              Due{' '}
                              {b.next_due_date
                                ? new Date(b.next_due_date).toLocaleDateString('en-IN', {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                  })
                                : '—'}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className={`font-semibold ${HEADING}`}>{b.amount != null ? formatCurrency(b.amount) : '—'}</p>
                            <p
                              className={`text-[10px] uppercase tracking-wider ${b.is_overdue ? 'text-red-400' : 'text-[#82ca9d]'}`}
                            >
                              {b.status}
                            </p>
                          </div>
                        </li>
                      ))
                    )}
                  </ul>
                </div>
              </section>

              <section className={`${CARD} p-6`}>
                <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a7f8a]">Frequent payments</h2>
                <p className={`mt-1 text-xs ${MUTED}`}>Top merchants by transaction count (this month)</p>
                <ul className="mt-4 space-y-3">
                  {merchants.length === 0 ? (
                    <li className={`text-sm ${MUTED}`}>No payee data on expenses this month.</li>
                  ) : (
                    merchants.map((m) => (
                      <li
                        key={m.payee}
                        className={`flex items-center justify-between ${CARD_INNER} px-4 py-3 transition hover:border-[#2a3038]`}
                      >
                        <span className={`font-medium ${HEADING}`}>{m.payee}</span>
                        <span className={`text-sm tabular-nums ${MUTED}`}>
                          {m.count} txns · {formatCurrency(m.total)}
                        </span>
                      </li>
                    ))
                  )}
                </ul>
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

export default SightDashboard
