import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BillProvider, useBills } from '../context/BillContext'
import Sidebar from '../components/dashboard/Sidebar'
import BillCard from '../components/bills/BillCard'
import BillDrawer from '../components/bills/BillDrawer'
import BillsCalendar from '../components/bills/BillsCalendar'
import AddBillModal from '../components/bills/AddBillModal'
import BillsOverviewPopup from '../components/bills/BillsOverviewPopup'
import { clearSession } from '../lib/tokenStorage'
import { getBillDisplayStatus, getKpiMetrics } from '../lib/billStatus'

const TAB_ITEMS = [
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'paid', label: 'Paid' },
  { id: 'inactive', label: 'Inactive' },
]

function billMatchesCalendarDay(bill, iso) {
  if (!iso || !bill) return true
  return bill.next_due_date === iso || bill.last_paid_date === iso
}

function BillsContent() {
  const navigate = useNavigate()
  const { bills, loading, selectedBill, loadBills, selectBill, dataMode, modeResolved } = useBills()
  const initialised = useRef(false)
  const [showAdd, setShowAdd] = useState(false)
  const [showOverview, setShowOverview] = useState(false)
  const [activeTab, setActiveTab] = useState('upcoming')
  const [showCalendar, setShowCalendar] = useState(false)
  const [calendarFilterDay, setCalendarFilterDay] = useState(null)

  useEffect(() => {
    if (initialised.current) return
    initialised.current = true
    loadBills()
  }, [loadBills])

  const handleLogout = useCallback(() => {
    clearSession()
    navigate('/login', { replace: true })
  }, [navigate])

  const handleSelectBill = useCallback((id) => {
    selectBill(id)
  }, [selectBill])

  const closeDrawer = useCallback(() => {
    selectBill(null)
  }, [selectBill])

  const tabbedBills = useMemo(
    () => bills.filter((bill) => getBillDisplayStatus(bill) === activeTab),
    [bills, activeTab],
  )

  const displayedBills = useMemo(() => {
    if (showCalendar && calendarFilterDay) {
      return tabbedBills.filter((bill) => billMatchesCalendarDay(bill, calendarFilterDay))
    }
    return tabbedBills
  }, [tabbedBills, showCalendar, calendarFilterDay])

  const kpis = getKpiMetrics(bills)

  return (
    <div className="flex min-h-screen bg-[#090a0c]">
      <Sidebar onLogout={handleLogout} />

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="shrink-0 border-b border-[#1a1c22] bg-[#0c0e12] px-6 py-6">
          <div className="mx-auto w-full max-w-[1160px]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-5xl font-semibold tracking-tight text-[#f3f3f4]">Recurring Bills</h1>
                <p className="mt-2 text-3xl leading-tight text-[#cfd2d8]">Avoid missed payments and unwanted subscriptions.</p>
                <p className="text-3xl leading-tight text-[#cfd2d8]">Your capital, meticulously allocated.</p>
                {modeResolved && dataMode === 'adminStatic' && (
                  <p className="mt-3 inline-block rounded-full border border-[#d39b69]/40 bg-[#d39b69]/10 px-3 py-1 text-[11px] uppercase tracking-wider text-[#f5cda8]">
                    Admin Demo Data
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowOverview(true)}
                  className="rounded-sm border border-[#4a4436] px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#f1d3b1] transition hover:bg-[#1a1c22]"
                >
                  Bills Overview
                </button>
                <button
                  type="button"
                  onClick={() => setShowAdd(true)}
                  className="rounded-sm bg-[#d39b69] px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-black transition hover:bg-[#c08a58]"
                >
                  + Add Recurring
                </button>
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-6 pb-6">
          <div className="mx-auto w-full max-w-[1160px]">
            <div className="mt-6 grid gap-3 md:grid-cols-3">
              <article className="rounded-xl border border-[#1e2028] bg-[#101217] px-6 py-5">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#6b7080]">Total Active Bills</p>
                <p className="mt-3 text-5xl font-semibold leading-none text-[#f3f3f4]">{kpis.activeCount}</p>
                <p className="mt-1 text-sm text-[#d39b69]">Subscriptions</p>
              </article>
              <article className="rounded-xl border border-[#1e2028] bg-[#101217] px-6 py-5">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#6b7080]">Upcoming Amount (INR)</p>
                <p className="mt-3 text-5xl font-semibold leading-none text-[#f3f3f4]">₹{Math.round(kpis.upcomingAmount).toLocaleString('en-IN')}</p>
                <p className="mt-1 text-sm text-[#f3f3f4]">Total</p>
              </article>
              <article className="rounded-xl border border-[#3a2525] bg-[#101217] px-6 py-5">
                <p className="text-[10px] uppercase tracking-[0.22em] text-[#6b7080]">Overdue Amount (INR)</p>
                <p className="mt-3 text-5xl font-semibold leading-none text-[#f0c3c3]">₹{Math.round(kpis.overdueAmount).toLocaleString('en-IN')}</p>
                <p className="mt-1 text-sm text-[#ff8a8a]">Action Required</p>
              </article>
            </div>

            <div className="mt-6 flex items-center justify-between border-b border-[#1a1c22]">
              <div className="flex items-center gap-8">
                {TAB_ITEMS.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setActiveTab(id)
                      setCalendarFilterDay(null)
                    }}
                    className={`border-b-2 px-1 pb-3 text-sm font-semibold uppercase tracking-[0.12em] transition ${
                      activeTab === id
                        ? 'border-[#d39b69] text-[#f5cda8]'
                        : 'border-transparent text-[#8f94a3] hover:text-[#d0d2d7]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCalendar((value) => {
                    const next = !value
                    if (!next) setCalendarFilterDay(null)
                    return next
                  })
                }}
                className={`rounded-md border px-3 py-1.5 text-xs uppercase tracking-wider transition ${
                  showCalendar
                    ? 'border-[#d39b69]/40 bg-[#d39b69]/10 text-[#f5cda8]'
                    : 'border-[#2a2d34] text-[#c4c7cf] hover:bg-[#1a1c22]'
                }`}
              >
                {showCalendar ? 'Back to List' : 'Calendar View'}
              </button>
            </div>

            <div className="mt-4">
              {showCalendar ? (
                <div className="grid gap-4 lg:grid-cols-[minmax(0,420px)_1fr] lg:items-start">
                  <BillsCalendar filterDayIso={calendarFilterDay} onFilterDayChange={setCalendarFilterDay} />
                  <div className="min-w-0">
                    <p className="mb-2 text-[11px] uppercase tracking-wider text-[#6b7080]">
                      {calendarFilterDay ? `Bills on ${calendarFilterDay}` : 'All bills in this tab — pick a day on the calendar to filter'}
                    </p>
                    {loading && bills.length === 0 ? (
                      <div className="space-y-3">
                        {[1, 2, 3, 4].map((i) => (
                          <div key={i} className="h-[82px] animate-pulse rounded-xl border border-[#1e2028] bg-[#0f1115]" />
                        ))}
                      </div>
                    ) : displayedBills.length === 0 ? (
                      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#1e2028] py-16">
                        <span className="text-3xl">📭</span>
                        <p className="mt-3 text-center text-sm text-[#6b7080]">
                          {calendarFilterDay
                            ? `No bills on ${calendarFilterDay} in this tab`
                            : activeTab === 'paid'
                              ? 'No bills in Paid — bills appear here after you pay and the next due date is in the future'
                              : `No bills in ${TAB_ITEMS.find((t) => t.id === activeTab)?.label ?? activeTab}`}
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowAdd(true)}
                          className="mt-4 rounded-sm bg-[#d39b69] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-black transition hover:bg-[#c08a58]"
                        >
                          + Add New Bill
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {displayedBills.map((bill) => (
                          <BillCard key={bill.id} bill={bill} onOpen={handleSelectBill} />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : loading && bills.length === 0 ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-[82px] animate-pulse rounded-xl border border-[#1e2028] bg-[#0f1115]" />
                  ))}
                </div>
              ) : displayedBills.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#1e2028] py-20">
                  <span className="text-4xl">📭</span>
                  <p className="mt-3 text-sm text-[#6b7080]">
                    {activeTab === 'paid'
                      ? 'No bills in Paid — bills appear here after you pay and the next due date is in the future'
                      : `No bills in ${TAB_ITEMS.find((t) => t.id === activeTab)?.label ?? activeTab}`}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAdd(true)}
                    className="mt-4 rounded-sm bg-[#d39b69] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-black transition hover:bg-[#c08a58]"
                  >
                    + Add New Bill
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {displayedBills.map((bill) => (
                    <BillCard key={bill.id} bill={bill} onOpen={handleSelectBill} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {selectedBill && (
        <div className="fixed inset-0 z-40 flex justify-end animate-fade-in">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={closeDrawer}
            onKeyDown={(e) => e.key === 'Escape' && closeDrawer()}
            role="button"
            tabIndex={-1}
            aria-label="Close drawer"
          />
          <div className="relative h-full w-full max-w-lg overflow-y-auto border-l border-[#1a1c22] bg-[#0c0e12] shadow-2xl animate-slide-right">
            <BillDrawer onClose={closeDrawer} />
          </div>
        </div>
      )}

      <AddBillModal open={showAdd} onClose={() => setShowAdd(false)} />
      {showOverview && <BillsOverviewPopup onClose={() => setShowOverview(false)} />}
    </div>
  )
}

const BillsPage = () => (
  <BillProvider>
    <BillsContent />
  </BillProvider>
)

export default BillsPage
