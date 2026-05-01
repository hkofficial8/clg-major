import { useCallback, useState } from 'react'

/**
 * Free-form custom tags only (no preset chips). Values are trimmed strings; persisted as string[].
 */
const CustomTagsEditor = ({ selected = [], onChange, disabled = false }) => {
  const [input, setInput] = useState('')

  const tags = Array.isArray(selected) ? selected.map((t) => String(t).trim()).filter(Boolean) : []

  const add = useCallback(() => {
    const t = input.trim()
    if (!t || tags.includes(t)) {
      setInput('')
      return
    }
    if (tags.length >= 20) return
    onChange([...tags, t])
    setInput('')
  }, [input, tags, onChange])

  const remove = useCallback(
    (tag) => {
      onChange(tags.filter((x) => x !== tag))
    },
    [tags, onChange]
  )

  const pill =
    'inline-flex items-center gap-1.5 rounded-full border border-[#d39b69]/35 bg-[#d39b69]/12 px-3 py-1.5 text-[11px] font-semibold text-[#f5cda8]'

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {tags.length === 0 ? (
          <p className="text-xs text-[#6e7380]">No custom tags yet.</p>
        ) : (
          tags.map((tag) => (
            <span key={tag} className={pill}>
              <span className="max-w-[200px] truncate">{tag}</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => remove(tag)}
                className="rounded-full p-0.5 text-[#d0d4de] transition hover:bg-white/10 hover:text-white disabled:opacity-40"
                aria-label={`Remove ${tag}`}
              >
                ×
              </button>
            </span>
          ))
        )}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          disabled={disabled}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), add())}
          placeholder="e.g. Amazon, game purchase…"
          className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-[#0a0c11] px-3.5 py-2.5 text-sm text-[#e8eaed] placeholder:text-[#4a505c] outline-none transition focus:border-[#d39b69]/45 focus:ring-2 focus:ring-[#d39b69]/15 disabled:opacity-40"
        />
        <button
          type="button"
          disabled={disabled}
          onClick={add}
          className="shrink-0 rounded-xl border border-[#d39b69]/40 bg-[#d39b69]/15 px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#f5cda8] transition hover:border-[#d39b69]/55 hover:bg-[#d39b69]/25 disabled:opacity-40"
        >
          Add tag
        </button>
      </div>
    </div>
  )
}

export default CustomTagsEditor
