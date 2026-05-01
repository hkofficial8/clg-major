import { useEffect, useState } from 'react'
import { formatCurrency, formatTxnDate } from '../../lib/finance'
import TransactionIcon from './TransactionIcon'
import { linkTransaction } from '../../api/transactionApi'

const compactTxnRef = (id) => {
  if (!id) return '0000'
  return id.replace(/-/g, '').slice(-6).toUpperCase()
}

const BankGlyph = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-[#8b8f9b]">
    <path d="M3 10h18M5 10v10M9 10v10M15 10v10M19 10v10" strokeLinecap="round" />
    <path d="M2 22h20M12 2L3 7h18L12 2z" strokeLinejoin="round" />
  </svg>
)

const LinkTransactionDrawer = ({
  transaction,
  accounts = [],
  onClose,
  onLinked,
  onRequestAddAccount,
}) => {
  const [selectedAccount, setSelectedAccount] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setSelectedAccount('')
    setError('')
  }, [transaction?.id])

  if (!transaction) return null

  const displayName = transaction.payee || transaction.description || transaction.category || '—'
  const category = transaction.category || '—'
  const refCode = compactTxnRef(transaction.id)
  const date = formatTxnDate(transaction.date)
  const postingLabel = `${date.month} ${date.day}, ${new Date(transaction.date).getFullYear()}`
  const methodLabel = transaction.is_manual ? 'Manual' : 'Gmail'
  const isIncome = transaction.type === 'income'
  const baseAmount = Number(transaction.amount) || 0
  const taxAmount = 0
  const totalAmount = baseAmount + taxAmount

  const handleShare = () => {
    const text = `${displayName} · ${isIncome ? '+' : '-'}${formatCurrency(baseAmount)} · REF #TXN-${refCode}`
    if (navigator.share) {
      navigator.share({ title: 'SpendFlow — Transaction', text }).catch(() => {})
    } else if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {})
    }
  }

  const handleLink = async () => {
    if (!selectedAccount) {
      setError('Select an account to continue')
      return
    }

    setSaving(true)
    setError('')
    try {
      await linkTransaction(transaction.id, selectedAccount)
      const acct = accounts.find((a) => a.id === selectedAccount)
      onLinked?.(transaction.id, acct)
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to link transaction')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-[#0c0e12]">
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain">
        <header className="sticky top-0 z-20 flex items-start gap-3 border-b border-[#1a1c22] bg-[#0c0e12]/95 px-4 py-4 backdrop-blur-md supports-[backdrop-filter]:bg-[#0c0e12]/80">
          <button
            type="button"
            onClick={onClose}
            className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[#2a2d33] bg-[#12151b] text-[#8b8f9b] transition hover:border-[#3a3d46] hover:text-[#d0d2d7]"
            aria-label="Back"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-semibold tracking-tight text-[#f5cda8]">Transaction Detail</h1>
            <p className="mt-0.5 font-mono text-[11px] text-[#6b7080]">REF: #TXN-{refCode}</p>
          </div>
          <div className="flex shrink-0 gap-1.5">
            <button
              type="button"
              onClick={handleShare}
              className="grid h-9 w-9 place-items-center rounded-lg border border-[#2a2d33] bg-[#12151b] text-[#8b8f9b] transition hover:border-[#3a3d46] hover:text-[#d0d2d7]"
              title="Share"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="18" cy="5" r="3" />
                <circle cx="6" cy="12" r="3" />
                <circle cx="18" cy="19" r="3" />
                <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="grid h-9 w-9 place-items-center rounded-lg border border-[#2a2d33] bg-[#12151b] text-[#8b8f9b] transition hover:border-[#3a3d46] hover:text-[#d0d2d7]"
              title="Print"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 6 2 18 2 18 9" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect x="6" y="14" width="12" height="8" />
              </svg>
            </button>
          </div>
        </header>

        <div className="space-y-5 px-4 pb-5 pt-5">
          <div className="rounded-xl border border-[#1f2127] bg-[#111419] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.02)]">
            <div className="flex gap-3">
              <TransactionIcon
                category={transaction.category}
                payee={transaction.payee}
                className="h-14 w-14 shrink-0 text-2xl"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#6b7080]">Merchant</p>
                <p className="mt-1 text-[15px] font-semibold leading-snug text-[#f0f1f3]">{displayName}</p>
                <p className="mt-1 truncate text-[11px] text-[#7b818c]">
                  {category} | #{refCode}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 border-t border-[#1a1c22] pt-4">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-[#9aa0ae]">Base amount</span>
                <span className="tabular-nums font-medium text-[#e8eaed]">{formatCurrency(baseAmount)}</span>
              </div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-[#9aa0ae]">Tax / service</span>
                <span className="tabular-nums font-medium text-[#e8eaed]">{formatCurrency(taxAmount)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-[#1f2127] pt-3">
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#f5cda8]">
                  {isIncome ? 'Total credit' : 'Total debit'}
                </span>
                <span className="text-lg font-bold tabular-nums text-[#f5cda8]">
                  {isIncome ? '+' : ''}
                  {formatCurrency(totalAmount)}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-[#1e2028] bg-[#0d0f13] px-3 py-2.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#5f6572]">Posting date</p>
              <p className="mt-1 text-xs font-semibold text-[#d0d2d7]">{postingLabel}</p>
            </div>
            <div className="rounded-lg border border-[#1e2028] bg-[#0d0f13] px-3 py-2.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#5f6572]">Method</p>
              <p className="mt-1 text-xs font-semibold text-[#d0d2d7]">{methodLabel}</p>
            </div>
          </div>

          <section>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d0d2d7]">Account reconciliation</h2>
              <span className="shrink-0 rounded-md border border-red-500/35 bg-red-500/10 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-red-300">
                Action required
              </span>
            </div>

            <div className="space-y-2">
              {accounts.map((acct) => {
              const selected = selectedAccount === acct.id
              const title = acct.nickname || acct.bank_name || 'Account'
              const sub = [acct.bank_name, acct.last_four ? `•••• ${acct.last_four}` : null].filter(Boolean).join(' ')
                return (
                  <button
                    key={acct.id}
                    type="button"
                    onClick={() => {
                      setSelectedAccount(acct.id)
                      if (error) setError('')
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-3.5 text-left transition ${
                      selected
                        ? 'border-[#d39b69]/70 bg-[#1a1510] shadow-[0_0_0_1px_rgba(211,155,105,0.15)]'
                        : 'border-[#1f2127] bg-[#111419] hover:border-[#2a2d34]'
                    }`}
                  >
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#2a2d33] bg-[#0d0f13]">
                      <BankGlyph />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-[#f0f1f3]">{title}</p>
                      <p className="truncate text-[11px] text-[#6b7080]">{sub || '—'}</p>
                    </div>
                    {selected && (
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#d39b69] text-black">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            {onRequestAddAccount && (
              <button
                type="button"
                onClick={onRequestAddAccount}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#3a3d46] bg-transparent py-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[#9aa0ae] transition hover:border-[#d39b69]/50 hover:text-[#d39b69]"
              >
                <span className="text-lg leading-none">+</span>
                Connect new account
              </button>
            )}
          </section>

          {error && (
            <p className="rounded-lg border border-red-400/20 bg-red-400/5 px-3 py-2.5 text-xs text-red-400">{error}</p>
          )}

          <div className="sticky bottom-0 z-10 -mx-4 mt-2 border-t border-[#1a1c22] bg-[#0c0e12]/95 px-4 py-3 shadow-[0_-12px_32px_rgba(0,0,0,0.55)] backdrop-blur-md supports-[backdrop-filter]:bg-[#0c0e12]/85">
            <button
              type="button"
              onClick={handleLink}
              disabled={saving || !selectedAccount}
              className="w-full rounded-xl bg-gradient-to-r from-[#d39b69] to-[#e0ac7d] py-3.5 text-[12px] font-bold uppercase tracking-[0.15em] text-black transition hover:shadow-[0_0_20px_rgba(211,155,105,0.25)] disabled:opacity-40"
            >
              {saving ? 'Confirming…' : 'Confirm linkage'}
            </button>
          </div>

          <div aria-hidden className="h-2 shrink-0" />
        </div>
      </div>
    </div>
  )
}

export default LinkTransactionDrawer
