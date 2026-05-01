import { useCallback, useMemo, useState } from 'react'

const PRESET_TAGS = [
  'food & drinks',
  'transport',
  'shopping',
  'bills',
  'investment',
  'salary',
  'cashback',
  'refund',
  'entertainment',
  'health',
  'rent',
  'education',
  'groceries',
  'subscription',
  'gift',
  'travel',
  'misc',
]

const TagSelector = ({ selected = [], onChange }) => {
  const [customInput, setCustomInput] = useState('')

  const toggle = useCallback(
    (tag) => {
      const next = selected.includes(tag) ? selected.filter((t) => t !== tag) : [...selected, tag]
      onChange(next)
    },
    [selected, onChange]
  )

  const addCustom = useCallback(() => {
    const tag = customInput.trim().toLowerCase()
    if (tag && !selected.includes(tag)) {
      onChange([...selected, tag])
    }
    setCustomInput('')
  }, [customInput, selected, onChange])

  const allTags = useMemo(() => [...new Set([...PRESET_TAGS, ...selected])], [selected])

  const pillBase =
    'rounded-full border px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] transition duration-200 active:scale-[0.97]'

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {allTags.map((tag) => {
          const on = selected.includes(tag)
          return (
            <button
              key={tag}
              type="button"
              onClick={() => toggle(tag)}
              className={`${pillBase} ${
                on
                  ? 'border-[#d39b69]/50 bg-gradient-to-b from-[#d39b69]/20 to-[#d39b69]/10 text-[#f5cda8] shadow-[0_0_20px_-10px_rgba(211,155,105,0.55),inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'border-white/[0.08] bg-white/[0.03] text-[#8b909d] hover:border-white/[0.14] hover:bg-white/[0.06] hover:text-[#d0d4de]'
              }`}
            >
              {tag}
            </button>
          )
        })}
      </div>

      <div className="mt-4 flex gap-2">
        <input
          type="text"
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addCustom()}
          placeholder="Custom tag…"
          className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-[#0a0c11] px-3.5 py-2.5 text-sm text-[#e8eaed] placeholder:text-[#4a505c] outline-none transition focus:border-[#d39b69]/45 focus:ring-2 focus:ring-[#d39b69]/15"
        />
        <button
          type="button"
          onClick={addCustom}
          className="shrink-0 rounded-xl border border-[#d39b69]/40 bg-[#d39b69]/15 px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#f5cda8] shadow-[0_0_20px_-10px_rgba(211,155,105,0.35)] transition hover:border-[#d39b69]/55 hover:bg-[#d39b69]/25"
        >
          Add
        </button>
      </div>
    </div>
  )
}

export default TagSelector
