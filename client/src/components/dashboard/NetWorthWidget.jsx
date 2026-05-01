import { useMemo } from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCompactCurrency, formatCurrency } from '../../lib/finance'
import './NetWorthWidget.css'

const NetWorthWidget = ({
  netWorth = 0,
  accountCount = 0,
  chartData = [],
  onAddAccount,
  period,
  onPeriodChange,
}) => {
  // MoM change calculation
  const change = useMemo(() => {
    if (chartData.length < 2) return null
    const last = Number(chartData[chartData.length - 1].value) || 0
    const prev = Number(chartData[chartData.length - 2].value) || 0
    if (prev === 0 && last === 0) return { pct: '0.0', direction: 'flat' }
    if (prev === 0) return { pct: '100.0', direction: last >= 0 ? 'up' : 'down' }
    const pct = ((last - prev) / Math.abs(prev)) * 100
    if (!Number.isFinite(pct)) return null
    if (Math.abs(pct) < 0.05) return { pct: '0.0', direction: 'flat' }
    return {
      pct: Math.abs(pct).toFixed(1),
      direction: pct > 0 ? 'up' : 'down',
    }
  }, [chartData])

  const yDomain = useMemo(() => {
    const vals = chartData.map((d) => Number(d.value) || 0)
    if (!vals.length) return [0, 1]
    const minV = Math.min(...vals)
    const maxV = Math.max(...vals)
    const span = maxV - minV
    const pad = span === 0 ? Math.max(Math.abs(minV), 1) * 0.15 : span * 0.1
    return [Math.max(0, minV - pad), maxV + pad]
  }, [chartData])

  const periods = ['1M', '3M', '6M', '1Y']

  // Empty state — no accounts
  if (accountCount === 0) {
    return (
      <section className="nw-widget">
        <div className="nw-empty">
          <div className="nw-empty-icon">🏦</div>
          <p className="nw-empty-title">Track Your Net Worth</p>
          <p className="nw-empty-desc">
            Add a bank account to start tracking your net worth. Set your current balance and
            SpendFlow will track every change from here on.
          </p>
          {onAddAccount && (
            <button type="button" className="nw-empty-btn" onClick={onAddAccount}>
              + Add Bank Account
            </button>
          )}
        </div>
      </section>
    )
  }

  return (
    <section className="nw-widget">
      {/* Header */}
      <div className="nw-header">
        <div className="nw-label">
          <span className="nw-label-dot" />
          <span className="nw-label-text">Net Worth</span>
        </div>
        <p className="nw-subtitle">
          Sum of {accountCount} bank account{accountCount !== 1 ? 's' : ''}
        </p>

        <div className="nw-value-row">
          <h2 className="nw-value">{formatCurrency(netWorth)}</h2>

          {change && (
            <span className={`nw-change nw-change--${change.direction}`}>
              {change.direction === 'up' && '↑ '}
              {change.direction === 'down' && '↓ '}
              {change.direction === 'flat' && '→ '}
              {change.pct}%
            </span>
          )}

          {onPeriodChange && (
            <div className="nw-period-bar" style={{ marginLeft: 'auto' }}>
              {periods.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`nw-period-btn ${period === p ? 'nw-period-btn--active' : ''}`}
                  onClick={() => onPeriodChange(p)}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>

        <p className="nw-account-count">
          {accountCount} account{accountCount !== 1 ? 's' : ''} tracked ·{' '}
          {chartData.length > 0 ? `${chartData.length} data points` : 'No history yet'}
        </p>
      </div>

      {/* Chart */}
      <div className="nw-chart-wrap">
        {chartData.length === 0 ? (
          <div
            style={{
              display: 'flex',
              height: '100%',
              minHeight: 180,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 8,
              border: '1px dashed #2a2d33',
              background: '#0c0e12',
              fontSize: 13,
              color: '#6b7080',
            }}
          >
            Net worth history will appear here as you add transactions.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 12, right: 12, left: 4, bottom: 8 }}>
              <defs>
                <linearGradient id="nwGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38bd94" stopOpacity={0.35} />
                  <stop offset="85%" stopColor="#38bd94" stopOpacity={0.02} />
                </linearGradient>
              </defs>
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
                tickFormatter={(v) => formatCompactCurrency(v)}
              />
              <Tooltip
                contentStyle={{
                  background: '#111318',
                  border: '1px solid #2a2d33',
                  borderRadius: 8,
                  color: '#f1f1f1',
                  fontSize: 13,
                }}
                formatter={(value) => [formatCurrency(value), 'Net Worth']}
                labelStyle={{ color: '#c2c5cc' }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#38bd94"
                strokeWidth={2.5}
                fill="url(#nwGradient)"
                dot={{ r: 3, fill: '#38bd94', stroke: '#0f1115', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: '#fff', stroke: '#38bd94', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  )
}

export default NetWorthWidget
