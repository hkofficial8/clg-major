import { useState } from 'react'
import { useTransactions } from '../../context/TransactionContext'

const GroupSelector = ({ currentGroupId, onSelect }) => {
  const { groups, addGroup } = useTransactions()
  const [newName, setNewName] = useState('')
  const [creating, setCreating] = useState(false)

  const handleCreate = async () => {
    const name = newName.trim()
    if (!name) return
    setCreating(true)
    try {
      const group = await addGroup(name)
      onSelect(group.id)
      setNewName('')
    } catch {
      /* handled upstream */
    } finally {
      setCreating(false)
    }
  }

  const pill = (active) =>
    `rounded-full border px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] transition duration-200 active:scale-[0.97] ${
      active
        ? 'border-[#d39b69]/50 bg-gradient-to-b from-[#d39b69]/20 to-[#d39b69]/10 text-[#f5cda8] shadow-[0_0_20px_-10px_rgba(211,155,105,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]'
        : 'border-white/[0.08] bg-white/[0.03] text-[#8b909d] hover:border-white/[0.14] hover:bg-white/[0.06] hover:text-[#d0d4de]'
    }`

  return (
    <div>
      <div className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-2xl border border-white/[0.06] bg-[#0a0c11]/80 p-1.5">
        <button type="button" onClick={() => onSelect(null)} className={pill(!currentGroupId)}>
          <span className="inline-flex items-center gap-2">
            {!currentGroupId ? (
              <span className="h-1.5 w-1.5 rounded-full bg-[#f5cda8] shadow-[0_0_8px_rgba(245,205,168,0.8)]" />
            ) : null}
            None
          </span>
        </button>
        {groups.map((g) => (
          <button key={g.id} type="button" onClick={() => onSelect(g.id)} className={pill(currentGroupId === g.id)}>
            <span className="inline-flex items-center gap-2">
              {currentGroupId === g.id ? (
                <span className="h-1.5 w-1.5 rounded-full bg-[#f5cda8] shadow-[0_0_8px_rgba(245,205,168,0.8)]" />
              ) : null}
              {g.name}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-4 flex gap-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
          placeholder="New group…"
          className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-[#0a0c11] px-3.5 py-2.5 text-sm text-[#e8eaed] placeholder:text-[#4a505c] outline-none transition focus:border-[#d39b69]/45 focus:ring-2 focus:ring-[#d39b69]/15"
        />
        <button
          type="button"
          onClick={handleCreate}
          disabled={creating}
          className="shrink-0 rounded-xl border border-[#d39b69]/40 bg-[#d39b69]/15 px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#f5cda8] shadow-[0_0_20px_-10px_rgba(211,155,105,0.35)] transition hover:border-[#d39b69]/55 hover:bg-[#d39b69]/25 disabled:opacity-50"
        >
          {creating ? '…' : 'Create'}
        </button>
      </div>
    </div>
  )
}

export default GroupSelector
