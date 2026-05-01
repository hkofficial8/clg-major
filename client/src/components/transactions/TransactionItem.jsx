import { memo } from 'react'
import { formatCurrency, formatTxnDate } from '../../lib/finance'
import TransactionIcon from './TransactionIcon'

// Strip regex/email-parsing artifacts from descriptions
const cleanDescription = (desc) => {
  if (!desc) return ''
  return desc
    .replace(/avl\s*bal[:\s]*₹?[\d,]+\.?\d*/gi, '')
    .replace(/available\s*bal(?:ance)?[:\s]*₹?[\d,]+\.?\d*/gi, '')
    .replace(/bal[:\s]*₹?[\d,]+\.?\d*/gi, '')
    .replace(/\bref\s*(?:no\.?|#)?\s*[\w\d]{6,}/gi, '')
    .replace(/\bupi\s*ref\s*[\d]+/gi, '')
    .replace(/\bUTR\s*:?\s*[\d\w]+/gi, '')
    .replace(/\bIMPS\s*:?\s*[\d]+/gi, '')
    .replace(/\bNEFT\s*:?\s*[\w\d]+/gi, '')
    .replace(/(?:INR|Rs\.?|₹)\s*[\d,]+\.?\d*/gi, '')
    .replace(/[\d]{10,}/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

const TransactionItem = memo(({ txn, isActive, onClick }) => {
  const isIncome = txn.type === 'income'
  const date = formatTxnDate(txn.date)
  const firstTag = Array.isArray(txn.tags) && txn.tags.length > 0 ? txn.tags[0] : null

  const cleaned = cleanDescription(txn.description || '')
  const displayName = txn.payee || cleaned || txn.category || '—'

  return (
    <button
      type="button"
      onClick={() => onClick(txn.id)}
      className={`group flex w-full items-center gap-3 rounded-lg border px-3 py-3 text-left transition-all duration-150 ${
        isActive
          ? 'border-[#d39b69]/50 bg-[#1a1610] shadow-[0_0_12px_rgba(211,155,105,0.06)]'
          : 'border-[#1e2028] bg-[#0f1115] hover:border-[#2a2d34] hover:bg-[#13151b]'
      }`}
    >
      <TransactionIcon category={txn.category} payee={txn.payee} />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-[#eceef1]">
          {displayName}
        </p>
        <div className="mt-0.5 flex items-center gap-2">
          <span className="text-[11px] uppercase tracking-wider text-[#6b7080]">
            {date.month} {date.day}
          </span>
          {firstTag && (
            <span className="rounded bg-[#1a1c24] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[#8b8f9b]">
              {firstTag}
            </span>
          )}
          {txn.is_bookmarked && <span className="text-xs text-[#d39b69]">★</span>}
        </div>
      </div>

      <p
        className={`shrink-0 text-sm font-semibold tabular-nums ${
          isIncome ? 'text-emerald-400' : 'text-[#f4f5f7]'
        }`}
      >
        {isIncome ? '+' : '-'}
        {formatCurrency(txn.amount)}
      </p>
    </button>
  )
})

export default TransactionItem
