import { useEffect, useState } from 'react'
import { updateAccount } from '../../api/accountApi'
import { formatCurrency } from '../../lib/finance'

const AdjustBalanceModal = ({ isOpen, account, onClose, onSuccess }) => {
  const [newBalance, setNewBalance] = useState('0')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (isOpen && account) {
      setNewBalance(
        account.current_balance != null ? String(account.current_balance) : '0'
      )
      setError('')
    }
  }, [isOpen, account?.id, account?.current_balance])

  if (!isOpen || !account) return null

  const currentBalance = parseFloat(account.current_balance) || 0
  const targetBalance = parseFloat(newBalance) || 0
  const difference = targetBalance - currentBalance

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isNaN(targetBalance) || targetBalance < 0) {
      return setError('Enter a valid balance (0 or more)')
    }

    setLoading(true)
    setError('')
    try {
      await updateAccount(account.id, {
        current_balance: targetBalance,
      })
      onSuccess?.()
      onClose()
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to adjust balance')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-sm mx-4 rounded-2xl border border-[#1f2127] bg-[#0f1115] shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between border-b border-[#1a1d24] px-6 py-4">
          <div>
            <h3 className="text-lg font-semibold text-[#f0f1f3]">Adjust Balance</h3>
            <p className="text-xs text-[#6b7080] mt-0.5">
              {account.nickname || account.bank_name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#6b7080] hover:text-[#d7dae0] text-xl transition"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {/* Current Balance */}
          <div className="rounded-xl border border-[#1f2127] bg-[#111419] px-4 py-3.5 text-center">
            <p className="text-[10px] uppercase tracking-[0.25em] text-[#6b7080]">
              Current Balance
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-[#f0f1f3]">
              {formatCurrency(currentBalance)}
            </p>
          </div>

          {/* New Balance */}
          <div>
            <label className="block text-[11px] uppercase tracking-[0.2em] text-[#8e9199] mb-1.5">
              New Balance (₹)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={newBalance}
              onChange={(e) => {
                setNewBalance(e.target.value)
                if (error) setError('')
              }}
              className="w-full rounded-lg border border-[#2a2d33] bg-[#12151b] px-3 py-2.5 text-sm text-[#d7dae0] outline-none focus:border-[#38bd94]/50 transition"
            />
          </div>

          {/* Difference indicator */}
          {difference !== 0 && (
            <div
              className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
                difference > 0
                  ? 'border-emerald-500/30 bg-emerald-950/20 text-emerald-400'
                  : 'border-rose-500/30 bg-rose-950/20 text-rose-400'
              }`}
            >
              {difference > 0 ? '↑' : '↓'} {formatCurrency(Math.abs(difference))} adjustment
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-950/20 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-gradient-to-r from-[#38bd94] to-[#2bc48d] px-4 py-3 text-sm font-semibold text-[#0a0b0d] uppercase tracking-[0.12em] transition hover:shadow-[0_0_24px_rgba(56,189,148,0.25)] disabled:opacity-50"
          >
            {loading ? 'Adjusting...' : 'Confirm Adjustment'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default AdjustBalanceModal
