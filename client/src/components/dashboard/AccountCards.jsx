import { useState } from 'react'
import { formatCurrency } from '../../lib/finance'
import { deleteAccount } from '../../api/accountApi'
import AccountActionMenu from './AccountActionMenu'

const BANK_COLORS = {
  HDFC: '#004b87',
  SBI: '#22409a',
  ICICI: '#f58220',
  AXIS: '#800020',
  KOTAK: '#ed1c24',
  PNB: '#690234',
  BOB: '#f47920',
  CANARA: '#ffd700',
  YES: '#0072c6',
  IDFC: '#9c1c30',
  PAYTM: '#00baf2',
  PHONEPE: '#5f259f',
  GPAY: '#4285f4',
  DEFAULT: '#d39b69',
}

const getBankColor = (name) => {
  const upper = (name || '').toUpperCase()
  for (const [key, color] of Object.entries(BANK_COLORS)) {
    if (upper.includes(key)) return color
  }
  return BANK_COLORS.DEFAULT
}

const TYPE_LABELS = {
  savings: 'Savings',
  salary: 'Salary',
  current: 'Current',
  wallet: 'Wallet',
  credit_card: 'Credit Card',
  fd: 'Fixed Deposit',
  ppf: 'PPF',
  other: 'Other',
}

const AccountCards = ({ accounts = [], onAddAccount, onEditAccount, onAdjustBalance, onRefresh }) => {
  const [menuOpenId, setMenuOpenId] = useState(null)

  const handleDeleteAccount = async (accountId) => {
    if (
      !window.confirm(
        'Delete this account? It will be removed from your dashboard (deactivated). Linked transactions are kept; you can still see them under Transactions.'
      )
    ) {
      return
    }
    try {
      await deleteAccount(accountId)
      setMenuOpenId(null)
      onRefresh?.()
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Could not delete account.'
      window.alert(msg)
    }
  }

  return (
    <section className="flex flex-col rounded-xl border border-[#1f2127] bg-[#0f1115] overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#1a1d24]">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.3em] text-[#5f6572]">Bank Accounts</p>
            <p className="text-[11px] text-[#4a4f5a] mt-0.5">
              {accounts.length} active account{accounts.length !== 1 ? 's' : ''}
            </p>
          </div>
          {onAddAccount && (
            <button
              type="button"
              onClick={onAddAccount}
              className="rounded-lg border border-[#2a2d33] bg-[#14181f] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#38bd94] transition hover:border-[#38bd94]/40 hover:bg-[#38bd94]/5"
            >
              + Add
            </button>
          )}
        </div>

        {/* Total balance */}
        {accounts.length > 0 && (
          <p className="mt-3 text-3xl font-bold tabular-nums tracking-tight text-white">
            {formatCurrency(accounts.reduce((sum, a) => sum + (parseFloat(a.current_balance) || 0), 0))}
          </p>
        )}

        {/* Income / Expense sub-stats (optional — reserved for future) */}
      </div>

      {/* Account cards */}
      <div className="flex-1 p-4 space-y-3">
        {accounts.length === 0 && (
          <div className="rounded-lg border border-dashed border-[#24272d] bg-[#0c0e12] px-4 py-8 text-center">
            <p className="text-sm text-[#5a6070] mb-3">No bank accounts yet</p>
            {onAddAccount && (
              <button
                type="button"
                onClick={onAddAccount}
                className="rounded-lg border border-[#38bd94]/30 bg-[#38bd94]/8 px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#38bd94] transition hover:bg-[#38bd94]/15"
              >
                + Add Your First Account
              </button>
            )}
          </div>
        )}

        {accounts.map((account) => {
          const color = getBankColor(account.bank_name)
          const isMenuOpen = menuOpenId === account.id

          return (
            <article
              key={account.id}
              className="relative rounded-xl border border-[#252932] bg-gradient-to-br from-[#141821] to-[#101318] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] transition hover:border-[#33384a]"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className="h-7 w-7 rounded-lg flex items-center justify-center text-[11px] font-bold text-white"
                    style={{ background: `${color}cc` }}
                  >
                    {(account.bank_name || '?')[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#d7d9df]">
                      {account.nickname || account.bank_name}
                    </p>
                    <p className="text-[10px] text-[#555b68]">
                      {TYPE_LABELS[account.account_type] || account.account_type}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {account.last_four && (
                    <span className="text-[10px] font-mono uppercase tracking-widest text-[#4a505a] bg-[#14171e] rounded px-1.5 py-0.5">
                      •••• {account.last_four}
                    </span>
                  )}

                  {/* 3-dot menu */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setMenuOpenId(isMenuOpen ? null : account.id)}
                      className="grid h-7 w-7 place-items-center rounded-lg text-[#6b7080] transition hover:bg-[#1a1c22] hover:text-[#d0d2d7]"
                    >
                      ⋮
                    </button>
                    {isMenuOpen && (
                      <AccountActionMenu
                        onEdit={() => onEditAccount?.(account)}
                        onAdjustBalance={() => onAdjustBalance?.(account)}
                        onArchive={() => handleDeleteAccount(account.id)}
                        onClose={() => setMenuOpenId(null)}
                      />
                    )}
                  </div>
                </div>
              </div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#5a6070]">Balance</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#f0f1f3]">
                {formatCurrency(account.current_balance)}
              </p>
            </article>
          )
        })}
      </div>

      {/* Footer */}
      {accounts.length > 0 && (
        <div className="border-t border-[#14171e] px-5 py-3">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#3d4048]">
            {accounts.length} of 8 accounts used
          </p>
        </div>
      )}
    </section>
  )
}

export default AccountCards
