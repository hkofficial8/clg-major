import { useNavigate } from 'react-router-dom'
import { formatCurrency, formatTxnDate } from '../../lib/finance'

const categoryColors = {
  food: 'bg-orange-950/60 text-orange-300 border-orange-800/30',
  shopping: 'bg-blue-950/60 text-blue-300 border-blue-800/30',
  entertainment: 'bg-purple-950/60 text-purple-300 border-purple-800/30',
  utilities: 'bg-cyan-950/60 text-cyan-300 border-cyan-800/30',
  transport: 'bg-yellow-950/60 text-yellow-300 border-yellow-800/30',
  health: 'bg-emerald-950/60 text-emerald-300 border-emerald-800/30',
  salary: 'bg-green-950/60 text-green-300 border-green-800/30',
  income: 'bg-green-950/60 text-green-300 border-green-800/30',
  expense: 'bg-rose-950/40 text-rose-300 border-rose-800/20',
}

const getCategoryStyle = (category) => {
  if (!category) return 'bg-[#1a1c24] text-[#8b8f9b] border-[#2a2d34]'
  const key = category.toLowerCase()
  return categoryColors[key] || 'bg-[#1a1c24] text-[#8b8f9b] border-[#2a2d34]'
}

const TxnTypeIcon = ({ isIncome }) => (
  <div
    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm ${
      isIncome
        ? 'border border-emerald-700/30 bg-emerald-950/60 text-emerald-400'
        : 'border border-rose-700/20 bg-rose-950/40 text-rose-400'
    }`}
  >
    {isIncome ? '↓' : '↑'}
  </div>
)

const TransactionsPanel = ({ transactions = [], onQuickAdd }) => {
  const navigate = useNavigate()

  return (
    <section className="flex flex-col overflow-hidden rounded-xl border border-[#1f2127] bg-[#0f1115]">
      <div className="flex items-center justify-between border-b border-[#1a1d24] px-5 py-4">
        <div>
          <h3 className="text-base font-semibold tracking-tight text-white">Recent Transactions</h3>
          <p className="mt-0.5 text-[11px] text-[#5f6572]">
            Linked activity since your tracking start · {transactions.length > 0 ? `${transactions.length} latest` : 'None yet'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {onQuickAdd && (
            <button
              type="button"
              onClick={onQuickAdd}
              className="rounded-lg border border-[#d39b69]/30 bg-[#d39b69]/8 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#d39b69] transition hover:border-[#d39b69]/50 hover:bg-[#d39b69]/15"
            >
              + Quick Add
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/transactions')}
            className="rounded-lg border border-[#2a2d33] bg-[#14181f] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#8b8f9b] transition hover:border-[#3a3d46] hover:text-[#d0d2d7]"
          >
            View All →
          </button>
        </div>
      </div>

      <div className="max-h-[min(28rem,55vh)] flex-1 divide-y divide-[#14171e] overflow-y-auto overscroll-y-contain">
        {transactions.length === 0 && (
          <div className="px-5 py-12 text-center">
            <p className="mb-3 text-2xl">📊</p>
            <p className="text-sm text-[#5a6070]">
              No linked transactions yet in your SpendFlow window — link Gmail charges to an account on the
              Transactions page, or add manual entries.
            </p>
          </div>
        )}

        {transactions.map((txn) => {
          const date = formatTxnDate(txn.date)
          const isIncome = txn.type === 'income'
          const displayName = txn.payee || txn.description || txn.category || '—'
          const categoryStyle = getCategoryStyle(txn.category)
          const typeLabel = (txn.type || 'expense').toString()
          const accountLine = txn.linked_account_name || null

          return (
            <article
              key={txn.id}
              className="flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-[#111419]"
            >
              <TxnTypeIcon isIncome={isIncome} />

              <div className="hidden w-10 shrink-0 flex-col items-center justify-center sm:flex">
                <span className="text-[9px] uppercase tracking-widest text-[#5f6572]">{date.month}</span>
                <span className="text-base font-semibold leading-tight text-[#c8ccd4]">{date.day}</span>
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#e8eaed]">{displayName}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span
                    className={`text-[9px] font-bold uppercase tracking-[0.15em] ${
                      isIncome ? 'text-emerald-500/90' : 'text-rose-400/85'
                    }`}
                  >
                    {typeLabel}
                  </span>
                  {txn.category ? (
                    <span
                      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] uppercase tracking-wider ${categoryStyle}`}
                    >
                      {txn.category}
                    </span>
                  ) : null}
                  <span className="text-[10px] text-[#4a4f5a] sm:hidden">
                    {date.month} {date.day}
                  </span>
                </div>
                {accountLine ? (
                  <p className="mt-1 truncate text-[11px] text-[#6b7080]">{accountLine}</p>
                ) : null}
              </div>

              <div className="shrink-0 text-right">
                <p
                  className={`text-sm font-semibold tabular-nums ${
                    isIncome ? 'text-emerald-400' : 'text-[#f4f5f7]'
                  }`}
                >
                  {isIncome ? '+' : '-'}
                  {formatCurrency(txn.amount)}
                </p>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default TransactionsPanel
