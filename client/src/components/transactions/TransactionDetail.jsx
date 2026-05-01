import { useCallback, useMemo, useState } from 'react'
import { useTransactions } from '../../context/TransactionContext'
import { formatCurrency, formatTxnDate } from '../../lib/finance'
import TransactionIcon from './TransactionIcon'
import CustomTagsEditor from './CustomTagsEditor'
import { BROAD_CATEGORIES } from '../../lib/broadCategories'
import GroupSelector from './GroupSelector'
import SplitTransaction from './SplitTransaction'

const accent = {
  line: 'border-white/[0.07]',
  text: 'text-[#f5cda8]',
  border: 'border-[#d39b69]/35',
  bg: 'bg-[#d39b69]/12',
}

const DetailTile = ({ label, children, className = '' }) => (
  <div
    className={`group relative overflow-hidden rounded-xl border ${accent.line} bg-gradient-to-b from-white/[0.06] to-white/[0.02] px-4 py-3.5 shadow-sm transition duration-200 hover:border-[#d39b69]/25 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ${className}`}
  >
    <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.04] to-transparent opacity-0 transition duration-200 group-hover:opacity-100" />
    <p className="relative text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6e7380]">{label}</p>
    <div className="relative mt-2 min-h-[1.25rem] text-sm font-medium leading-snug tracking-tight text-[#eceef3]">{children}</div>
  </div>
)

const Panel = ({ title, description, children }) => (
  <section className="rounded-2xl border border-white/[0.06] bg-[#0e1016]/90 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-sm">
    <div className="mb-3 flex items-start justify-between gap-3">
      <div>
        <h4 className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#8b909d]">{title}</h4>
        {description ? <p className="mt-1 text-[11px] leading-relaxed text-[#5c616e]">{description}</p> : null}
      </div>
    </div>
    {children}
  </section>
)

const TransactionDetail = ({ onClose, accounts = [] }) => {
  const { selectedTxn: txn, updateTxn, deleteTxn } = useTransactions()
  const [editingNotes, setEditingNotes] = useState(false)
  const [notesValue, setNotesValue] = useState('')
  const [receiptUrl, setReceiptUrl] = useState('')
  const [showReceipt, setShowReceipt] = useState(false)
  const [showSplit, setShowSplit] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const quickUpdate = useCallback(async (id, field, value) => {
    setSaving(true)
    setError('')
    try {
      await updateTxn(id, { [field]: value })
    } catch (err) {
      setError(err?.response?.data?.message || 'Update failed')
    } finally {
      setSaving(false)
    }
  }, [updateTxn])

  const handleTagChange = useCallback(
    (tags) => {
      if (!txn) return
      quickUpdate(txn.id, 'tags', tags)
    },
    [txn?.id, quickUpdate]
  )

  const handleGroupChange = useCallback(
    (groupId) => {
      if (!txn) return
      quickUpdate(txn.id, 'group_id', groupId)
    },
    [txn?.id, quickUpdate]
  )

  const linkedAccountLabel = useMemo(() => {
    if (!txn?.account_id || !accounts?.length) return null
    const acct = accounts.find((a) => a.id === txn.account_id)
    if (!acct) return 'Linked account'
    const title = acct.nickname || acct.bank_name || 'Account'
    const tail = acct.last_four ? ` · •••• ${acct.last_four}` : ''
    return `${title}${tail}`
  }, [txn?.account_id, accounts])

  if (!txn) return null

  if (!txn.account_id) {
    return (
      <div className="flex h-full min-h-0 flex-col overflow-hidden bg-[#0c0e12]">
        <header className="flex shrink-0 items-center justify-between border-b border-white/[0.06] px-5 py-4">
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8b909d]">Transaction</h3>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-[#8b909d] transition hover:border-white/[0.12] hover:text-[#e8eaed]"
            aria-label="Close"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </header>
        <div className="flex flex-1 flex-col justify-center gap-4 px-6 py-10 text-center">
          <div className="mx-auto max-w-[16rem] rounded-2xl border border-amber-500/20 bg-amber-500/[0.06] px-5 py-6 shadow-[0_0_40px_-16px_rgba(245,205,168,0.25)]">
            <p className="text-sm font-medium leading-relaxed text-[#e8eaed]">
              Assign a bank account before tags, groups, or other details.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-[#7a808c]">
              Select this transaction from the list to open account linking.
            </p>
          </div>
        </div>
      </div>
    )
  }

  const isIncome = txn.type === 'income'
  const date = formatTxnDate(txn.date)
  const typeLabel = (txn.type || 'expense').toString()

  const handleSaveNotes = () => {
    quickUpdate(txn.id, 'notes', notesValue || null)
    setEditingNotes(false)
  }

  const handleSaveReceipt = () => {
    quickUpdate(txn.id, 'receipt_url', receiptUrl || null)
    setShowReceipt(false)
  }

  const handleDelete = async () => {
    if (!txn.is_manual) return
    setSaving(true)
    try {
      await deleteTxn(txn.id)
      onClose?.()
    } catch (err) {
      setError(err?.response?.data?.message || 'Delete failed')
      setSaving(false)
    }
  }

  const inputClass =
    'w-full rounded-xl border border-white/[0.08] bg-[#0a0c11] px-3.5 py-2.5 text-sm text-[#e8eaed] placeholder:text-[#4a505c] outline-none transition focus:border-[#d39b69]/45 focus:ring-2 focus:ring-[#d39b69]/15'

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-[#0c0e12]">
      <header className="sticky top-0 z-10 flex shrink-0 items-center justify-between border-b border-white/[0.06] bg-[#0c0e12]/90 px-5 py-4 backdrop-blur-md">
        <div>
          <h3 className={`text-sm font-semibold tracking-tight ${accent.text}`}>Transaction details</h3>
          <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.2em] text-[#5c616e]">SpendFlow</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="grid h-9 w-9 place-items-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-[#8b909d] transition hover:border-white/[0.14] hover:text-[#e8eaed]"
          aria-label="Close"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain px-5 pb-6 pt-5">
        <div className="space-y-6">
          {/* Hero */}
          <div
            className={`relative overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#141822] via-[#0f1118] to-[#0c0e14] p-6 ${isIncome ? 'shadow-[0_0_48px_-20px_rgba(52,211,153,0.35)]' : 'shadow-[0_0_48px_-20px_rgba(248,113,113,0.12)]'}`}
          >
            <div
              className={`pointer-events-none absolute -right-6 -top-6 h-40 w-40 rounded-full blur-3xl ${isIncome ? 'bg-emerald-500/15' : 'bg-rose-500/10'}`}
            />
            <div className="pointer-events-none absolute -bottom-8 left-1/2 h-32 w-32 -translate-x-1/2 rounded-full bg-[#d39b69]/10 blur-3xl" />

            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="relative shrink-0">
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/20 to-transparent opacity-40 blur-md" />
                  <div className="relative rounded-2xl border border-white/[0.12] bg-[#0a0c11] p-1 shadow-lg">
                    <TransactionIcon category={txn.category} payee={txn.payee} className="h-14 w-14 text-2xl" />
                  </div>
                </div>
                <div className="min-w-0 pt-0.5">
                  <p
                    className={`text-4xl font-semibold tabular-nums tracking-tight sm:text-[2.75rem] ${isIncome ? 'text-emerald-400' : 'text-[#f4f6fa]'}`}
                  >
                    {isIncome ? '+' : '-'}
                    {formatCurrency(txn.amount)}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] ${
                        isIncome
                          ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 shadow-[0_0_20px_-8px_rgba(52,211,153,0.5)]'
                          : 'border-white/[0.1] bg-white/[0.04] text-[#b8bcc8] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${isIncome ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-rose-400/90 shadow-[0_0_8px_rgba(251,113,133,0.6)]'}`} />
                      {typeLabel}
                    </span>
                    {linkedAccountLabel ? (
                      <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full border border-emerald-500/25 bg-emerald-500/[0.08] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-200/90">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" className="shrink-0 text-emerald-400/90" stroke="currentColor" strokeWidth="2">
                          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                        </svg>
                        <span className="truncate normal-case tracking-normal text-emerald-100/95">{linkedAccountLabel}</span>
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Detail grid */}
          <div className="grid grid-cols-2 gap-3">
            <DetailTile label="Date">
              {date.month} {date.day}
            </DetailTile>
            <DetailTile label="Payee" className="col-span-2 sm:col-span-1">
              {txn.payee || '—'}
            </DetailTile>
            <DetailTile label="Description" className="col-span-2">
              <span className="line-clamp-4">{txn.description || '—'}</span>
            </DetailTile>
          </div>

          <Panel
            title="Classification"
            description="Broad category drives reporting; custom tags are searchable labels on top."
          >
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.2em] text-[#6e7380]">
              Broad category
            </label>
            <select
              disabled={saving}
              value={txn.category || 'Uncategorized'}
              onChange={(e) => quickUpdate(txn.id, 'category', e.target.value)}
              className={`${inputClass} cursor-pointer disabled:opacity-50`}
            >
              {[...new Set([...(txn.category ? [String(txn.category)] : []), ...BROAD_CATEGORIES])]
                .sort((a, b) => a.localeCompare(b))
                .map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
            </select>
            <p className="mb-2 mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-[#6e7380]">Custom tags</p>
            <CustomTagsEditor
              selected={txn.tags || []}
              onChange={handleTagChange}
              disabled={saving}
            />
          </Panel>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => quickUpdate(txn.id, 'is_bookmarked', !txn.is_bookmarked)}
              disabled={saving}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-[11px] font-bold uppercase tracking-[0.15em] transition duration-200 active:scale-[0.98] disabled:opacity-40 ${
                txn.is_bookmarked
                  ? `${accent.border} ${accent.bg} ${accent.text} shadow-[0_0_24px_-8px_rgba(211,155,105,0.35)]`
                  : 'border-white/[0.08] bg-white/[0.03] text-[#9aa0ae] hover:border-[#d39b69]/30 hover:bg-white/[0.05] hover:text-[#e8eaed]'
              }`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill={txn.is_bookmarked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
              Bookmark
            </button>
            <button
              type="button"
              onClick={() => quickUpdate(txn.id, 'is_hidden', !txn.is_hidden)}
              disabled={saving}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-[11px] font-bold uppercase tracking-[0.15em] transition duration-200 active:scale-[0.98] disabled:opacity-40 ${
                txn.is_hidden
                  ? 'border-red-400/40 bg-red-500/10 text-red-300 shadow-[0_0_24px_-8px_rgba(248,113,113,0.35)]'
                  : 'border-white/[0.08] bg-white/[0.03] text-[#9aa0ae] hover:border-red-400/25 hover:bg-red-500/[0.06] hover:text-red-200/90'
              }`}
            >
              {txn.is_hidden ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="opacity-90">
                  <circle cx="12" cy="12" r="8" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" />
                </svg>
              )}
              Exclude
            </button>
          </div>

          <Panel title="Group" description="Bucket this line with trips, household, or clients.">
            <GroupSelector currentGroupId={txn.group_id} onSelect={handleGroupChange} />
          </Panel>

          <Panel title="Notes" description="Private context for you and your team.">
            {editingNotes ? (
              <div className="space-y-3">
                <textarea
                  value={notesValue}
                  onChange={(e) => setNotesValue(e.target.value)}
                  rows={4}
                  className={`${inputClass} min-h-[6.5rem] resize-y`}
                  placeholder="Add a note…"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleSaveNotes}
                    className="rounded-xl bg-gradient-to-r from-[#d39b69] to-[#e0ac7d] px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-black shadow-[0_8px_24px_-8px_rgba(211,155,105,0.45)] transition hover:shadow-[0_12px_28px_-8px_rgba(211,155,105,0.55)]"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingNotes(false)}
                    className="rounded-xl border border-white/[0.1] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8b909d] transition hover:border-white/[0.16] hover:text-[#d0d4de]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setNotesValue(txn.notes || '')
                  setEditingNotes(true)
                }}
                className="flex w-full items-start gap-3 rounded-xl border border-dashed border-white/[0.1] bg-[#0a0c11]/80 px-4 py-3.5 text-left transition hover:border-[#d39b69]/35 hover:bg-[#d39b69]/[0.04]"
              >
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-[#6e7380]">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 20h9M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
                  </svg>
                </span>
                <span className={`min-w-0 flex-1 text-sm leading-relaxed ${txn.notes ? 'text-[#e8eaed]' : 'text-[#6e7380]'}`}>
                  {txn.notes || 'Click to add notes…'}
                </span>
              </button>
            )}
          </Panel>

          <Panel title="Receipt" description="Link a hosted receipt or invoice PDF.">
            {txn.receipt_url ? (
              <div className="space-y-3">
                <a
                  href={txn.receipt_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 break-all rounded-xl border border-white/[0.08] bg-[#0a0c11] px-3.5 py-3 text-sm font-medium text-[#f5cda8] underline-offset-2 transition hover:border-[#d39b69]/35 hover:underline"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
                    <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
                  </svg>
                  {txn.receipt_url}
                </a>
                <button
                  type="button"
                  onClick={() => quickUpdate(txn.id, 'receipt_url', null)}
                  className="text-[11px] font-semibold uppercase tracking-[0.15em] text-red-400/90 transition hover:text-red-300"
                >
                  Remove
                </button>
              </div>
            ) : showReceipt ? (
              <div className="space-y-3">
                <input
                  type="url"
                  value={receiptUrl}
                  onChange={(e) => setReceiptUrl(e.target.value)}
                  placeholder="https://…"
                  className={inputClass}
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleSaveReceipt}
                    className="rounded-xl bg-gradient-to-r from-[#d39b69] to-[#e0ac7d] px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-black shadow-[0_8px_24px_-8px_rgba(211,155,105,0.45)] transition"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowReceipt(false)}
                    className="rounded-xl border border-white/[0.1] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8b909d] transition hover:border-white/[0.16] hover:text-[#d0d4de]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setReceiptUrl('')
                  setShowReceipt(true)
                }}
                className="flex w-full items-center gap-3 rounded-xl border border-dashed border-white/[0.1] bg-[#0a0c11]/80 px-4 py-3.5 text-left text-sm text-[#6e7380] transition hover:border-[#d39b69]/35 hover:text-[#d0d4de]"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/[0.08] bg-white/[0.03]">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" />
                  </svg>
                </span>
                Add receipt URL…
              </button>
            )}
          </Panel>

          <Panel title="Split" description="Break this charge across categories or cost centers.">
            {showSplit ? (
              <div className="rounded-xl border border-white/[0.06] bg-[#0a0c11]/60 p-4">
                <SplitTransaction txn={txn} onDone={() => setShowSplit(false)} onCancel={() => setShowSplit(false)} />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowSplit(true)}
                className="flex w-full items-center gap-3 rounded-xl border border-dashed border-white/[0.1] bg-[#0a0c11]/80 px-4 py-3.5 text-left text-sm text-[#6e7380] transition hover:border-[#d39b69]/35 hover:text-[#d0d4de]"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/[0.08] bg-white/[0.03]">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l7 7" />
                  </svg>
                </span>
                Split this transaction…
              </button>
            )}
          </Panel>

          {error && (
            <p className="rounded-xl border border-red-400/25 bg-red-500/10 px-4 py-3 text-sm text-red-200/95">{error}</p>
          )}
        </div>
      </div>

      {txn.is_manual && (
        <footer className="shrink-0 border-t border-white/[0.06] bg-[#0c0e12]/95 px-5 py-4 backdrop-blur-md">
          <button
            type="button"
            onClick={handleDelete}
            disabled={saving}
            className="w-full rounded-xl border border-red-500/35 bg-red-500/[0.08] py-3 text-[11px] font-bold uppercase tracking-[0.18em] text-red-300 transition hover:border-red-400/50 hover:bg-red-500/15 disabled:opacity-40"
          >
            Delete transaction
          </button>
        </footer>
      )}
    </div>
  )
}

export default TransactionDetail
