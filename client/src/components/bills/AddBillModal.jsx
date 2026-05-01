import { useCallback, useEffect, useRef, useState } from 'react'
import { useBills } from '../../context/BillContext'
import { getErrorMessage } from '../../lib/errorMessage'
import { fetchTransactions } from '../../api/transactionApi'
import { fetchAccounts } from '../../api/dashboardApi'
import { accountsExcludingDemo } from '../../lib/accountsExcludingDemo'

const ICONS = ['📱', '🏠', '💡', '🎵', '📺', '🏋️', '☁️', '🚗', '📦', '💳', '🎮', '📰', '🍕', '💊', '🛡️', '📄']

const inputCls = 'w-full rounded-md border border-[#1e2028] bg-[#12141a] px-3 py-2.5 text-sm text-[#e8e9ec] outline-none placeholder:text-[#4a4e5a] focus:border-[#d39b69]/40'
const labelCls = 'mb-1.5 block text-[11px] uppercase tracking-wider text-[#6b7080]'
const btnPrimary = 'rounded-sm bg-[#d39b69] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-black transition hover:bg-[#c08a58]'
const btnSecondary = 'rounded-sm border border-[#2a2d34] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#d0d2d7] transition hover:bg-[#1a1c22]'

function todayIso() {
  return new Date().toISOString().split('T')[0]
}

const emptyForm = () => ({
  name: '',
  merchant_name: '',
  tag: '',
  linked_transaction_id: null,
  account_id: '',
  amount_type: 'fixed',
  amount: '',
  frequency: 'monthly',
  due_date: todayIso(),
  auto_detect: true,
  reminder_days_before: 3,
  icon: '📄',
})

export default function AddBillModal({ open, onClose }) {
  const { addBill } = useBills()
  const [tab, setTab] = useState('from_txn')
  const [form, setForm] = useState(emptyForm)
  const [submitting, setSubmitting] = useState(false)
  const [selectedTxn, setSelectedTxn] = useState(null)
  const [recentTxns, setRecentTxns] = useState([])
  const [txnSearch, setTxnSearch] = useState('')
  const [txnLoading, setTxnLoading] = useState(false)
  const [showTxnPicker, setShowTxnPicker] = useState(false)
  const [accounts, setAccounts] = useState([])
  const [accountsLoading, setAccountsLoading] = useState(false)
  const [formError, setFormError] = useState('')
  const txnFetched = useRef(false)

  useEffect(() => {
    if (!open) return
    setTab('from_txn')
    setForm(emptyForm())
    setSelectedTxn(null)
    setTxnSearch('')
    setShowTxnPicker(false)
    setFormError('')
    txnFetched.current = false

    setAccountsLoading(true)
    fetchAccounts()
      .then((res) => setAccounts(accountsExcludingDemo(res?.data?.accounts || [])))
      .catch(() => setAccounts([]))
      .finally(() => setAccountsLoading(false))
  }, [open])

  const loadRecentTxns = useCallback(() => {
    if (txnFetched.current) return
    txnFetched.current = true
    setTxnLoading(true)
    fetchTransactions({ limit: 50, page: 1 })
      .then((res) => setRecentTxns(res?.data?.transactions || []))
      .catch(() => {})
      .finally(() => setTxnLoading(false))
  }, [])

  const set = useCallback((field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }, [])

  const handleTxnSelect = useCallback((txn) => {
    setSelectedTxn(txn)
    setShowTxnPicker(false)
    setTxnSearch('')
    set('linked_transaction_id', txn.id)
    set('account_id', '')
    set('name', txn.payee || txn.description || txn.category || '')
    set('merchant_name', txn.payee || '')
    set('amount', String(txn.amount ?? ''))
  }, [set])

  const switchTab = (next) => {
    setFormError('')
    setTab(next)
    if (next === 'manual') {
      setSelectedTxn(null)
      set('linked_transaction_id', null)
      setShowTxnPicker(false)
    } else {
      set('account_id', '')
    }
  }

  const handleSubmit = useCallback(async () => {
    setFormError('')
    if (tab === 'from_txn') {
      if (!selectedTxn || !form.due_date?.trim()) {
        setFormError('Select a transaction and set a first due date.')
        return
      }
      if (form.amount_type === 'fixed' && (!form.amount || parseFloat(form.amount) <= 0)) {
        setFormError('Enter a positive amount for a fixed bill.')
        return
      }
    } else {
      if (!form.account_id) {
        setFormError('Choose a bank account for manual bills.')
        return
      }
      if (!form.name.trim() || !form.due_date?.trim()) {
        setFormError('Name and due date are required.')
        return
      }
      if (form.amount_type === 'fixed' && (!form.amount || parseFloat(form.amount) <= 0)) {
        setFormError('Enter a positive amount for a fixed bill.')
        return
      }
    }

    if (submitting) return
    setSubmitting(true)
    try {
      const base = {
        name: form.name.trim(),
        merchant_name: form.merchant_name?.trim() || undefined,
        tag: form.tag?.trim() || undefined,
        amount_type: form.amount_type,
        amount: form.amount ? parseFloat(form.amount) : undefined,
        frequency: form.frequency,
        due_date: form.due_date,
        auto_detect: form.auto_detect,
        reminder_days_before: form.reminder_days_before,
        icon: form.icon,
      }

      const body =
        tab === 'from_txn'
          ? { ...base, linked_transaction_id: selectedTxn.id }
          : { ...base, account_id: form.account_id }

      await addBill(body)
      onClose()
    } catch (e) {
      setFormError(getErrorMessage(e, 'Could not create bill'))
    } finally {
      setSubmitting(false)
    }
  }, [tab, selectedTxn, form, submitting, addBill, onClose])

  if (!open) return null

  const filteredTxns = txnSearch
    ? recentTxns.filter((t) => {
        const q = txnSearch.toLowerCase()
        return (
          (t.payee || '').toLowerCase().includes(q) ||
          (t.category || '').toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q)
        )
      })
    : recentTxns

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 animate-fade-in" onClick={onClose}>
      <div
        className="flex max-h-[min(92vh,40rem)] w-full max-w-2xl flex-col rounded-xl border border-[#1e2028] bg-[#0f1115] shadow-2xl animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 border-b border-[#1a1c22] px-5 py-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold uppercase tracking-wider text-[#f5cda8]">Add Recurring Bill</h2>
            <button type="button" onClick={onClose} className="text-[#6b7080] hover:text-[#d0d2d7]">
              ✕
            </button>
          </div>
          <div className="mt-3 flex rounded-lg border border-[#1e2028] bg-[#12141a] p-0.5">
            <button
              type="button"
              onClick={() => switchTab('from_txn')}
              className={`flex-1 rounded-md py-2 text-xs font-semibold uppercase tracking-wider transition ${
                tab === 'from_txn' ? 'bg-[#d39b69]/20 text-[#f5cda8]' : 'text-[#6b7080] hover:text-[#d0d2d7]'
              }`}
            >
              From transaction
            </button>
            <button
              type="button"
              onClick={() => switchTab('manual')}
              className={`flex-1 rounded-md py-2 text-xs font-semibold uppercase tracking-wider transition ${
                tab === 'manual' ? 'bg-[#d39b69]/20 text-[#f5cda8]' : 'text-[#6b7080] hover:text-[#d0d2d7]'
              }`}
            >
              Manual
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          {tab === 'from_txn' ? (
            <div className="space-y-4">
              <p className="text-sm text-[#9a9daa]">Anchor this bill to an existing transaction. The server records one of linked transaction or account — not both.</p>

              <div>
                <label className={labelCls}>Source transaction *</label>
                <button
                  type="button"
                  onClick={() => {
                    loadRecentTxns()
                    setShowTxnPicker((v) => !v)
                  }}
                  className="w-full rounded-lg border border-[#1e2028] bg-[#12141a] px-4 py-3 text-left text-sm text-[#e8e9ec] transition hover:border-[#2a2d34]"
                >
                  {selectedTxn
                    ? `${selectedTxn.payee || selectedTxn.description || selectedTxn.category} · ₹${parseFloat(selectedTxn.amount).toLocaleString('en-IN')}`
                    : 'Choose a transaction…'}
                </button>
                {showTxnPicker && (
                  <div className="mt-2 rounded-lg border border-[#1e2028] bg-[#0c0e12] shadow-xl">
                    <div className="border-b border-[#1a1c22] px-3 py-2">
                      <input
                        type="text"
                        value={txnSearch}
                        onChange={(e) => setTxnSearch(e.target.value)}
                        placeholder="Search payee, category…"
                        className="w-full rounded-md border border-[#1e2028] bg-[#12141a] px-3 py-2 text-xs text-[#e8e9ec] outline-none placeholder:text-[#4a4e5a] focus:border-[#d39b69]/40"
                      />
                    </div>
                    <div className="max-h-48 overflow-y-auto">
                      {txnLoading ? (
                        <div className="space-y-1.5 p-3">
                          {[1, 2, 3].map((i) => (
                            <div key={i} className="h-10 animate-pulse rounded-md bg-[#1a1c22]" />
                          ))}
                        </div>
                      ) : filteredTxns.length === 0 ? (
                        <p className="py-5 text-center text-xs text-[#4a4e5a]">No transactions found</p>
                      ) : (
                        filteredTxns.map((txn) => (
                          <button
                            key={txn.id}
                            type="button"
                            onClick={() => handleTxnSelect(txn)}
                            className="flex w-full items-center gap-3 px-3 py-2 text-left transition hover:bg-[#1a1c22]"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs text-[#e8e9ec]">{txn.payee || txn.description || txn.category}</p>
                              <p className="text-[10px] text-[#6b7080]">
                                {txn.category} · {new Date(txn.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                              </p>
                            </div>
                            <span className={`text-xs font-medium ${txn.type === 'income' ? 'text-emerald-400' : 'text-red-400'}`}>
                              ₹{parseFloat(txn.amount).toLocaleString('en-IN')}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className={labelCls}>Bill name *</label>
                <input type="text" value={form.name} onChange={(e) => set('name', e.target.value)} className={inputCls} placeholder="e.g. Netflix" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Frequency *</label>
                  <select value={form.frequency} onChange={(e) => set('frequency', e.target.value)} className={inputCls}>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>First due date *</label>
                  <input type="date" value={form.due_date} onChange={(e) => set('due_date', e.target.value)} className={inputCls} />
                </div>
              </div>

              <div>
                <label className={labelCls}>Amount type</label>
                <div className="flex gap-2">
                  {['fixed', 'variable'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => set('amount_type', t)}
                      className={`flex-1 rounded-md border px-3 py-2 text-sm capitalize transition ${
                        form.amount_type === t ? 'border-[#d39b69] bg-[#d39b69]/10 text-[#f5cda8]' : 'border-[#1e2028] bg-[#12141a] text-[#9a9daa]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              {form.amount_type === 'fixed' && (
                <div>
                  <label className={labelCls}>Amount (₹) *</label>
                  <input type="number" value={form.amount} onChange={(e) => set('amount', e.target.value)} min="0" step="0.01" className={inputCls} />
                </div>
              )}
              {form.amount_type === 'variable' && (
                <div>
                  <label className={labelCls}>Approximate amount (optional)</label>
                  <input type="number" value={form.amount} onChange={(e) => set('amount', e.target.value)} min="0" step="0.01" className={inputCls} />
                </div>
              )}

              <div className="flex items-center justify-between rounded-lg border border-[#1e2028] bg-[#12141a] p-4">
                <div>
                  <p className="text-sm font-medium text-[#e8e9ec]">Auto-detect</p>
                  <p className="mt-0.5 text-xs text-[#6b7080]">Match future transactions to this bill</p>
                </div>
                <button
                  type="button"
                  onClick={() => set('auto_detect', !form.auto_detect)}
                  className={`relative h-6 w-11 rounded-full transition ${form.auto_detect ? 'bg-[#d39b69]' : 'bg-[#2a2d34]'}`}
                >
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${form.auto_detect ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </button>
              </div>

              <div>
                <label className={labelCls}>Remind (days before)</label>
                <div className="flex flex-wrap gap-2">
                  {[0, 1, 3, 5, 7].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => set('reminder_days_before', d)}
                      className={`rounded-md border px-3 py-2 text-sm transition ${
                        form.reminder_days_before === d ? 'border-[#d39b69] bg-[#d39b69]/10 text-[#f5cda8]' : 'border-[#1e2028] bg-[#12141a] text-[#9a9daa]'
                      }`}
                    >
                      {d === 0 ? 'Off' : `${d}d`}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={labelCls}>Icon</label>
                <div className="grid grid-cols-8 gap-2">
                  {ICONS.map((icon) => (
                    <button
                      key={icon}
                      type="button"
                      onClick={() => set('icon', icon)}
                      className={`flex h-10 w-10 items-center justify-center rounded-lg border text-lg transition ${
                        form.icon === icon ? 'border-[#d39b69] bg-[#d39b69]/10' : 'border-[#1e2028] bg-[#12141a]'
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-[#9a9daa]">Manual bills require a bank account so payments can post correctly.</p>

              <div>
                <label className={labelCls}>Bank account *</label>
                <select
                  value={form.account_id}
                  onChange={(e) => set('account_id', e.target.value)}
                  disabled={accountsLoading}
                  className={inputCls}
                >
                  <option value="">{accountsLoading ? 'Loading…' : 'Select account'}</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nickname || a.bank_name || 'Account'} {a.last_four ? `· ${a.last_four}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelCls}>Bill name *</label>
                <input type="text" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Rent" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Merchant / payee</label>
                <input type="text" value={form.merchant_name} onChange={(e) => set('merchant_name', e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Tag</label>
                <input type="text" value={form.tag} onChange={(e) => set('tag', e.target.value)} placeholder="subscription" className={inputCls} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Frequency *</label>
                  <select value={form.frequency} onChange={(e) => set('frequency', e.target.value)} className={inputCls}>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>First due date *</label>
                  <input type="date" value={form.due_date} onChange={(e) => set('due_date', e.target.value)} className={inputCls} />
                </div>
              </div>

              <div>
                <label className={labelCls}>Amount type</label>
                <div className="flex gap-2">
                  {['fixed', 'variable'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => set('amount_type', t)}
                      className={`flex-1 rounded-md border px-3 py-2 text-sm capitalize transition ${
                        form.amount_type === t ? 'border-[#d39b69] bg-[#d39b69]/10 text-[#f5cda8]' : 'border-[#1e2028] bg-[#12141a] text-[#9a9daa]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              {form.amount_type === 'fixed' && (
                <div>
                  <label className={labelCls}>Amount (₹) *</label>
                  <input type="number" value={form.amount} onChange={(e) => set('amount', e.target.value)} min="0" step="0.01" className={inputCls} />
                </div>
              )}
              {form.amount_type === 'variable' && (
                <div>
                  <label className={labelCls}>Approximate amount (optional)</label>
                  <input type="number" value={form.amount} onChange={(e) => set('amount', e.target.value)} min="0" step="0.01" className={inputCls} />
                </div>
              )}

              <div className="flex items-center justify-between rounded-lg border border-[#1e2028] bg-[#12141a] p-4">
                <div>
                  <p className="text-sm font-medium text-[#e8e9ec]">Auto-detect</p>
                  <p className="mt-0.5 text-xs text-[#6b7080]">Match incoming transactions</p>
                </div>
                <button
                  type="button"
                  onClick={() => set('auto_detect', !form.auto_detect)}
                  className={`relative h-6 w-11 rounded-full transition ${form.auto_detect ? 'bg-[#d39b69]' : 'bg-[#2a2d34]'}`}
                >
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${form.auto_detect ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </button>
              </div>

              <div>
                <label className={labelCls}>Remind (days before)</label>
                <div className="flex flex-wrap gap-2">
                  {[0, 1, 3, 5, 7].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => set('reminder_days_before', d)}
                      className={`rounded-md border px-3 py-2 text-sm transition ${
                        form.reminder_days_before === d ? 'border-[#d39b69] bg-[#d39b69]/10 text-[#f5cda8]' : 'border-[#1e2028] bg-[#12141a] text-[#9a9daa]'
                      }`}
                    >
                      {d === 0 ? 'Off' : `${d}d`}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={labelCls}>Icon</label>
                <div className="grid grid-cols-8 gap-2">
                  {ICONS.map((icon) => (
                    <button
                      key={icon}
                      type="button"
                      onClick={() => set('icon', icon)}
                      className={`flex h-10 w-10 items-center justify-center rounded-lg border text-lg transition ${
                        form.icon === icon ? 'border-[#d39b69] bg-[#d39b69]/10' : 'border-[#1e2028] bg-[#12141a]'
                      }`}
                    >
                      {icon}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {formError ? <p className="mt-4 text-sm text-red-400">{formError}</p> : null}
        </div>

        <div className="flex shrink-0 items-center justify-between border-t border-[#1a1c22] px-5 py-3">
          <button type="button" onClick={onClose} className={btnSecondary}>
            Cancel
          </button>
          <button type="button" onClick={handleSubmit} disabled={submitting} className={`${btnPrimary} disabled:opacity-40`}>
            {submitting ? 'Creating…' : 'Create bill'}
          </button>
        </div>
      </div>
    </div>
  )
}
