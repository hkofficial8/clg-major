import { useState } from 'react'
import { createAccount } from '../../api/accountApi'

const POPULAR_BANKS = [
  'HDFC Bank',
  'SBI',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'PNB',
  'Bank of Baroda',
  'Canara Bank',
  'Yes Bank',
  'IDFC First Bank',
  'IndusInd Bank',
  'Union Bank',
  'Paytm Payments Bank',
  'PhonePe Wallet',
  'Google Pay',
  'Other',
]

const ACCOUNT_TYPES = [
  { value: 'savings', label: 'Savings' },
  { value: 'salary', label: 'Salary' },
  { value: 'current', label: 'Current' },
  { value: 'wallet', label: 'Wallet' },
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'fd', label: 'Fixed Deposit' },
  { value: 'ppf', label: 'PPF' },
  { value: 'other', label: 'Other' },
]

const AddAccountModal = ({ isOpen, onClose, onSuccess }) => {
  const [form, setForm] = useState({
    bank_name: '',
    custom_bank: '',
    account_type: 'savings',
    initial_balance: '',
    nickname: '',
    last_four: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!isOpen) return null

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (error) setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const bankName = form.bank_name === 'Other' ? form.custom_bank : form.bank_name
    if (!bankName.trim()) return setError('Bank name is required')
    if (!form.initial_balance || Number(form.initial_balance) < 0) {
      return setError('Enter a valid balance (0 or more)')
    }

    setLoading(true)
    try {
      const payload = {
        bank_name: bankName.trim(),
        account_type: form.account_type,
        initial_balance: Number(form.initial_balance),
        nickname: form.nickname.trim() || null,
        last_four: form.last_four.trim() || null,
      }
      await createAccount(payload)
      setForm({
        bank_name: '',
        custom_bank: '',
        account_type: 'savings',
        initial_balance: '',
        nickname: '',
        last_four: '',
      })
      onSuccess?.()
      onClose()
    } catch (err) {
      const msg =
        err?.response?.data?.message || err?.message || 'Failed to create account'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md mx-4 rounded-2xl border border-[#1f2127] bg-[#0f1115] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1a1d24] px-6 py-4">
          <div>
            <h3 className="text-lg font-semibold text-[#f0f1f3]">Add Bank Account</h3>
            <p className="text-xs text-[#6b7080] mt-0.5">
              Set your current balance to start tracking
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {/* Bank name */}
          <div>
            <label className="block text-[11px] uppercase tracking-[0.2em] text-[#8e9199] mb-1.5">
              Bank Name
            </label>
            <select
              value={form.bank_name}
              onChange={(e) => handleChange('bank_name', e.target.value)}
              className="w-full rounded-lg border border-[#2a2d33] bg-[#12151b] px-3 py-2.5 text-sm text-[#d7dae0] outline-none focus:border-[#38bd94]/50 transition"
            >
              <option value="">Select a bank</option>
              {POPULAR_BANKS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            {form.bank_name === 'Other' && (
              <input
                type="text"
                value={form.custom_bank}
                onChange={(e) => handleChange('custom_bank', e.target.value)}
                placeholder="Enter bank/wallet name"
                className="mt-2 w-full rounded-lg border border-[#2a2d33] bg-[#12151b] px-3 py-2.5 text-sm text-[#d7dae0] outline-none focus:border-[#38bd94]/50 placeholder:text-[#4a505a] transition"
              />
            )}
          </div>

          {/* Account type */}
          <div>
            <label className="block text-[11px] uppercase tracking-[0.2em] text-[#8e9199] mb-1.5">
              Account Type
            </label>
            <div className="flex flex-wrap gap-2">
              {ACCOUNT_TYPES.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => handleChange('account_type', type.value)}
                  className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] border transition ${
                    form.account_type === type.value
                      ? 'border-[#38bd94]/50 bg-[#38bd94]/10 text-[#38bd94]'
                      : 'border-[#2a2d33] bg-[#14181f] text-[#8e9199] hover:border-[#3a3f4a]'
                  }`}
                >
                  {type.label}
                </button>
              ))}
            </div>
          </div>

          {/* Balance */}
          <div>
            <label className="block text-[11px] uppercase tracking-[0.2em] text-[#8e9199] mb-1.5">
              Current Available Balance (₹)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form.initial_balance}
              onChange={(e) => handleChange('initial_balance', e.target.value)}
              placeholder="e.g. 25000"
              className="w-full rounded-lg border border-[#2a2d33] bg-[#12151b] px-3 py-2.5 text-sm text-[#d7dae0] outline-none focus:border-[#38bd94]/50 placeholder:text-[#4a505a] transition"
            />
          </div>

          {/* Nickname + Last four (side by side) */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.2em] text-[#8e9199] mb-1.5">
                Nickname (optional)
              </label>
              <input
                type="text"
                value={form.nickname}
                onChange={(e) => handleChange('nickname', e.target.value)}
                placeholder="e.g. Main savings"
                className="w-full rounded-lg border border-[#2a2d33] bg-[#12151b] px-3 py-2.5 text-sm text-[#d7dae0] outline-none focus:border-[#38bd94]/50 placeholder:text-[#4a505a] transition"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.2em] text-[#8e9199] mb-1.5">
                Last 4 Digits (optional)
              </label>
              <input
                type="text"
                maxLength={4}
                value={form.last_four}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 4)
                  handleChange('last_four', val)
                }}
                placeholder="9829"
                className="w-full rounded-lg border border-[#2a2d33] bg-[#12151b] px-3 py-2.5 text-sm text-[#d7dae0] outline-none focus:border-[#38bd94]/50 placeholder:text-[#4a505a] transition"
              />
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-950/20 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-gradient-to-r from-[#38bd94] to-[#2bc48d] px-4 py-3 text-sm font-semibold text-[#0a0b0d] uppercase tracking-[0.12em] transition hover:shadow-[0_0_24px_rgba(56,189,148,0.25)] disabled:opacity-50"
          >
            {loading ? 'Adding...' : 'Add Account'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default AddAccountModal
