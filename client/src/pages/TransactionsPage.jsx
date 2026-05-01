import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { TransactionProvider, useTransactions } from '../context/TransactionContext'
import { fetchAccounts } from '../api/dashboardApi'
import Sidebar from '../components/dashboard/Sidebar'
import LedgerHeader from '../components/transactions/LedgerHeader'
import LedgerSummary from '../components/transactions/LedgerSummary'
import LedgerTable from '../components/transactions/LedgerTable'
import LedgerSidebar from '../components/transactions/LedgerSidebar'
import LinkTransactionDrawer from '../components/transactions/LinkTransactionDrawer'
import TransactionDetail from '../components/transactions/TransactionDetail'
import AddTransactionModal from '../components/transactions/AddTransactionModal'
import AddAccountModal from '../components/dashboard/AddAccountModal'
import { clearSession } from '../lib/tokenStorage'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { isLinkedUncategorized } from '../lib/categoryCanonical'
import { accountsExcludingDemo } from '../lib/accountsExcludingDemo'

const ITEMS_PER_PAGE = 15

function LedgerContent() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const uncategorizedOnly = searchParams.get('needsCategory') === '1'
  const txnFromUrl = searchParams.get('txn')

  const {
    transactions,
    pagination,
    loading,
    loadTransactions,
    loadGroups,
    selectedTxn,
    selectTransaction,
    showTransactionById,
    addTxn,
  } = useTransactions()

  const initialised = useRef(false)
  const [accounts, setAccounts] = useState([])
  const [filter, setFilter] = useState('all') // all | linked | unlinked
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const debounceRef = useRef(null)
  const [showAdd, setShowAdd] = useState(false)
  const [showAddAccount, setShowAddAccount] = useState(false)
  const [showLinkDrawer, setShowLinkDrawer] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [linkToast, setLinkToast] = useState(null)

  // Debounce search
  useEffect(() => {
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(debounceRef.current)
  }, [search])

  const refreshAccounts = useCallback(() => {
    fetchAccounts()
      .then((res) => setAccounts(res?.data?.accounts || []))
      .catch(() => {})
  }, [])

  // Initial load
  useEffect(() => {
    if (initialised.current) return
    initialised.current = true
    loadTransactions({ limit: 100, page: 1 })
    loadGroups()
    refreshAccounts()
  }, [loadTransactions, loadGroups, refreshAccounts])

  // Re-fetch on page change
  useEffect(() => {
    if (!initialised.current) return
    loadTransactions({ limit: 100, page: 1 })
  }, [currentPage, loadTransactions])

  useEffect(() => {
    if (!txnFromUrl) return
    let cancelled = false
    ;(async () => {
      const t = await showTransactionById(txnFromUrl)
      if (cancelled) return
      setSearchParams(
        (prev) => {
          const p = new URLSearchParams(prev)
          p.delete('txn')
          return p
        },
        { replace: true },
      )
      if (t && !t.account_id) setShowLinkDrawer(true)
      else setShowLinkDrawer(false)
    })()
    return () => {
      cancelled = true
    }
  }, [txnFromUrl, showTransactionById, setSearchParams])

  const handleLogout = useCallback(() => {
    clearSession()
    navigate('/login', { replace: true })
  }, [navigate])

  // Filter & search the transactions
  const filteredTransactions = useMemo(() => {
    let list = transactions

    // Filter by link status
    if (filter === 'linked') {
      list = list.filter((t) => t.account_id)
    } else if (filter === 'unlinked') {
      list = list.filter((t) => !t.account_id)
    }

    // Search
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase()
      list = list.filter(
        (t) =>
          (t.payee || '').toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q) ||
          (t.category || '').toLowerCase().includes(q)
      )
    }

    if (uncategorizedOnly) {
      list = list.filter((t) => isLinkedUncategorized(t))
    }

    return list
  }, [transactions, filter, debouncedSearch, uncategorizedOnly])

  // Stats
  const linkedCount = useMemo(() => transactions.filter((t) => t.account_id).length, [transactions])
  const unlinkedCount = useMemo(() => transactions.filter((t) => !t.account_id).length, [transactions])

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / ITEMS_PER_PAGE))
  const paginatedTransactions = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return filteredTransactions.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredTransactions, currentPage])

  // Reset page when filter changes
  useEffect(() => {
    setCurrentPage(1)
  }, [filter, debouncedSearch, uncategorizedOnly])

  // Handle transaction selection
  const handleSelectTxn = useCallback(
    (id) => {
      selectTransaction(id)
      const txn = transactions.find((t) => t.id === id)
      if (txn && !txn.account_id) {
        setShowLinkDrawer(true)
      } else {
        setShowLinkDrawer(false)
      }
    },
    [selectTransaction, transactions]
  )

  const handleCloseDrawer = useCallback(() => {
    selectTransaction(null)
    setShowLinkDrawer(false)
  }, [selectTransaction])

  const handleLinked = useCallback(
    async (txnId, account) => {
      const label = account?.nickname || account?.bank_name || 'Account'
      setShowLinkDrawer(false)
      try {
        await loadTransactions({ limit: 100, page: 1 })
      } finally {
        selectTransaction(txnId)
        setLinkToast(`Linked to ${label} — balance updated`)
        window.setTimeout(() => setLinkToast(null), 6000)
      }
    },
    [loadTransactions, selectTransaction]
  )

  const handleFilterChange = useCallback((f) => {
    setFilter(f)
  }, [])

  const filterChips =
    filter === 'unlinked' ? (
      <span className="status-badge status-badge--unlinked text-[10px]">⚠ Requires Linking</span>
    ) : null

  const accountsForLedger = accountsExcludingDemo(accounts)

  return (
    <div className="flex h-[100dvh] max-h-[100dvh] w-full overflow-hidden bg-[#090a0c]">
      <Sidebar onLogout={handleLogout} />

      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {linkToast && (
          <div className="pointer-events-none absolute left-1/2 top-3 z-30 flex w-[min(100%,28rem)] -translate-x-1/2 px-4">
            <div className="pointer-events-auto flex w-full items-center gap-3 rounded-lg border border-emerald-500/25 bg-[#0f1612] px-4 py-3 shadow-lg shadow-black/40">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                ✓
              </span>
              <p className="min-w-0 flex-1 text-xs leading-snug text-[#e8eaed]">{linkToast}</p>
              <button
                type="button"
                onClick={() => setLinkToast(null)}
                className="shrink-0 rounded px-2 py-1 text-[11px] font-medium uppercase tracking-wider text-[#8b8f9b] transition hover:text-[#d0d2d7]"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
        <div className="shrink-0">
          {uncategorizedOnly && (
            <div className="border-b border-amber-500/25 bg-amber-500/[0.06] px-5 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-amber-100/90">
                  Showing <span className="font-semibold">linked</span> rows that still need a{' '}
                  <span className="font-semibold">broad category</span> (empty, unknown label, or legacy Expense/Income).
                </p>
                <button
                  type="button"
                  onClick={() => setSearchParams({}, { replace: true })}
                  className="shrink-0 rounded-md border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-100 transition hover:bg-amber-500/20"
                >
                  Show all
                </button>
              </div>
            </div>
          )}
          <LedgerHeader
            activeFilter={filter}
            onFilterChange={handleFilterChange}
            searchValue={search}
            onSearchChange={setSearch}
            gmailActive={true}
            onQuickAdd={() => setShowAdd(true)}
          />
        </div>

        {/* Main Content — Two Column (each column scrolls independently) */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Left — summary fixed, table body scrolls inside LedgerTable */}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-hidden p-5">
            <div className="shrink-0">
              <LedgerSummary
                linkedCount={linkedCount}
                unlinkedCount={unlinkedCount}
                onFilterLinked={() => handleFilterChange('linked')}
                onFilterUnlinked={() => handleFilterChange('unlinked')}
              />
            </div>

            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              <LedgerTable
                transactions={paginatedTransactions}
                selectedId={selectedTxn?.id}
                onSelect={handleSelectTxn}
                page={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                loading={loading}
                filterChips={filterChips}
              />
            </div>
          </div>

          {/* Right — Sidebar / Drawer */}
          <div className="hidden h-full min-h-0 w-[420px] shrink-0 border-l border-[#1a1c22] lg:flex lg:flex-col">
            {selectedTxn && showLinkDrawer ? (
              <div className="flex h-full min-h-0 w-full flex-1 flex-col animate-slide-right">
                <LinkTransactionDrawer
                  transaction={selectedTxn}
                  accounts={accountsForLedger}
                  onClose={handleCloseDrawer}
                  onLinked={handleLinked}
                  onRequestAddAccount={() => setShowAddAccount(true)}
                />
              </div>
            ) : selectedTxn && !showLinkDrawer ? (
              <div className="flex h-full min-h-0 w-full flex-1 flex-col animate-slide-right">
                <TransactionDetail onClose={handleCloseDrawer} accounts={accountsForLedger} />
              </div>
            ) : (
              <div className="min-h-0 flex-1 overflow-hidden">
                <LedgerSidebar linkedCount={linkedCount} unlinkedCount={unlinkedCount} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile: Slide-over drawer for detail/link */}
      {selectedTxn && (
        <div className="fixed inset-0 z-40 flex justify-end lg:hidden animate-fade-in">
          <div
            className="absolute inset-0 drawer-overlay"
            onClick={handleCloseDrawer}
            role="button"
            tabIndex={-1}
            aria-label="Close drawer"
          />
          <div className="relative flex h-full min-h-0 w-full max-w-sm flex-col border-l border-[#1a1c22] bg-[#0c0e12] shadow-2xl animate-slide-right">
            {showLinkDrawer ? (
              <div className="flex h-full min-h-0 w-full flex-1 flex-col">
                <LinkTransactionDrawer
                  transaction={selectedTxn}
                  accounts={accountsForLedger}
                  onClose={handleCloseDrawer}
                  onLinked={handleLinked}
                  onRequestAddAccount={() => setShowAddAccount(true)}
                />
              </div>
            ) : (
              <div className="flex h-full min-h-0 w-full flex-1 flex-col">
                <TransactionDetail onClose={handleCloseDrawer} accounts={accountsForLedger} />
              </div>
            )}
          </div>
        </div>
      )}

      <AddTransactionModal
        open={showAdd}
        onClose={() => setShowAdd(false)}
        accounts={accountsForLedger}
        contextAddTxn={addTxn}
        onRequestAddAccount={() => {
          setShowAdd(false)
          setShowAddAccount(true)
        }}
      />

      <AddAccountModal
        isOpen={showAddAccount}
        onClose={() => setShowAddAccount(false)}
        onSuccess={refreshAccounts}
      />
    </div>
  )
}

const TransactionsPage = () => (
  <TransactionProvider>
    <LedgerContent />
  </TransactionProvider>
)

export default TransactionsPage
