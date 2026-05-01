import { useMemo } from 'react'
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCompactCurrency, formatCurrency } from '../../lib/finance'

const periods = ['1M', '3M', '1Y']

const periodDescriptions = {
  '1M': 'Last 1 month',
  '3M': 'Last 3 months',
  '1Y': 'Last 12 months',
}

const CashflowPanel = ({ period, onPeriodChange, summary, chartData = [] }) => {
  const income = Number(summary?.total_income || 0)
  const expense = Number(summary?.total_expense || 0)
  const net = income - expense

  const momChange = useMemo(() => {
    if (!chartData.length || chartData.length < 2) return null
    const last = Number(chartData[chartData.length - 1].value) || 0
    const prev = Number(chartData[chartData.length - 2].value) || 0
    if (prev === 0 && last === 0) return { pct: '0.0', direction: 'flat' }
    if (prev === 0) {
      return { pct: '100.0', direction: last >= 0 ? 'up' : 'down' }
    }
    const pct = ((last - prev) / Math.abs(prev)) * 100
    if (!Number.isFinite(pct)) return null
    if (Math.abs(pct) < 0.05) return { pct: '0.0', direction: 'flat' }
    return {
      pct: Math.abs(pct).toFixed(1),
      direction: pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat',
    }
  }, [chartData])

  const yDomain = useMemo(() => {
    const vals = chartData.map((d) => Number(d.value) || 0)
    if (!vals.length) return [-1, 1]
    const minV = Math.min(0, ...vals)
    const maxV = Math.max(0, ...vals)
    const span = maxV - minV
    const pad = span === 0 ? Math.max(Math.abs(minV), Math.abs(maxV), 1) * 0.12 : span * 0.08
    return [minV - pad, maxV + pad]
  }, [chartData])

  return (
    <section className="rounded-sm border border-[#1f2127] bg-[#0f1115] p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.35em] text-[#8e9199]">
            Cashflow — Monthly Net
          </p>
          <p className="mt-1 text-xs text-[#6b7080]">Income minus expenses · {periodDescriptions[period] ?? ''}</p>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <h2 className="text-4xl font-semibold leading-none text-[#f6f6f6] sm:text-[50px]">
              {formatCurrency(net)}
            </h2>
            {momChange ? (
              <span
                className={`text-sm font-semibold ${
                  momChange.direction === 'up'
                    ? 'text-emerald-400/90'
                    : momChange.direction === 'down'
                      ? 'text-rose-400/90'
                      : 'text-[#8e9199]'
                }`}
              >
                {momChange.direction === 'up' && '↑ '}
                {momChange.direction === 'down' && '↓ '}
                {momChange.direction === 'flat' && '→ '}
                {momChange.pct}% vs prior month
              </span>
            ) : (
              <span className="text-sm font-medium text-[#6b7080]">MoM — (need 2+ months)</span>
            )}
          </div>
        </div>

        <div className="flex rounded-sm border border-[#2a2d33] bg-[#12151b] p-1">
          {periods.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onPeriodChange(item)}
              className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] ${
                period === item
                  ? 'bg-[#d39b69] text-black'
                  : 'text-[#a9adb6] hover:text-[#ececec]'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-[220px] h-[min(42vh,320px)] w-full min-w-0 pt-2 sm:min-h-[260px]">
        {chartData.length === 0 ? (
          <div className="flex h-full min-h-[200px] items-center justify-center rounded-sm border border-dashed border-[#2a2d33] bg-[#0c0e12] text-sm text-[#6b7080]">
            No cashflow data for this range.
          </div>
        ) : (
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 12, right: 8, left: 4, bottom: 8 }}
          >
            <CartesianGrid stroke="#1f2127" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#7f8590', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              domain={yDomain}
              tick={{ fill: '#7f8590', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={72}
              tickFormatter={(value) => formatCompactCurrency(value)}
            />
            <Tooltip
              contentStyle={{
                background: '#111318',
                border: '1px solid #2a2d33',
                color: '#f1f1f1',
              }}
              formatter={(value) => [formatCurrency(value), 'Net']}
              labelFormatter={(_, payload) =>
                payload?.[0]?.payload?.monthKey
                  ? String(payload[0].payload.monthKey)
                  : ''
              }
              labelStyle={{ color: '#c2c5cc' }}
            />
            <ReferenceLine y={0} stroke="#3d4048" strokeDasharray="4 4" />
            <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={48}>
              {chartData.map((entry, index) => (
                <Cell
                  key={`bar-${entry.monthKey ?? index}`}
                  fill={Number(entry.value) >= 0 ? '#d39b69' : '#6b8cae'}
                  fillOpacity={0.45}
                />
              ))}
            </Bar>
            <Line
              type="monotone"
              dataKey="value"
              stroke="#f4c28f"
              strokeWidth={2.5}
              dot={{ r: 4, fill: '#f4c28f', stroke: '#0f1115', strokeWidth: 2 }}
              activeDot={{ r: 6, fill: '#fff', stroke: '#d39b69', strokeWidth: 2 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
        )}
      </div>
    </section>
  )
}

export default CashflowPanel
