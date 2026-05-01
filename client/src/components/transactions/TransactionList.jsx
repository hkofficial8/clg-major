import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTransactions } from '../../context/TransactionContext'
import TransactionItem from './TransactionItem'
import FilterPanel from './FilterPanel'

const TABS = [
  { key: 'all', label: 'All Transactions' },
  { key: 'grouped', label: 'Grouped' },
]

const DEBOUNCE_MS = 300

const TransactionList = ({ onAdd, onSelect }) => {
  const {
    transactions,
    pagination,
    filters,
    selectedTxnId,
    loading,
    groups,
    selectTransaction,
    applyFilters,
    loadTransactions,
  } = useTransactions()

  const handleSelect = onSelect || selectTransaction

  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const debounceRef = useRef(null)

  useEffect(() => {
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => setDebouncedSearch(search), DEBOUNCE_MS)
    return () => clearTimeout(debounceRef.current)
  }, [search])

  const filteredList = useMemo(() => {
    let list = transactions

    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase()
      list = list.filter(
        (t) =>
          (t.payee || '').toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q) ||
          (t.category || '').toLowerCase().includes(q) ||
          (Array.isArray(t.tags) && t.tags.some((tag) => tag.toLowerCase().includes(q))),
      )
    }

    if (tab === 'grouped') {
      list = list.filter((t) => t.group_id)
    }

    return list
  }, [transactions, debouncedSearch, tab])

  const groupedByName = useMemo(() => {
    if (tab !== 'grouped') return null
    const map = {}
    for (const txn of filteredList) {
      const group = groups.find((g) => g.id === txn.group_id)
      const name = group?.name || 'Unknown Group'
      if (!map[name]) map[name] = []
      map[name].push(txn)
    }
    return map
  }, [tab, filteredList, groups])

  const handleFilterApply = useCallback((f) => {
    applyFilters(f)
    loadTransactions({ ...f, limit: 50, page: 1 })
  }, [applyFilters, loadTransactions])

  const handleFilterReset = useCallback(() => {
    applyFilters({})
    loadTransactions({ limit: 50, page: 1 })
  }, [applyFilters, loadTransactions])

  const handleLoadMore = useCallback(() => {
    const nextPage = pagination.page + 1
    loadTransactions({ ...filters, limit: 50, page: nextPage })
  }, [pagination.page, filters, loadTransactions])

  const hasMore = pagination.total != null && transactions.length < pagination.total

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="border-b border-[#1a1c22] px-4 py-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#f5cda8]">
            Transactions
          </h2>
          <button
            type="button"
            onClick={onAdd}
            className="rounded-md border border-[#d39b69] bg-[#d39b69] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-black transition hover:bg-[#e0ac7d]"
          >
            + Add
          </button>
        </div>

        {/* Search */}
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search transactions..."
          className="mb-3 w-full rounded-md border border-[#23262d] bg-[#0d0f13] px-3 py-2 text-xs text-[#d0d2d7] placeholder-[#4a4d56] outline-none focus:border-[#d39b69]/40"
        />

        {/* Tabs */}
        <div className="mb-3 flex gap-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`rounded-md px-3 py-1.5 text-[11px] uppercase tracking-wider transition ${
                tab === t.key
                  ? 'border border-[#d39b69]/30 bg-[#d39b69]/10 text-[#d39b69]'
                  : 'text-[#7b818c] hover:text-[#b0b3bc]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <FilterPanel
          filters={filters}
          onApply={handleFilterApply}
          onReset={handleFilterReset}
        />
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto px-3 py-3">
        {loading && transactions.length === 0 ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-16 animate-pulse rounded-lg border border-[#1e2028] bg-[#12151b]"
              />
            ))}
          </div>
        ) : filteredList.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-2xl">📭</p>
            <p className="mt-2 text-sm text-[#6b7080]">
              {search ? 'No transactions match your search' : 'No transactions found'}
            </p>
          </div>
        ) : tab === 'grouped' && groupedByName ? (
          <div className="space-y-4">
            {Object.entries(groupedByName).map(([name, txns]) => (
              <div key={name}>
                <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-wider text-[#6b7080]">
                  {name} ({txns.length})
                </p>
                <div className="space-y-1.5">
                  {txns.map((txn) => (
                    <TransactionItem
                      key={txn.id}
                      txn={txn}
                      isActive={selectedTxnId === txn.id}
                      onClick={handleSelect}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-1.5">
            {filteredList.map((txn) => (
              <TransactionItem
                key={txn.id}
                txn={txn}
                isActive={selectedTxnId === txn.id}
                onClick={handleSelect}
              />
            ))}
          </div>
        )}

        {hasMore && (
          <button
            type="button"
            onClick={handleLoadMore}
            className="mt-3 w-full rounded-md border border-[#23262d] bg-[#12151b] py-2 text-[11px] font-medium uppercase tracking-wider text-[#8b8f9b] transition hover:border-[#3a3d46]"
          >
            Load More
          </button>
        )}
      </div>
    </div>
  )
}

export default TransactionList
