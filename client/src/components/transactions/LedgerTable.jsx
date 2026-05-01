import { memo } from 'react'
import { formatCompactCurrency, formatTxnDate } from '../../lib/finance'
import TransactionIcon from './TransactionIcon'

const LedgerRow = memo(({ txn, isActive, onClick }) => {
  const date = formatTxnDate(txn.date)
  const isIncome = txn.type === 'income'
  const isLinked = !!txn.account_id
  const displayName = txn.payee || txn.description || txn.category || '—'
  const categorySuggestion = txn.category ? `Suggested: ${txn.category}` : 'Suggested: —'
  const sourceLabel = txn.is_manual ? 'Manual' : 'Gmail'

  return (
    <button
      type="button"
      onClick={() => onClick(txn.id)}
      className={`ledger-row flex min-w-[720px] w-full items-center gap-3 border-b border-[#14171e] px-5 py-4 text-left ${
        isActive ? 'ledger-row--active' : ''
      }`}
    >
      <p
        className={`w-[92px] shrink-0 text-right text-sm font-semibold tabular-nums ${
          isIncome ? 'text-emerald-400' : 'text-[#f4f5f7]'
        }`}
      >
        {isIncome ? '+' : '-'}
        {formatCompactCurrency(txn.amount)}
      </p>

      <div className="flex min-w-0 flex-[1.1] items-center gap-3">
        <TransactionIcon category={txn.category} payee={txn.payee} className="h-9 w-9 shrink-0" />
        <p className="truncate text-sm font-medium text-[#e8eaed]">{displayName}</p>
      </div>

      <div className="w-14 shrink-0">
        <span className="text-[11px] uppercase tracking-wider text-[#6b7080]">
          {date.month} {date.day}
        </span>
      </div>

      <p className="w-[128px] shrink-0 truncate text-[11px] text-[#7b818c]" title={categorySuggestion}>
        {categorySuggestion}
      </p>

      <span className="w-[72px] shrink-0 rounded-md border border-[#2a2d33] bg-[#12151b] px-2 py-1 text-center text-[10px] font-semibold uppercase tracking-wider text-[#9aa0ae]">
        {sourceLabel}
      </span>

      <div className="ml-auto w-[168px] shrink-0 text-right">
        {isLinked ? (
          <span className="status-badge status-badge--linked">
            <svg
              width="10"
              height="10"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
            Linked
          </span>
        ) : (
          <span className="status-badge status-badge--needs-account inline-flex max-w-full justify-end">
            Needs Account Assignment
          </span>
        )}
      </div>
    </button>
  )
})

const LedgerTable = ({
  transactions = [],
  selectedId,
  onSelect,
  page = 1,
  totalPages = 1,
  onPageChange,
  loading,
  filterChips,
}) => {
  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#1f2127] bg-[#0f1115]">
      {filterChips && (
        <div className="flex items-center gap-2 border-b border-[#14171e] px-5 py-3">{filterChips}</div>
      )}

      <div className="overflow-x-auto border-b border-[#1a1d24]">
        <div className="flex min-w-[720px] items-center gap-3 px-5 py-2.5">
          <span className="w-[92px] shrink-0 text-right text-[10px] font-bold uppercase tracking-[0.18em] text-[#5f6572]">
            Amount
          </span>
          <span className="min-w-0 flex-[1.1] text-[10px] font-bold uppercase tracking-[0.18em] text-[#5f6572]">
            Merchant
          </span>
          <span className="w-14 shrink-0 text-[10px] font-bold uppercase tracking-[0.18em] text-[#5f6572]">Date</span>
          <span className="w-[128px] shrink-0 text-[10px] font-bold uppercase tracking-[0.18em] text-[#5f6572]">
            Category
          </span>
          <span className="w-[72px] shrink-0 text-center text-[10px] font-bold uppercase tracking-[0.18em] text-[#5f6572]">
            Source
          </span>
          <span className="ml-auto w-[168px] shrink-0 text-right text-[10px] font-bold uppercase tracking-[0.18em] text-[#5f6572]">
            Status
          </span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-x-auto overflow-y-auto overscroll-y-contain">
        {loading && transactions.length === 0 ? (
          <div className="min-w-[720px] space-y-0">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-3 border-b border-[#14171e] px-5 py-4"
              >
                <div className="h-4 w-[92px] shrink-0 animate-pulse rounded bg-[#1a1c22]" />
                <div className="h-4 min-w-0 flex-1 animate-pulse rounded bg-[#1a1c22]" />
                <div className="h-4 w-14 shrink-0 animate-pulse rounded bg-[#1a1c22]" />
                <div className="h-4 w-[128px] shrink-0 animate-pulse rounded bg-[#1a1c22]" />
                <div className="h-6 w-[72px] shrink-0 animate-pulse rounded bg-[#1a1c22]" />
                <div className="ml-auto h-5 w-[140px] shrink-0 animate-pulse rounded bg-[#1a1c22]" />
              </div>
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <p className="text-3xl">📭</p>
            <p className="mt-3 text-sm text-[#6b7080]">No transactions found</p>
          </div>
        ) : (
          transactions.map((txn) => (
            <LedgerRow key={txn.id} txn={txn} isActive={selectedId === txn.id} onClick={onSelect} />
          ))
        )}
      </div>

      <div className="flex items-center justify-between border-t border-[#1a1d24] px-5 py-3">
        <p className="text-[11px] font-medium uppercase tracking-wider text-[#5f6572]">
          Page {page} / {totalPages}
        </p>
        <div className="flex gap-1">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="grid h-8 w-8 place-items-center rounded-md border border-[#23262d] bg-[#12151b] text-[#8b8f9b] transition hover:border-[#3a3d46] disabled:opacity-30"
          >
            ‹
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="grid h-8 w-8 place-items-center rounded-md border border-[#23262d] bg-[#12151b] text-[#8b8f9b] transition hover:border-[#3a3d46] disabled:opacity-30"
          >
            ›
          </button>
        </div>
      </div>
    </div>
  )
}

export default LedgerTable
