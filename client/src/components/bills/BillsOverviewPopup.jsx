import { useMemo } from 'react'
import { useBills } from '../../context/BillContext'
import { getKpiMetrics } from '../../lib/billStatus'

export default function BillsOverviewPopup({ onClose }) {
  const { bills } = useBills()

  const stats = useMemo(() => {
    const active = bills.filter((b) => b.status === 'active')
    const paused = bills.filter((b) => b.status === 'paused')
    const stopped = bills.filter((b) => b.status === 'stopped')
    const overdue = bills.filter((b) => b.is_overdue)

    const monthlyTotal = active.reduce((sum, b) => {
      const amt = parseFloat(b.amount) || 0
      switch (b.frequency) {
        case 'weekly': return sum + amt * 4.33
        case 'yearly': return sum + amt / 12
        default: return sum + amt
      }
    }, 0)

    const kpis = getKpiMetrics(bills)

    return {
      active: active.length,
      paused: paused.length,
      stopped: stopped.length,
      overdue: overdue.length,
      total: bills.length,
      monthlyTotal: Math.round(monthlyTotal),
      upcomingAmount: Math.round(kpis.upcomingAmount),
      overdueAmount: Math.round(kpis.overdueAmount),
    }
  }, [bills])

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 pt-24 animate-fade-in" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-xl border border-[#1e2028] bg-[#0f1115] shadow-2xl animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-[#1a1c22] px-5 py-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[#f5cda8]">Bills Overview</h3>
            <button type="button" onClick={onClose} className="text-[#6b7080] hover:text-[#d0d2d7]">✕</button>
          </div>
        </div>

        <div className="space-y-3 p-5">
          <div className="rounded-lg bg-[#12141a] p-4 text-center">
            <p className="text-3xl font-bold text-[#f5cda8]">₹{stats.monthlyTotal.toLocaleString('en-IN')}</p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-[#6b7080]">Est. Monthly Spend</p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg bg-[#12141a] px-3 py-2.5">
              <p className="text-lg font-semibold text-emerald-400">{stats.active}</p>
              <p className="text-[10px] text-[#6b7080]">Active</p>
            </div>
            <div className="rounded-lg bg-[#12141a] px-3 py-2.5">
              <p className="text-lg font-semibold text-amber-400">{stats.paused}</p>
              <p className="text-[10px] text-[#6b7080]">Paused</p>
            </div>
            <div className="rounded-lg bg-[#12141a] px-3 py-2.5">
              <p className="text-lg font-semibold text-[#9a9daa]">{stats.stopped}</p>
              <p className="text-[10px] text-[#6b7080]">Stopped</p>
            </div>
            <div className="rounded-lg bg-[#12141a] px-3 py-2.5">
              <p className="text-lg font-semibold text-red-400">{stats.overdue}</p>
              <p className="text-[10px] text-[#6b7080]">Overdue</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-[#2a2d34] bg-[#12141a] px-3 py-2.5">
              <p className="text-sm font-semibold text-[#f3f3f4]">₹{stats.upcomingAmount.toLocaleString('en-IN')}</p>
              <p className="text-[10px] text-[#6b7080]">Upcoming</p>
            </div>
            <div className="rounded-lg border border-[#3a2525] bg-[#12141a] px-3 py-2.5">
              <p className="text-sm font-semibold text-[#f2bbbb]">₹{stats.overdueAmount.toLocaleString('en-IN')}</p>
              <p className="text-[10px] text-[#6b7080]">Overdue</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
