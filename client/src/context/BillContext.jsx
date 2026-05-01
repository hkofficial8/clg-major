import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react'
import * as billsApi from '../api/billsApi'
import { getMe } from '../api/authApi'
import {
  DEFAULT_REMINDER_DAYS,
  toIsoDate,
  advanceDate,
  withOverdueFlag,
  extractBillFromCreateEnvelope,
  createAdminFixtures,
} from './billContextUtils'

const BillContext = createContext(null)

const initialState = {
  bills: [],
  selectedBillId: null,
  calendarData: [],
  calendarMonth: null,
  loading: false,
  error: null,
  dataMode: 'userDynamic',
  modeResolved: false,
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload, error: null }
    case 'SET_ERROR':
      return { ...state, loading: false, error: action.payload }
    case 'SET_BILLS':
      return { ...state, loading: false, bills: action.payload }
    case 'ADD_BILL':
      return { ...state, bills: [action.payload, ...state.bills] }
    case 'UPDATE_BILL': {
      const updated = action.payload
      return {
        ...state,
        bills: state.bills.map((b) => (b.id === updated.id ? updated : b)),
      }
    }
    case 'SELECT_BILL':
      return { ...state, selectedBillId: action.payload }
    case 'SET_CALENDAR':
      return { ...state, calendarData: action.payload.entries, calendarMonth: action.payload.month }
    case 'SET_MODE':
      return { ...state, dataMode: action.payload, modeResolved: true }
    default:
      return state
  }
}

export function BillProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const billsRef = useRef(state.bills)
  const modeRef = useRef('userDynamic')
  const modeInitRef = useRef(false)
  const modePromiseRef = useRef(null)
  const adminStoreRef = useRef(createAdminFixtures())
  const billsFetchSeq = useRef(0)
  useEffect(() => { billsRef.current = state.bills }, [state.bills])

  const ensureMode = useCallback(async () => {
    if (modeInitRef.current) return modeRef.current
    if (modePromiseRef.current) return modePromiseRef.current

    modePromiseRef.current = (async () => {
      let mode = 'userDynamic'
      try {
        const me = await getMe()
        if (me?.data?.user?.is_admin === true) mode = 'adminStatic'
      } catch {
        mode = 'userDynamic'
      }
      modeRef.current = mode
      modeInitRef.current = true
      dispatch({ type: 'SET_MODE', payload: mode })
      modePromiseRef.current = null
      return mode
    })()

    return modePromiseRef.current
  }, [])

  const loadBills = useCallback(async (params = {}) => {
    const { silent, ...query } = params
    const isSilent = silent === true
    const seq = ++billsFetchSeq.current
    if (!isSilent) {
      dispatch({ type: 'SET_LOADING', payload: true })
    }
    try {
      const mode = await ensureMode()
      if (seq !== billsFetchSeq.current) return
      if (mode === 'adminStatic') {
        let bills = [...adminStoreRef.current.bills]
        if (query.status) {
          bills = bills.filter((bill) => bill.status === query.status)
        }
        bills.sort((a, b) => a.next_due_date.localeCompare(b.next_due_date))
        if (seq !== billsFetchSeq.current) return
        dispatch({ type: 'SET_BILLS', payload: bills.map(withOverdueFlag) })
      } else {
        const res = await billsApi.fetchBills(query)
        if (seq !== billsFetchSeq.current) return
        const list = res?.data?.bills ?? res?.bills
        const normalised = Array.isArray(list) ? list.map(withOverdueFlag) : []
        dispatch({ type: 'SET_BILLS', payload: normalised })
      }
    } catch (err) {
      if (seq !== billsFetchSeq.current) return
      dispatch({ type: 'SET_ERROR', payload: err.message || 'Failed to load bills' })
    }
  }, [ensureMode])

  const addBill = useCallback(async (body) => {
    const mode = await ensureMode()
    if (mode === 'adminStatic') {
      const id = `admin-bill-${Date.now()}`
      const dueDate = body.due_date || toIsoDate(new Date())
      const bill = withOverdueFlag({
        id,
        name: body.name,
        merchant_name: body.merchant_name || null,
        tag: body.tag || null,
        linked_transaction_id: body.linked_transaction_id || null,
        account_id: body.account_id || null,
        amount_type: body.amount_type || 'fixed',
        amount: body.amount ?? null,
        frequency: body.frequency || 'monthly',
        due_date: dueDate,
        next_due_date: dueDate,
        reminder_days_before: body.reminder_days_before ?? DEFAULT_REMINDER_DAYS,
        auto_detect: body.auto_detect ?? true,
        icon: body.icon || '📄',
        status: body.status || 'active',
        last_paid_date: null,
      })
      adminStoreRef.current.bills.unshift(bill)
      adminStoreRef.current.logsByBillId[id] = [{
        id: `admin-log-${Date.now()}`,
        recurring_id: id,
        status: 'upcoming',
        date: dueDate,
        amount: bill.amount,
      }]
      dispatch({ type: 'ADD_BILL', payload: bill })
      return bill
    }

    const envelope = await billsApi.createBill(body)
    if (envelope && envelope.success === false) {
      throw new Error(envelope.message || 'Create bill failed')
    }
    const bill = extractBillFromCreateEnvelope(envelope)
    if (!bill) {
      throw new Error(envelope?.message || 'Server did not return the new bill')
    }
    try {
      // Refetch so list matches DB; avoids a slow initial loadBills finishing after create and wiping the new row.
      await loadBills({ silent: true })
    } catch {
      dispatch({ type: 'ADD_BILL', payload: withOverdueFlag(bill) })
    }
    return bill
  }, [ensureMode, loadBills])

  const updateBill = useCallback(async (id, body) => {
    const mode = await ensureMode()
    if (mode === 'adminStatic') {
      const index = adminStoreRef.current.bills.findIndex((bill) => bill.id === id)
      if (index < 0) throw new Error('Bill not found')
      const duePatch = body.due_date && !body.next_due_date
        ? { next_due_date: body.due_date }
        : null
      const updated = withOverdueFlag({
        ...adminStoreRef.current.bills[index],
        ...duePatch,
        ...body,
      })
      adminStoreRef.current.bills[index] = updated
      dispatch({ type: 'UPDATE_BILL', payload: updated })
      return updated
    }

    const prev = billsRef.current.find((b) => b.id === id)
    if (prev) {
      dispatch({ type: 'UPDATE_BILL', payload: { ...prev, ...body } })
    }
    try {
      const res = await billsApi.updateBill(id, body)
      dispatch({ type: 'UPDATE_BILL', payload: res.data.bill })
      return res.data.bill
    } catch (err) {
      if (prev) dispatch({ type: 'UPDATE_BILL', payload: prev })
      throw err
    }
  }, [ensureMode])

  const updateBillStatus = useCallback(
    async (id, status) => {
      const mode = await ensureMode()
      if (mode === 'adminStatic') {
        return updateBill(id, { status })
      }
      const res = await billsApi.updateBillStatus(id, status)
      dispatch({ type: 'UPDATE_BILL', payload: res.data.bill })
      return res.data.bill
    },
    [ensureMode, updateBill],
  )

  const payBill = useCallback(async (id, body = {}) => {
    const mode = await ensureMode()
    if (mode === 'adminStatic') {
      const bill = adminStoreRef.current.bills.find((item) => item.id === id)
      if (!bill) throw new Error('Bill not found')
      const payDate = body.date || toIsoDate(new Date())
      const newNextDue = advanceDate(bill.next_due_date || payDate, bill.frequency)
      const payAmount = body.amount || bill.amount || null
      const updated = withOverdueFlag({
        ...bill,
        last_paid_date: payDate,
        next_due_date: newNextDue,
      })
      adminStoreRef.current.bills = adminStoreRef.current.bills.map((item) => (item.id === id ? updated : item))
      const existingLogs = adminStoreRef.current.logsByBillId[id] || []
      adminStoreRef.current.logsByBillId[id] = [
        {
          id: `admin-log-${Date.now()}`,
          recurring_id: id,
          status: 'paid',
          date: payDate,
          amount: payAmount,
        },
        ...existingLogs,
      ]
      dispatch({ type: 'UPDATE_BILL', payload: updated })
      return { data: { log: adminStoreRef.current.logsByBillId[id][0], next_due_date: newNextDue } }
    }

    const res = await billsApi.payBill(id, body)
    const d = res.data || {}
    const prev = billsRef.current.find((b) => b.id === id)
    const merged =
      d.bill ||
      (prev
        ? {
            ...prev,
            last_paid_date: body.date || new Date().toISOString().split('T')[0],
            next_due_date: d.next_due_date,
            account_id: d.bill?.account_id ?? prev.account_id,
          }
        : null)
    if (merged) {
      dispatch({ type: 'UPDATE_BILL', payload: withOverdueFlag(merged) })
    }
    return res.data
  }, [ensureMode])

  const selectBill = useCallback((id) => {
    dispatch({ type: 'SELECT_BILL', payload: id })
  }, [])

  const loadCalendar = useCallback(async (month) => {
    const mode = await ensureMode()
    if (mode === 'adminStatic') {
      const start = `${month}-01`
      const endDate = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)
      const end = `${month}-${String(endDate.getDate()).padStart(2, '0')}`
      const entries = []
      const logsByBillId = adminStoreRef.current.logsByBillId
      const today = toIsoDate(new Date())

      Object.entries(logsByBillId).forEach(([billId, logs]) => {
        const bill = adminStoreRef.current.bills.find((item) => item.id === billId)
        logs.forEach((log) => {
          if (log.date >= start && log.date <= end) {
            entries.push({
              date: log.date,
              bill_id: billId,
              bill_name: bill?.name || 'Bill',
              icon: bill?.icon,
              status: log.status,
              amount: log.amount,
            })
          }
        })
      })

      const loggedKeys = new Set(entries.map((entry) => `${entry.bill_id}_${entry.date}`))
      adminStoreRef.current.bills.forEach((bill) => {
        if (bill.status !== 'active') return
        if (bill.next_due_date >= start && bill.next_due_date <= end) {
          const key = `${bill.id}_${bill.next_due_date}`
          if (!loggedKeys.has(key)) {
            entries.push({
              date: bill.next_due_date,
              bill_id: bill.id,
              bill_name: bill.name,
              icon: bill.icon,
              status: bill.next_due_date < today ? 'overdue' : 'upcoming',
              amount: bill.amount,
            })
          }
        }
      })

      entries.sort((a, b) => a.date.localeCompare(b.date))
      dispatch({ type: 'SET_CALENDAR', payload: { entries, month } })
      return
    }

    try {
      const res = await billsApi.fetchCalendar(month)
      dispatch({ type: 'SET_CALENDAR', payload: { entries: res.data.entries, month } })
    } catch {
      /* non-critical */
    }
  }, [ensureMode])

  const getBillLogs = useCallback(async (id) => {
    const mode = await ensureMode()
    if (mode === 'adminStatic') {
      return {
        data: {
          logs: adminStoreRef.current.logsByBillId[id] || [],
        },
      }
    }
    return billsApi.fetchBillLogs(id)
  }, [ensureMode])

  const value = useMemo(
    () => ({
      ...state,
      selectedBill: state.bills.find((b) => b.id === state.selectedBillId) || null,
      loadBills,
      addBill,
      updateBill,
      updateBillStatus,
      payBill,
      selectBill,
      loadCalendar,
      getBillLogs,
    }),
    [state, loadBills, addBill, updateBill, updateBillStatus, payBill, selectBill, loadCalendar, getBillLogs],
  )

  return (
    <BillContext.Provider value={value}>{children}</BillContext.Provider>
  )
}

export function useBills() {
  const ctx = useContext(BillContext)
  if (!ctx) throw new Error('useBills must be used within BillProvider')
  return ctx
}
