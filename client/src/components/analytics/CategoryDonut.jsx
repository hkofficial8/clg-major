import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { formatInr } from '../../lib/formatInr'

/** Distinct slice colors (Recharts Cell) — not monochromatic */
const TAG_SLICE_COLORS = [
  '#8884d8',
  '#82ca9d',
  '#ffc658',
  '#ff8042',
  '#a4de6c',
  '#8dd1e1',
  '#d0ed57',
  '#ff7c7c',
  '#83a6ee',
  '#8e44ad',
  '#2ecc71',
  '#e67e22',
  '#3498db',
  '#1abc9c',
  '#e74c3c',
]

const tooltipStyle = {
  backgroundColor: '#12151c',
  border: '1px solid #2a2f38',
  borderRadius: 8,
  fontSize: 12,
  color: '#e8e9ec',
}

export default function CategoryDonut({ breakdown, totalSpent, loading }) {
  if (loading) {
    return (
      <div className="flex h-[320px] items-center justify-center rounded-lg border border-[#1e2229] bg-[#0c0e12]">
        <p className="text-sm text-[#6b7080]">Loading chart…</p>
      </div>
    )
  }

  const data = (breakdown || []).filter((d) => d.value > 0)
  if (!data.length) {
    return (
      <div className="flex h-[320px] flex-col items-center justify-center rounded-lg border border-[#1e2229] bg-[#0c0e12] px-6 text-center">
        <p className="text-sm font-medium text-[#9aa0ab]">No tag-based spend this month</p>
        <p className="mt-2 max-w-xs text-xs text-[#6b7080]">
          Add tags to linked expenses (or they will appear as Uncategorized).
        </p>
      </div>
    )
  }

  const total = typeof totalSpent === 'number' ? totalSpent : data.reduce((s, d) => s + d.value, 0)

  return (
    <div className="rounded-lg border border-[#1e2229] bg-gradient-to-b from-[#101218] to-[#0a0c0f] p-4 sm:p-6">
      <div className="mb-2 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7a7f8a]">
            Spending by tag
          </h2>
          <p className="mt-1 font-mono text-lg text-[#f5cda8]">{formatInr(total)}</p>
          <p className="text-[11px] text-[#5c6370]">Expense rows · grouped by tags</p>
        </div>
      </div>
      <div className="h-[280px] w-full min-h-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="58%"
              outerRadius="82%"
              paddingAngle={2}
              stroke="#0a0b0d"
              strokeWidth={2}
            >
              {data.map((_, i) => (
                <Cell key={`cell-${i}`} fill={TAG_SLICE_COLORS[i % TAG_SLICE_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value, _name, props) => [
                `${formatInr(value)} (${props.payload.percentage}%)`,
                props.payload.name,
              ]}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
