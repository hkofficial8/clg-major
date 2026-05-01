import { useEffect, useState } from 'react'
import { fetchSplits, createSplits } from '../../api/transactionApi'
import { formatCurrency } from '../../lib/finance'

const emptySplit = () => ({ amount: '', category: '', payee: '' })

const SplitTransaction = ({ txn, onDone, onCancel }) => {
  const [splits, setSplits] = useState([emptySplit(), emptySplit()])
  const [existing, setExisting] = useState([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    fetchSplits(txn.id)
      .then((res) => {
        if (cancelled) return
        if (res.data.splits.length > 0) {
          setExisting(res.data.splits)
          setSplits(
            res.data.splits.map((s) => ({
              amount: String(s.amount),
              category: s.category || '',
              payee: s.payee || '',
            })),
          )
        }
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [txn.id])

  const total = splits.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0)
  const parentAmount = parseFloat(txn.amount)
  const remaining = parentAmount - total

  const updateSplit = (i, field, value) => {
    const next = [...splits]
    next[i] = { ...next[i], [field]: value }
    setSplits(next)
  }

  const addRow = () => setSplits([...splits, emptySplit()])

  const removeRow = (i) => {
    if (splits.length <= 2) return
    setSplits(splits.filter((_, idx) => idx !== i))
  }

  const handleSave = async () => {
    setError('')
    const parsed = splits.map((s) => ({
      amount: parseFloat(s.amount) || 0,
      category: s.category || undefined,
      payee: s.payee || undefined,
    }))

    const splitTotal = parsed.reduce((acc, s) => acc + s.amount, 0)
    if (Math.abs(splitTotal - parentAmount) > 0.01) {
      setError(`Split total (${formatCurrency(splitTotal)}) must match ${formatCurrency(parentAmount)}`)
      return
    }

    setSaving(true)
    try {
      await createSplits(txn.id, parsed)
      onDone?.()
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to save splits')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8b909d]">Split transaction</h4>
        <div className="flex items-center gap-3">
          <p className="text-xs font-medium tabular-nums text-[#9aa0ae]">Total {formatCurrency(parentAmount)}</p>
          {onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6e7380] transition hover:text-[#e8eaed]"
            >
              Close
            </button>
          ) : null}
        </div>
      </div>

      {existing.length > 0 && splits.length === existing.length && (
        <p className="text-[11px] font-medium text-[#7a808c]">Editing existing splits</p>
      )}

      <div className="space-y-2.5">
        {splits.map((s, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            <input
              type="number"
              step="0.01"
              value={s.amount}
              onChange={(e) => updateSplit(i, 'amount', e.target.value)}
              placeholder="Amount"
              className="w-full rounded-xl border border-white/[0.08] bg-[#080a0f] px-3 py-2 text-xs text-[#e8eaed] placeholder:text-[#4a505c] outline-none focus:border-[#d39b69]/45 focus:ring-2 focus:ring-[#d39b69]/15 sm:w-24"
            />
            <input
              type="text"
              value={s.category}
              onChange={(e) => updateSplit(i, 'category', e.target.value)}
              placeholder="Category"
              className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-[#080a0f] px-3 py-2 text-xs text-[#e8eaed] placeholder:text-[#4a505c] outline-none focus:border-[#d39b69]/45 focus:ring-2 focus:ring-[#d39b69]/15"
            />
            <input
              type="text"
              value={s.payee}
              onChange={(e) => updateSplit(i, 'payee', e.target.value)}
              placeholder="Payee"
              className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-[#080a0f] px-3 py-2 text-xs text-[#e8eaed] placeholder:text-[#4a505c] outline-none focus:border-[#d39b69]/45 focus:ring-2 focus:ring-[#d39b69]/15"
            />
            {splits.length > 2 && (
              <button
                type="button"
                onClick={() => removeRow(i)}
                className="rounded-xl border border-white/[0.08] px-3 py-2 text-xs text-red-400/90 transition hover:border-red-400/35 hover:bg-red-500/10"
              >
                ✕
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={addRow}
          className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#f5cda8] transition hover:text-[#e0c4a8]"
        >
          + Add split
        </button>
        <p className={`text-xs font-medium tabular-nums ${Math.abs(remaining) < 0.01 ? 'text-emerald-400' : 'text-red-400'}`}>
          Remaining {formatCurrency(Math.abs(remaining))}
        </p>
      </div>

      {error && <p className="rounded-lg border border-red-400/20 bg-red-500/10 px-3 py-2 text-xs text-red-300">{error}</p>}

      <button
        type="button"
        onClick={handleSave}
        disabled={saving || Math.abs(remaining) > 0.01}
        className="w-full rounded-xl bg-gradient-to-r from-[#d39b69] to-[#e0ac7d] px-4 py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-black shadow-[0_8px_24px_-8px_rgba(211,155,105,0.45)] transition hover:shadow-[0_12px_28px_-8px_rgba(211,155,105,0.55)] disabled:opacity-40"
      >
        {saving ? 'Saving…' : 'Save splits'}
      </button>
    </div>
  )
}

export default SplitTransaction
