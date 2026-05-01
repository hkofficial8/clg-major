import { useState } from 'react'

const FilterPanel = ({ filters, onApply, onReset }) => {
  const [open, setOpen] = useState(false)
  const [local, setLocal] = useState(filters || {})

  const set = (key, value) => setLocal((prev) => ({ ...prev, [key]: value }))

  const handleApply = () => {
    const cleaned = {}
    for (const [k, v] of Object.entries(local)) {
      if (v !== '' && v !== false && v !== undefined) cleaned[k] = v
    }
    onApply(cleaned)
  }

  const handleReset = () => {
    setLocal({})
    onReset()
  }

  const activeCount = Object.values(filters || {}).filter(
    (v) => v !== '' && v !== false && v !== undefined,
  ).length

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-md border border-[#23262d] bg-[#12151b] px-3 py-2 text-[11px] font-medium uppercase tracking-wider text-[#8b8f9b] transition hover:border-[#3a3d46]"
      >
        <span>⚙</span>
        <span>Filters</span>
        {activeCount > 0 && (
          <span className="rounded bg-[#d39b69]/20 px-1.5 py-0.5 text-[10px] text-[#d39b69]">
            {activeCount}
          </span>
        )}
      </button>

      {open && (
        <div className="mt-2 space-y-3 rounded-lg border border-[#1e2028] bg-[#0d0f13] p-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[10px] uppercase tracking-wider text-[#6b7080]">
                Type
              </label>
              <select
                value={local.type || ''}
                onChange={(e) => set('type', e.target.value)}
                className="w-full rounded-md border border-[#23262d] bg-[#12151b] px-2 py-1.5 text-xs text-[#d0d2d7] outline-none focus:border-[#d39b69]/40"
              >
                <option value="">All</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10px] uppercase tracking-wider text-[#6b7080]">
                Search
              </label>
              <input
                type="text"
                value={local.search || ''}
                onChange={(e) => set('search', e.target.value)}
                placeholder="Category, payee..."
                className="w-full rounded-md border border-[#23262d] bg-[#12151b] px-2 py-1.5 text-xs text-[#d0d2d7] placeholder-[#4a4d56] outline-none focus:border-[#d39b69]/40"
              />
            </div>

            <div>
              <label className="mb-1 block text-[10px] uppercase tracking-wider text-[#6b7080]">
                From
              </label>
              <input
                type="date"
                value={local.from || ''}
                onChange={(e) => set('from', e.target.value)}
                className="w-full rounded-md border border-[#23262d] bg-[#12151b] px-2 py-1.5 text-xs text-[#d0d2d7] outline-none focus:border-[#d39b69]/40"
              />
            </div>

            <div>
              <label className="mb-1 block text-[10px] uppercase tracking-wider text-[#6b7080]">
                To
              </label>
              <input
                type="date"
                value={local.to || ''}
                onChange={(e) => set('to', e.target.value)}
                className="w-full rounded-md border border-[#23262d] bg-[#12151b] px-2 py-1.5 text-xs text-[#d0d2d7] outline-none focus:border-[#d39b69]/40"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { key: 'is_bookmarked', label: 'Bookmarked' },
              { key: 'has_notes', label: 'Has Notes' },
              { key: 'has_receipt', label: 'Has Receipt' },
              { key: 'is_hidden', label: 'Excluded' },
              { key: 'untagged', label: 'Untagged' },
              { key: 'no_payee', label: 'No Payee' },
            ].map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => set(key, local[key] === 'true' ? '' : 'true')}
                className={`rounded-md px-2.5 py-1 text-[11px] uppercase tracking-wider transition ${
                  local[key] === 'true'
                    ? 'border border-[#d39b69]/40 bg-[#d39b69]/10 text-[#d39b69]'
                    : 'border border-[#23262d] bg-[#12151b] text-[#7b818c] hover:border-[#3a3d46]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={handleApply}
              className="flex-1 rounded-md border border-[#d39b69] bg-[#d39b69] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-black transition hover:bg-[#e0ac7d]"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-md border border-[#23262d] bg-[#12151b] px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider text-[#8b8f9b] transition hover:border-[#3a3d46]"
            >
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default FilterPanel
