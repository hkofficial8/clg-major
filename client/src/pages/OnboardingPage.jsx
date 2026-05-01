import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createAccount } from '../api/accountApi'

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
  { value: 'savings', label: 'Savings', icon: '🏦' },
  { value: 'salary', label: 'Salary', icon: '💼' },
  { value: 'current', label: 'Current', icon: '📋' },
  { value: 'wallet', label: 'Wallet', icon: '📱' },
]

const OnboardingPage = () => {
  const navigate = useNavigate()
  const [step, setStep] = useState(1) // 1=welcome, 2=form
  const [form, setForm] = useState({
    bank_name: '',
    custom_bank: '',
    account_type: 'savings',
    initial_balance: '',
    nickname: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (error) setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const bankName = form.bank_name === 'Other' ? form.custom_bank : form.bank_name
    if (!bankName.trim()) return setError('Please select or enter a bank name')
    if (!form.initial_balance || Number(form.initial_balance) < 0) {
      return setError('Enter your current available balance (0 or more)')
    }

    setLoading(true)
    try {
      await createAccount({
        bank_name: bankName.trim(),
        account_type: form.account_type,
        initial_balance: Number(form.initial_balance),
        nickname: form.nickname.trim() || null,
      })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to create account'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#08090c] flex items-center justify-center p-4">
      <div className="w-full max-w-xl">
        {/* ═══ Step 1: Welcome ═══ */}
        {step === 1 && (
          <div className="text-center">
            {/* Logo mark */}
            <div className="mx-auto mb-8 flex h-20 w-20 items-center justify-center rounded-2xl border border-[#1f2127] bg-gradient-to-br from-[#141821] to-[#101318]">
              <span className="text-4xl">📊</span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-white mb-3">
              Welcome to <span className="text-[#38bd94]">SpendFlow</span>
            </h1>
            <p className="text-[#8e9199] text-base max-w-md mx-auto leading-relaxed mb-3">
              Your personal finance journey starts here.
              Add your first bank account to begin tracking your net worth.
            </p>
            <p className="text-[#5a6070] text-sm max-w-sm mx-auto mb-10">
              We don't import old transactions — your financial story starts fresh from today.
            </p>

            {/* Feature pills */}
            <div className="flex flex-wrap justify-center gap-3 mb-10">
              {[
                { icon: '📈', text: 'Net Worth Tracking' },
                { icon: '🏦', text: 'Multiple Accounts' },
                { icon: '💸', text: 'Transaction Logging' },
                { icon: '🔒', text: 'Private & Secure' },
              ].map((f) => (
                <span
                  key={f.text}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#1f2127] bg-[#0f1115] px-4 py-2 text-xs text-[#b0b4bd]"
                >
                  {f.icon} {f.text}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="rounded-xl bg-gradient-to-r from-[#38bd94] to-[#2bc48d] px-8 py-3.5 text-sm font-semibold text-[#0a0b0d] uppercase tracking-[0.15em] transition hover:shadow-[0_0_32px_rgba(56,189,148,0.3)] hover:scale-[1.02] active:scale-[0.98]"
            >
              Get Started →
            </button>
          </div>
        )}

        {/* ═══ Step 2: Add First Account ═══ */}
        {step === 2 && (
          <div className="rounded-2xl border border-[#1f2127] bg-[#0f1115] overflow-hidden">
            {/* Header */}
            <div className="border-b border-[#1a1d24] px-6 py-5">
              <div className="flex items-center gap-3 mb-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="text-[#6b7080] hover:text-white transition text-sm"
                >
                  ←
                </button>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-[#38bd94]" />
                  <span className="text-[10px] uppercase tracking-[0.3em] text-[#8e9199]">
                    Step 1 of 1
                  </span>
                </div>
              </div>
              <h2 className="text-xl font-semibold text-white">Add Your Bank Account</h2>
              <p className="text-xs text-[#6b7080] mt-1">
                This becomes your financial starting point. Tracking begins from today.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="px-6 py-5 space-y-5">
              {/* Bank name */}
              <div>
                <label className="block text-[11px] uppercase tracking-[0.2em] text-[#8e9199] mb-2">
                  Bank Name
                </label>
                <select
                  value={form.bank_name}
                  onChange={(e) => handleChange('bank_name', e.target.value)}
                  className="w-full rounded-lg border border-[#2a2d33] bg-[#12151b] px-3 py-3 text-sm text-[#d7dae0] outline-none focus:border-[#38bd94]/50 transition"
                >
                  <option value="">Select your bank</option>
                  {POPULAR_BANKS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
                {form.bank_name === 'Other' && (
                  <input
                    type="text"
                    value={form.custom_bank}
                    onChange={(e) => handleChange('custom_bank', e.target.value)}
                    placeholder="Enter bank or wallet name"
                    className="mt-2 w-full rounded-lg border border-[#2a2d33] bg-[#12151b] px-3 py-3 text-sm text-[#d7dae0] outline-none focus:border-[#38bd94]/50 placeholder:text-[#4a505a] transition"
                  />
                )}
              </div>

              {/* Account type */}
              <div>
                <label className="block text-[11px] uppercase tracking-[0.2em] text-[#8e9199] mb-2">
                  Account Type
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {ACCOUNT_TYPES.map((type) => (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => handleChange('account_type', type.value)}
                      className={`flex flex-col items-center gap-1.5 rounded-xl border px-3 py-3 transition ${
                        form.account_type === type.value
                          ? 'border-[#38bd94]/50 bg-[#38bd94]/8 text-[#38bd94]'
                          : 'border-[#2a2d33] bg-[#14181f] text-[#8e9199] hover:border-[#3a3f4a]'
                      }`}
                    >
                      <span className="text-lg">{type.icon}</span>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.08em]">
                        {type.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Balance */}
              <div>
                <label className="block text-[11px] uppercase tracking-[0.2em] text-[#8e9199] mb-2">
                  Current Available Balance
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5a6070] text-sm font-medium">₹</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.initial_balance}
                    onChange={(e) => handleChange('initial_balance', e.target.value)}
                    placeholder="25,000"
                    className="w-full rounded-lg border border-[#2a2d33] bg-[#12151b] pl-7 pr-3 py-3 text-sm text-[#d7dae0] outline-none focus:border-[#38bd94]/50 placeholder:text-[#4a505a] transition"
                  />
                </div>
                <p className="mt-1.5 text-[10px] text-[#4a505a]">
                  Enter your actual bank balance right now. This is your Day 1.
                </p>
              </div>

              {/* Nickname */}
              <div>
                <label className="block text-[11px] uppercase tracking-[0.2em] text-[#8e9199] mb-2">
                  Nickname <span className="text-[#4a505a]">(optional)</span>
                </label>
                <input
                  type="text"
                  value={form.nickname}
                  onChange={(e) => handleChange('nickname', e.target.value)}
                  placeholder="e.g. Main savings, Salary account"
                  className="w-full rounded-lg border border-[#2a2d33] bg-[#12151b] px-3 py-3 text-sm text-[#d7dae0] outline-none focus:border-[#38bd94]/50 placeholder:text-[#4a505a] transition"
                />
              </div>

              {/* Error */}
              {error && (
                <div className="rounded-lg border border-red-500/30 bg-red-950/20 px-3 py-2.5 text-xs text-red-300">
                  {error}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-[#38bd94] to-[#2bc48d] px-4 py-3.5 text-sm font-semibold text-[#0a0b0d] uppercase tracking-[0.12em] transition hover:shadow-[0_0_24px_rgba(56,189,148,0.25)] disabled:opacity-50"
              >
                {loading ? 'Setting up...' : 'Start Tracking →'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}

export default OnboardingPage
