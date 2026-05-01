import { useEffect, useState } from 'react'
import { createTransaction } from '../../api/transactionApi'
import CustomTagsEditor from './CustomTagsEditor'
import { BROAD_CATEGORIES } from '../../lib/broadCategories'

const initialForm = () => ({
  type: 'expense',
  amount: '',
  category: 'Uncategorized',
  payee: '',
  description: '',
  tags: [],
  date: '',
  account_id: '',
  group_id: '',
  notes: '',
})

const labelCls =
  'mb-1.5 block text-[10px] font-bold uppercase tracking-[0.2em] text-[#6e7380]'

const inputCls =
  'w-full rounded-xl border border-white/[0.08] bg-[#0a0c11] px-3.5 py-2.5 text-sm text-[#e8eaed] placeholder:text-[#4a505c] outline-none transition focus:border-[#d39b69]/45 focus:ring-2 focus:ring-[#d39b69]/15'

const BankGlyph = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-[#8b8f9b]">
    <path d="M3 10h18M5 10v10M9 10v10M15 10v10M19 10v10" strokeLinecap="round" />
    <path d="M2 22h20M12 2L3 7h18L12 2z" strokeLinejoin="round" />
  </svg>
)

const AddTransactionModal = ({ open, onClose, accounts = [], contextAddTxn, onRequestAddAccount }) => {
  const [form, setForm] = useState(initialForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setForm(initialForm())
      setError('')
    }
  }, [open])

  if (!open) return null

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!form.amount || parseFloat(form.amount) <= 0) {
      setError('Amount is required and must be positive')
      return
    }
    if (!form.category || !String(form.category).trim()) {
      setError('Category is required')
      return
    }

    const payload = {
      type: form.type,
      amount: parseFloat(form.amount),
      category: form.category.trim(),
      payee: form.payee.trim() || undefined,
      description: form.description.trim() || undefined,
      tags: form.tags.length > 0 ? form.tags : undefined,
      date: form.date ? new Date(form.date).toISOString() : undefined,
      account_id: form.account_id || undefined,
      group_id: form.group_id || undefined,
      notes: form.notes.trim() || undefined,
    }

    setSaving(true)
    try {
      if (contextAddTxn) {
        await contextAddTxn(payload)
      } else {
        await createTransaction(payload)
      }
      onClose()
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to create transaction')
    } finally {
      setSaving(false)
    }
  }

  const backdropClose = (e) => {
    if (e.target === e.currentTarget) onClose()
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/65 px-4 backdrop-blur-md animate-fade-in"
      onClick={backdropClose}
      role="presentation"
    >
      <div
        className="relative flex max-h-[min(92dvh,44rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0c0e12] shadow-[0_24px_80px_-20px_rgba(0,0,0,0.85)] animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-txn-title"
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#d39b69]/[0.06] via-transparent to-transparent" />
        <div className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-[#d39b69]/10 blur-3xl" />

        <header className="relative flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.06] px-6 pb-4 pt-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#5c616e]">SpendFlow</p>
            <h3 id="add-txn-title" className="mt-1 text-lg font-semibold tracking-tight text-[#f5cda8]">
              Quick add transaction
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#6e7380]">
              Log a manual entry. It appears in your list right away.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-[#8b909d] transition hover:border-white/[0.14] hover:text-[#e8eaed]"
            aria-label="Close"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </header>

        <form onSubmit={handleSubmit} className="relative min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-6 py-5">
          <div className="space-y-5">
            {/* Type */}
            <div>
              <span className={labelCls}>Type</span>
              <div className="mt-2 inline-flex rounded-2xl border border-white/[0.06] bg-[#0a0c11] p-1">
                {['expense', 'income'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => set('type', t)}
                    className={`rounded-xl px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.14em] transition duration-200 ${
                      form.type === t
                        ? t === 'income'
                          ? 'bg-gradient-to-b from-emerald-500/25 to-emerald-500/10 text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                          : 'bg-gradient-to-b from-rose-500/25 to-rose-500/10 text-rose-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                        : 'text-[#6e7380] hover:text-[#b8bcc8]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Amount (INR)</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.amount}
                  onChange={(e) => set('amount', e.target.value)}
                  placeholder="0.00"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Date</label>
                <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} className={inputCls} />
              </div>
            </div>

            <div>
              <label className={labelCls}>Broad category</label>
              <select
                value={form.category}
                onChange={(e) => set('category', e.target.value)}
                className={inputCls}
              >
                {BROAD_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelCls}>Payee / receiver</label>
              <input
                type="text"
                value={form.payee}
                onChange={(e) => set('payee', e.target.value)}
                placeholder="e.g. Amazon, Employer"
                className={inputCls}
              />
            </div>

            {/* Account */}
            <div className="rounded-2xl border border-white/[0.06] bg-[#0e1016]/90 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8b909d]">Linked account</span>
                <span className="text-[10px] text-[#5c616e]">Optional</span>
              </div>
              {accounts.length > 0 ? (
                <div className="max-h-44 space-y-2 overflow-y-auto overscroll-y-contain pr-1">
                  <button
                    type="button"
                    onClick={() => set('account_id', '')}
                    className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                      !form.account_id
                        ? 'border-[#d39b69]/50 bg-[#d39b69]/10 text-[#f5cda8]'
                        : 'border-white/[0.06] bg-[#0a0c11] text-[#9aa0ae] hover:border-white/[0.12]'
                    }`}
                  >
                    <span className="text-xs font-medium">No account (unlinked)</span>
                  </button>
                  {accounts.map((acct) => {
                    const selected = form.account_id === acct.id
                    const title = acct.nickname || acct.bank_name || 'Account'
                    const sub = [acct.bank_name, acct.last_four ? `•••• ${acct.last_four}` : null].filter(Boolean).join(' ')
                    return (
                      <button
                        key={acct.id}
                        type="button"
                        onClick={() => set('account_id', acct.id)}
                        className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                          selected
                            ? 'border-[#d39b69]/50 bg-gradient-to-b from-[#d39b69]/15 to-[#d39b69]/5 text-[#eceef3] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                            : 'border-white/[0.06] bg-[#0a0c11] hover:border-white/[0.12]'
                        }`}
                      >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/[0.08] bg-[#080a0f]">
                          <BankGlyph />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{title}</span>
                          <span className="mt-0.5 block truncate text-[11px] text-[#6e7380]">{sub || '—'}</span>
                        </span>
                        {selected ? (
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#d39b69] text-black">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                          </span>
                        ) : null}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-white/[0.1] bg-[#0a0c11]/80 px-4 py-4 text-center">
                  <p className="text-sm text-[#6e7380]">No bank accounts yet.</p>
                  {onRequestAddAccount ? (
                    <button
                      type="button"
                      onClick={onRequestAddAccount}
                      className="mt-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#f5cda8] transition hover:text-[#e0c4a8]"
                    >
                      + Add bank account
                    </button>
                  ) : null}
                </div>
              )}
            </div>

            <div>
              <label className={labelCls}>Description</label>
              <input
                type="text"
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                placeholder="Optional short description"
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Notes</label>
              <textarea
                value={form.notes}
                onChange={(e) => set('notes', e.target.value)}
                placeholder="Private notes…"
                rows={2}
                className={`${inputCls} min-h-[4.5rem] resize-y`}
              />
            </div>

            <div className="rounded-2xl border border-white/[0.06] bg-[#0e1016]/90 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#8b909d]">Custom tags</p>
              <p className="mb-3 text-[11px] text-[#5c616e]">Optional labels for search (e.g. Amazon, trip).</p>
              <CustomTagsEditor selected={form.tags} onChange={(t) => set('tags', t)} />
            </div>

            {error ? (
              <p className="rounded-xl border border-red-400/25 bg-red-500/10 px-4 py-3 text-sm text-red-200/95">{error}</p>
            ) : null}

            <div className="border-t border-white/[0.06] pt-5">
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-gradient-to-r from-[#d39b69] to-[#e0ac7d] py-3.5 text-[12px] font-bold uppercase tracking-[0.15em] text-black shadow-[0_8px_28px_-8px_rgba(211,155,105,0.45)] transition hover:shadow-[0_12px_32px_-8px_rgba(211,155,105,0.55)] disabled:opacity-40"
              >
                {saving ? 'Creating…' : 'Create transaction'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AddTransactionModal
