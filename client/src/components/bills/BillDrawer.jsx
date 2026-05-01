import { useCallback, useEffect, useState } from 'react'
import { useBills } from '../../context/BillContext'

const fieldLabel = 'mb-1 block text-[11px] uppercase tracking-wider text-[#6b7080]'
const fieldValue = 'text-sm text-[#e8e9ec]'
const sectionCls = 'border-b border-[#1a1c22] px-5 py-4'
const btnBase = 'rounded-md px-3 py-1.5 text-xs font-medium transition'

export default function BillDrawer({ onClose }) {
  const { selectedBill, updateBill, payBill, getBillLogs } = useBills()
  const [logs, setLogs] = useState([])
  const [loadingLogs, setLoadingLogs] = useState(false)
  const [paying, setPaying] = useState(false)

  const bill = selectedBill
  const billId = bill?.id

  useEffect(() => {
    if (!billId) return
    setLoadingLogs(true)
    getBillLogs(billId).then((res) => {
      setLogs(res.data.logs)
      setLoadingLogs(false)
    }).catch(() => setLoadingLogs(false))
  }, [billId, getBillLogs])

  const handleStatusToggle = useCallback(async (newStatus) => {
    if (!bill) return
    await updateBill(bill.id, { status: newStatus })
  }, [bill, updateBill])

  const handlePay = useCallback(async () => {
    if (!bill || paying) return
    setPaying(true)
    try {
      await payBill(bill.id, { date: new Date().toISOString().split('T')[0] })
      const res = await getBillLogs(bill.id)
      setLogs(res.data.logs)
    } finally {
      setPaying(false)
    }
  }, [bill, paying, payBill, getBillLogs])

  if (!bill) return null

  const formattedAmount = bill.amount
    ? `₹${parseFloat(bill.amount).toLocaleString('en-IN')}`
    : 'Variable'

  return (
    <>
      <div className={`${sectionCls} bg-[#0f1115]`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{bill.icon || '📄'}</span>
            <div>
              <h2 className="text-lg font-semibold text-[#f3f3f4]">{bill.name}</h2>
              <p className="text-xs uppercase tracking-wider text-[#d39b69]">{bill.frequency}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-[#6b7080] transition hover:bg-[#1a1c22] hover:text-[#d0d2d7]"
          >
            ✕
          </button>
        </div>
      </div>

      <div className={`${sectionCls} bg-[#0f1115]`}>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className={fieldLabel}>Amount</span>
            <p className={`${fieldValue} font-semibold text-[#f5cda8]`}>{formattedAmount}</p>
          </div>
          <div>
            <span className={fieldLabel}>Type</span>
            <p className={fieldValue}>{bill.amount_type}</p>
          </div>
          <div>
            <span className={fieldLabel}>Next Due</span>
            <p className={fieldValue}>
              {bill.next_due_date
                ? new Date(bill.next_due_date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                : '—'}
            </p>
          </div>
          <div>
            <span className={fieldLabel}>Last Paid</span>
            <p className={fieldValue}>
              {bill.last_paid_date
                ? new Date(bill.last_paid_date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                : 'Never'}
            </p>
          </div>
          {bill.merchant_name && (
            <div>
              <span className={fieldLabel}>Merchant</span>
              <p className={fieldValue}>{bill.merchant_name}</p>
            </div>
          )}
          {bill.tag && (
            <div>
              <span className={fieldLabel}>Tag</span>
              <span className="inline-block rounded-full bg-[#d39b69]/15 px-2 py-0.5 text-xs text-[#d39b69]">{bill.tag}</span>
            </div>
          )}
          <div>
            <span className={fieldLabel}>Auto-detect</span>
            <p className={fieldValue}>{bill.auto_detect ? 'On' : 'Off'}</p>
          </div>
          <div>
            <span className={fieldLabel}>Reminder</span>
            <p className={fieldValue}>{bill.reminder_days_before} days before</p>
          </div>
        </div>
      </div>

      <div className={sectionCls}>
        <span className={fieldLabel}>Actions</span>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handlePay}
            disabled={paying}
            className={`${btnBase} bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30 disabled:opacity-50`}
          >
            {paying ? 'Paying…' : '✓ Mark as Paid'}
          </button>
          {bill.status === 'active' && (
            <button type="button" onClick={() => handleStatusToggle('paused')} className={`${btnBase} bg-amber-600/20 text-amber-400 hover:bg-amber-600/30`}>
              ⏸ Pause
            </button>
          )}
          {bill.status === 'paused' && (
            <button type="button" onClick={() => handleStatusToggle('active')} className={`${btnBase} bg-blue-600/20 text-blue-400 hover:bg-blue-600/30`}>
              ▶ Resume
            </button>
          )}
          {bill.status !== 'stopped' && (
            <button type="button" onClick={() => handleStatusToggle('stopped')} className={`${btnBase} bg-red-600/20 text-red-400 hover:bg-red-600/30`}>
              ■ Stop
            </button>
          )}
          {bill.status === 'stopped' && (
            <button type="button" onClick={() => handleStatusToggle('active')} className={`${btnBase} bg-blue-600/20 text-blue-400 hover:bg-blue-600/30`}>
              ▶ Reactivate
            </button>
          )}
        </div>
      </div>

      <div className="px-5 py-4">
        <span className={fieldLabel}>Payment History</span>
        {loadingLogs ? (
          <div className="mt-3 space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-8 animate-pulse rounded bg-[#1a1c22]" />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <p className="mt-2 text-xs text-[#4a4e5a]">No payments recorded yet</p>
        ) : (
          <div className="mt-2 max-h-48 space-y-1.5 overflow-y-auto">
            {logs.map((log) => (
              <div key={log.id} className="flex items-center justify-between rounded-md bg-[#12141a] px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${log.status === 'paid' ? 'bg-emerald-400' : log.status === 'missed' ? 'bg-red-400' : 'bg-amber-400'}`} />
                  <span className="text-xs capitalize text-[#9a9daa]">{log.status}</span>
                </div>
                <div className="flex items-center gap-3">
                  {log.amount && <span className="text-xs text-[#e8e9ec]">₹{parseFloat(log.amount).toLocaleString('en-IN')}</span>}
                  <span className="text-[10px] text-[#6b7080]">
                    {new Date(log.date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
