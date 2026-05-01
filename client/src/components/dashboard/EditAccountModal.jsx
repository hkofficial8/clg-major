import { useState } from 'react'
import { updateAccount } from '../../api/accountApi'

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

const EditAccountModal = ({ isOpen, account, onClose, onSuccess }) => {
  const [form, setForm] = useState({
    bank_name: account?.bank_name || '',
    account_type: account?.account_type || 'savings',
    nickname: account?.nickname || '',
    last_four: account?.last_four || '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!isOpen || !account) return null

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (error) setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.bank_name.trim()) return setError('Bank name is required')

    setLoading(true)
    try {
      await updateAccount(account.id, {
        bank_name: form.bank_name.trim(),
        account_type: form.account_type,
        nickname: form.nickname.trim() || null,
        last_four: form.last_four.trim() || null,
      })
      onSuccess?.()
      onClose()
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update account')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md mx-4 rounded-2xl border border-[#1f2127] bg-[#0f1115] shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between border-b border-[#1a1d24] px-6 py-4">
          <div>
            <h3 className="text-lg font-semibold text-[#f0f1f3]">Edit Account</h3>
            <p className="text-xs text-[#6b7080] mt-0.5">Update account details</p>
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
          <div>
            <label className="block text-[11px] uppercase tracking-[0.2em] text-[#8e9199] mb-1.5">
              Bank Name
            </label>
            <input
              type="text"
              value={form.bank_name}
              onChange={(e) => handleChange('bank_name', e.target.value)}
              className="w-full rounded-lg border border-[#2a2d33] bg-[#12151b] px-3 py-2.5 text-sm text-[#d7dae0] outline-none focus:border-[#38bd94]/50 transition"
            />
          </div>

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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.2em] text-[#8e9199] mb-1.5">
                Nickname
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
                Last 4 Digits
              </label>
              <input
                type="text"
                maxLength={4}
                value={form.last_four}
                onChange={(e) => handleChange('last_four', e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="9829"
                className="w-full rounded-lg border border-[#2a2d33] bg-[#12151b] px-3 py-2.5 text-sm text-[#d7dae0] outline-none focus:border-[#38bd94]/50 placeholder:text-[#4a505a] transition"
              />
            </div>
          </div>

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
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default EditAccountModal
