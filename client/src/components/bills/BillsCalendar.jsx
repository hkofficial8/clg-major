import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { useBills } from '../../context/BillContext'

const dotColors = {
  paid: 'bg-emerald-400',
  overdue: 'bg-red-500',
  upcoming: 'bg-amber-400',
  missed: 'bg-red-500',
}

/**
 * @param {{ filterDayIso: string | null, onFilterDayChange: (iso: string | null) => void }} props
 */
export default function BillsCalendar({ filterDayIso, onFilterDayChange }) {
  const { bills, calendarData, calendarMonth, loadCalendar } = useBills()
  const [viewDate, setViewDate] = useState(() => format(new Date(), 'yyyy-MM'))

  useEffect(() => {
    if (viewDate !== calendarMonth) {
      loadCalendar(viewDate)
    }
  }, [viewDate, calendarMonth, loadCalendar])

  const navigate = useCallback((dir) => {
    setViewDate((prev) => format(addMonths(parseISO(`${prev}-01`), dir), 'yyyy-MM'))
    onFilterDayChange?.(null)
  }, [onFilterDayChange])

  const monthAnchor = useMemo(() => parseISO(`${viewDate}-01`), [viewDate])

  const calendarDays = useMemo(() => {
    const start = startOfMonth(monthAnchor)
    const end = endOfMonth(monthAnchor)
    const gridStart = startOfWeek(start, { weekStartsOn: 0 })
    const gridEnd = endOfWeek(end, { weekStartsOn: 0 })
    return eachDayOfInterval({ start: gridStart, end: gridEnd })
  }, [monthAnchor])

  const mergedEntries = useMemo(() => {
    const today = format(new Date(), 'yyyy-MM-dd')
    const entries = [...calendarData]
    const existing = new Set(entries.map((e) => `${e.bill_id || 'x'}_${e.date}_${e.status}`))

    for (const bill of bills) {
      if (bill.status !== 'active') continue

      if (bill.next_due_date?.startsWith(viewDate)) {
        const status = bill.next_due_date < today ? 'overdue' : 'upcoming'
        const key = `${bill.id}_${bill.next_due_date}_${status}`
        if (!existing.has(key)) {
          entries.push({
            date: bill.next_due_date,
            bill_id: bill.id,
            bill_name: bill.name,
            icon: bill.icon,
            status,
            amount: bill.amount,
          })
          existing.add(key)
        }
      }

      if (bill.last_paid_date?.startsWith(viewDate)) {
        const key = `${bill.id}_${bill.last_paid_date}_paid`
        if (!existing.has(key)) {
          entries.push({
            date: bill.last_paid_date,
            bill_id: bill.id,
            bill_name: bill.name,
            icon: bill.icon,
            status: 'paid',
            amount: bill.amount,
          })
          existing.add(key)
        }
      }
    }

    return entries
  }, [calendarData, bills, viewDate])

  const entryMap = useMemo(() => {
    const map = {}
    for (const entry of mergedEntries) {
      const dayKey = entry.date
      if (!map[dayKey]) map[dayKey] = []
      map[dayKey].push(entry)
    }
    return map
  }, [mergedEntries])

  const monthLabel = format(monthAnchor, 'MMMM yyyy')
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  const handleDayClick = (day) => {
    const iso = format(day, 'yyyy-MM-dd')
    if (filterDayIso === iso) {
      onFilterDayChange?.(null)
    } else {
      onFilterDayChange?.(iso)
    }
  }

  const selectedEntries = filterDayIso ? entryMap[filterDayIso] || [] : []

  return (
    <div className="rounded-xl border border-[#1e2028] bg-[#0f1115]">
      <div className="flex items-center justify-between border-b border-[#1a1c22] px-4 py-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="rounded-md px-2 py-1 text-[#6b7080] transition hover:bg-[#1a1c22] hover:text-[#d0d2d7]"
        >
          ‹
        </button>
        <h3 className="text-sm font-semibold uppercase tracking-wider text-[#e8e9ec]">{monthLabel}</h3>
        <button
          type="button"
          onClick={() => navigate(1)}
          className="rounded-md px-2 py-1 text-[#6b7080] transition hover:bg-[#1a1c22] hover:text-[#d0d2d7]"
        >
          ›
        </button>
      </div>

      <div className="flex items-center gap-4 border-b border-[#1a1c22] bg-[#101217] px-4 py-2 text-[10px] uppercase tracking-wider text-[#6b7080]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
          Upcoming
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          Paid
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
          Overdue
        </span>
      </div>

      <div className="p-4">
        <div className="grid grid-cols-7 gap-0.5">
          {weekDays.map((d) => (
            <div key={d} className="py-1 text-center text-[10px] uppercase tracking-wider text-[#4a4e5a]">
              {d}
            </div>
          ))}

          {calendarDays.map((day) => {
            const iso = format(day, 'yyyy-MM-dd')
            const inMonth = isSameMonth(day, monthAnchor)
            const entries = entryMap[iso]
            const isSelected = filterDayIso === iso
            const isToday = isSameDay(day, new Date())

            return (
              <button
                key={iso}
                type="button"
                onClick={() => handleDayClick(day)}
                className={`relative flex h-10 flex-col items-center justify-center rounded-md text-xs transition ${
                  isSelected
                    ? 'bg-[#d39b69]/15 text-[#f5cda8]'
                    : isToday
                      ? 'bg-[#1a1c22] text-[#e8e9ec]'
                      : inMonth
                        ? 'text-[#9a9daa] hover:bg-[#12141a]'
                        : 'text-[#4a4e5a]/60 hover:bg-[#12141a]/50'
                }`}
              >
                <span className={inMonth ? '' : 'opacity-50'}>{format(day, 'd')}</span>
                {entries && entries.length > 0 && (
                  <div className="absolute bottom-0.5 flex gap-0.5">
                    {entries.slice(0, 3).map((e, idx) => (
                      <span
                        key={`${e.bill_id}-${idx}`}
                        className={`h-1 w-1 rounded-full ${dotColors[e.status] || dotColors.upcoming}`}
                      />
                    ))}
                  </div>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {filterDayIso && (
        <div className="border-t border-[#1a1c22] bg-[#101217] px-4 py-3 animate-slide-up">
          <p className="mb-2 text-[11px] uppercase tracking-wider text-[#6b7080]">
            {format(parseISO(filterDayIso), 'd MMM yyyy')}
          </p>
          {selectedEntries.length === 0 ? (
            <p className="text-xs text-[#4a4e5a]">No bills on this day</p>
          ) : (
            <div className="space-y-1.5">
              {selectedEntries.map((e, i) => (
                <div key={`${e.bill_id}-${e.date}-${i}`} className="flex items-center justify-between rounded-md bg-[#12141a] px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">{e.icon || '📄'}</span>
                    <span className="text-xs text-[#e8e9ec]">{e.bill_name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {e.amount != null && (
                      <span className="text-xs text-[#f5cda8]">₹{parseFloat(e.amount).toLocaleString('en-IN')}</span>
                    )}
                    <span className={`h-1.5 w-1.5 rounded-full ${dotColors[e.status] || dotColors.upcoming}`} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
