import { useCallback, useEffect, useState } from 'react'
import { fetchCategoryTransactions, saveCategoryBudget } from '../../api/categorizationApi'
import { formatCurrency, formatTxnDate } from '../../lib/finance'
import { getErrorMessage } from '../../lib/errorMessage'

const inputCls =
  'w-full rounded-xl border border-white/[0.08] bg-[#0a0c11] px-3.5 py-2.5 text-sm text-[#e8eaed] outline-none transition focus:border-[#d39b69]/45 focus:ring-2 focus:ring-[#d39b69]/15'

export default function CategorySpendDrawer({
  open,
  onClose,
  userId,
  categoryName,
  timeframe,
  totalSpent,
  monthlyLimit: initialLimit,
  onBudgetSaved,
}) {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(false)
  const [limitInput, setLimitInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const limitNum = parseFloat(String(limitInput).replace(/,/g, ''))
  const hasValidLimit = Number.isFinite(limitNum) && limitNum > 0
  const pct = hasValidLimit ? Math.min(150, (totalSpent / limitNum) * 100) : 0
  const displayPct = Math.round(Math.min(pct, 150))
  const barTone = pct > 100 ? 'bg-red-500' : pct > 80 ? 'bg-amber-400' : 'bg-[#d39b69]'

  const loadTxns = useCallback(async () => {
    if (!userId || !categoryName) return
    setLoading(true)
    setError('')
    try {
      const res = await fetchCategoryTransactions(userId, categoryName, timeframe)
      setTransactions(res?.data?.transactions ?? [])
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load transactions.'))
    } finally {
      setLoading(false)
    }
  }, [userId, categoryName, timeframe])

  useEffect(() => {
    if (open && categoryName) {
      setLimitInput(initialLimit != null && initialLimit !== '' ? String(initialLimit) : '')
      loadTxns()
    }
  }, [open, categoryName, timeframe, initialLimit, loadTxns])

  const handleSaveBudget = async () => {
    if (!userId || !categoryName) return
    const lim = parseFloat(String(limitInput).replace(/,/g, ''))
    if (!Number.isFinite(lim) || lim < 0) {
      setError('Enter a valid monthly limit (0 or more).')
      return
    }
    setSaving(true)
    setError('')
    try {
      await saveCategoryBudget(userId, { category_name: categoryName, monthly_limit: lim })
      onBudgetSaved?.()
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save budget.'))
    } finally {
      setSaving(false)
    }
  }

  const parseTags = (tags) => {
    if (!tags) return []
    if (Array.isArray(tags)) return tags.map((t) => String(t).trim()).filter(Boolean)
    try {
      const j = typeof tags === 'string' ? JSON.parse(tags) : tags
      return Array.isArray(j) ? j.map((t) => String(t).trim()).filter(Boolean) : []
    } catch {
      return []
    }
  }

  if (!open) return null

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm"
        aria-label="Close drawer"
        onClick={onClose}
      />
      <aside
        className="fixed inset-y-0 right-0 z-[71] flex w-full max-w-md flex-col border-l border-[#23262d] bg-[#0a0b0d] shadow-[-12px_0_48px_rgba(0,0,0,0.55)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cat-drawer-title"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-[#1c1f25] px-5 py-4">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7a7f8a]">Category</p>
            <h2 id="cat-drawer-title" className="truncate text-lg font-semibold text-[#f5cda8]">
              {categoryName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#2a2d34] text-[#9aa0ab] transition hover:border-[#d39b69]/40 hover:text-[#f5cda8]"
            aria-label="Close"
          >
            ×
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <section className="rounded-xl border border-[#1e2229] bg-[#0c0e12] p-4">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8b909d]">Monthly limit</h3>
            <p className="mt-1 text-xs text-[#6b7080]">Set a cap to track spend vs budget for this category.</p>
            <div className="mt-3 flex gap-2">
              <input
                type="number"
                min={0}
                step="100"
                value={limitInput}
                onChange={(e) => setLimitInput(e.target.value)}
                placeholder="0"
                className={inputCls}
              />
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveBudget}
                className="shrink-0 rounded-xl bg-gradient-to-r from-[#d39b69] to-[#e0ac7d] px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.12em] text-black disabled:opacity-40"
              >
                Save
              </button>
            </div>

            {hasValidLimit && (
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-[11px] text-[#9aa0ab]">
                  <span>Used this period</span>
                  <span className="font-mono text-[#f5cda8]">{displayPct}%</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-[#161a22]">
                  <div
                    className={`h-full rounded-full transition-all ${barTone}`}
                    style={{ width: `${Math.min(pct, 100)}%` }}
                  />
                </div>
                <p className="mt-1 font-mono text-xs text-[#8b919c]">
                  {formatCurrency(totalSpent)} / {formatCurrency(limitNum)}
                </p>
              </div>
            )}
          </section>

          {error ? (
            <p className="mt-4 rounded-lg border border-red-500/30 bg-red-950/30 px-3 py-2 text-sm text-red-200">{error}</p>
          ) : null}

          <section className="mt-6">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8b909d]">Transactions</h3>
            {loading ? (
              <p className="mt-3 text-sm text-[#6b7080]">Loading…</p>
            ) : transactions.length === 0 ? (
              <p className="mt-3 text-sm text-[#6b7080]">No transactions in this view.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {transactions.map((t) => {
                  const d = formatTxnDate(t.date)
                  const tagList = parseTags(t.tags)
                  return (
                    <li
                      key={t.id}
                      className="rounded-xl border border-[#1e2229] bg-[#0c0e12] px-3 py-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#eceef3]">{t.payee || t.description || '—'}</p>
                          <p className="mt-0.5 text-[11px] text-[#6b7080]">
                            {d.month} {d.day} · {t.type}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-sm text-[#f5cda8]">{formatCurrency(t.amount)}</span>
                      </div>
                      {tagList.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {tagList.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md border border-[#7c3aed]/35 bg-[#7c3aed]/15 px-2 py-0.5 text-[10px] font-medium text-[#c4b5fd]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      </aside>
    </>
  )
}
