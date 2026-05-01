import { memo, useState } from 'react'
import { getBillDisplayStatus } from '../../lib/billStatus'
import { useBills } from '../../context/BillContext'

const statusColors = {
  upcoming: 'bg-amber-500/15 text-amber-400',
  paid: 'bg-emerald-500/15 text-emerald-400',
  overdue: 'bg-red-500/15 text-red-400',
  inactive: 'bg-[#2a2d34] text-[#8f94a3]',
}

const BillCard = memo(({ bill, onOpen }) => {
  const { payBill, updateBillStatus } = useBills()
  const [busy, setBusy] = useState(null)
  const [err, setErr] = useState('')

  const status = getBillDisplayStatus(bill)
  const statusCls = statusColors[status] || statusColors.upcoming

  const formattedAmount = bill.amount
    ? `₹${parseFloat(bill.amount).toLocaleString('en-IN', { minimumFractionDigits: 0 })}`
    : 'Variable'

  const nextDue = bill.next_due_date
    ? new Date(bill.next_due_date + 'T00:00:00').toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—'

  const canMarkPaid =
    bill.status === 'active' &&
    bill.amount != null &&
    parseFloat(bill.amount) > 0

  const handlePauseResume = async (e) => {
    e.stopPropagation()
    setErr('')
    const next = bill.status === 'paused' ? 'active' : 'paused'
    setBusy('status')
    try {
      await updateBillStatus(bill.id, next)
    } catch (error) {
      setErr(error?.response?.data?.message || error?.message || 'Could not update status')
    } finally {
      setBusy(null)
    }
  }

  const handlePay = async (e) => {
    e.stopPropagation()
    if (!canMarkPaid) return
    setErr('')
    setBusy('pay')
    try {
      await payBill(bill.id, {})
    } catch (error) {
      setErr(error?.response?.data?.message || error?.message || 'Could not mark paid')
    } finally {
      setBusy(null)
    }
  }

  const inactive = bill.status === 'paused' || bill.status === 'stopped'

  return (
    <div
      className={`flex w-full items-stretch gap-0 overflow-hidden rounded-xl border border-[#1e2028] bg-[#101217] transition hover:border-[#d39b69]/30 hover:bg-[#12151c] ${
        inactive ? 'opacity-90' : ''
      }`}
    >
      <button
        type="button"
        onClick={() => onOpen(bill.id)}
        className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_120px_120px] items-center gap-3 px-4 py-3 text-left"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1a1c24] text-lg">
            {bill.icon || '📄'}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#f3f3f4]">{bill.name}</p>
            <p className="mt-0.5 text-xs text-[#7d8291]">
              {bill.category_label || bill.tag || 'Recurring Bill'}
            </p>
          </div>
        </div>

        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#6b7080]">Due Date</p>
          <p className="mt-0.5 text-sm font-medium text-[#e8e9ec]">{nextDue}</p>
        </div>

        <div className="text-right">
          <p className="text-2xl font-semibold leading-none text-[#ececf0]">{formattedAmount}</p>
          <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${statusCls}`}>
            {status === 'inactive' ? bill.status : status}
          </span>
        </div>
      </button>

      <div className="flex shrink-0 flex-col justify-center gap-1.5 border-l border-[#1a1c22] bg-[#0c0e12] px-2 py-2" onClick={(e) => e.stopPropagation()}>
        {bill.status === 'stopped' ? (
          <span className="px-1 text-center text-[10px] uppercase tracking-wider text-[#6b7080]">Stopped</span>
        ) : bill.status === 'paused' ? (
          <button
            type="button"
            disabled={busy === 'status'}
            onClick={handlePauseResume}
            className="rounded-md border border-[#2a2d34] px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#d0d2d7] transition hover:bg-[#1a1c22] disabled:opacity-40"
          >
            {busy === 'status' ? '…' : 'Resume'}
          </button>
        ) : (
          <button
            type="button"
            disabled={busy === 'status'}
            onClick={handlePauseResume}
            className="rounded-md border border-[#2a2d34] px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#d0d2d7] transition hover:bg-[#1a1c22] disabled:opacity-40"
          >
            {busy === 'status' ? '…' : 'Pause'}
          </button>
        )}
        {bill.status === 'active' && (
          <button
            type="button"
            disabled={!canMarkPaid || busy === 'pay'}
            onClick={handlePay}
            title={!canMarkPaid ? 'Set a fixed amount on this bill to mark paid from the list' : undefined}
            className="rounded-md bg-[#d39b69]/90 px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-black transition hover:bg-[#d39b69] disabled:cursor-not-allowed disabled:opacity-35"
          >
            {busy === 'pay' ? '…' : 'Mark paid'}
          </button>
        )}
        {err ? <p className="max-w-[7rem] text-[9px] leading-tight text-red-400">{err}</p> : null}
      </div>
    </div>
  )
})

BillCard.displayName = 'BillCard'

export default BillCard
