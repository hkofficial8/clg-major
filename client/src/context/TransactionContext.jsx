import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react'
import * as txnApi from '../api/transactionApi'

const TransactionContext = createContext(null)

const initialState = {
  transactions: [],
  pagination: { page: 1, limit: 50, total: 0 },
  groups: [],
  selectedTxnId: null,
  filters: {},
  loading: false,
  error: null,
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload, error: null }
    case 'SET_ERROR':
      return { ...state, loading: false, error: action.payload }
    case 'SET_TRANSACTIONS':
      return {
        ...state,
        loading: false,
        transactions: action.payload.transactions,
        pagination: action.payload.pagination,
      }
    case 'SET_GROUPS':
      return { ...state, groups: action.payload }
    case 'SELECT_TXN':
      return { ...state, selectedTxnId: action.payload }
    case 'SET_FILTERS':
      return { ...state, filters: action.payload }
    case 'UPDATE_TXN': {
      const updated = action.payload
      return {
        ...state,
        transactions: state.transactions.map((t) =>
          t.id === updated.id ? updated : t,
        ),
      }
    }
    case 'REMOVE_TXN':
      return {
        ...state,
        transactions: state.transactions.filter((t) => t.id !== action.payload),
        selectedTxnId:
          state.selectedTxnId === action.payload ? null : state.selectedTxnId,
      }
    case 'ADD_TXN':
      return {
        ...state,
        transactions: [action.payload, ...state.transactions],
      }
    case 'MERGE_TRANSACTION': {
      const t = action.payload
      if (!t?.id) return state
      const without = state.transactions.filter((x) => x.id !== t.id)
      return { ...state, transactions: [t, ...without] }
    }
    case 'ADD_GROUP':
      return { ...state, groups: [...state.groups, action.payload] }
    case 'REMOVE_GROUP':
      return {
        ...state,
        groups: state.groups.filter((g) => g.id !== action.payload),
      }
    default:
      return state
  }
}

export function TransactionProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const txnRef = useRef(state.transactions)
  useEffect(() => {
    txnRef.current = state.transactions
  }, [state.transactions])

  const loadTransactions = useCallback(async (params = {}) => {
    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      const res = await txnApi.fetchTransactions(params)
      dispatch({
        type: 'SET_TRANSACTIONS',
        payload: {
          transactions: res.data.transactions,
          pagination: res.data.pagination,
        },
      })
    } catch (err) {
      dispatch({ type: 'SET_ERROR', payload: err.message || 'Failed to load transactions' })
    }
  }, [])

  const loadGroups = useCallback(async () => {
    try {
      const res = await txnApi.fetchGroups()
      dispatch({ type: 'SET_GROUPS', payload: res.data.groups })
    } catch {
      /* silent — groups are non-critical */
    }
  }, [])

  const selectTransaction = useCallback((id) => {
    dispatch({ type: 'SELECT_TXN', payload: id })
  }, [])

  const showTransactionById = useCallback(async (id) => {
    if (!id) return null
    const local = txnRef.current.find((t) => t.id === id)
    if (local) {
      dispatch({ type: 'SELECT_TXN', payload: id })
      return local
    }
    try {
      const res = await txnApi.fetchTransactionById(id)
      const t = res?.data?.transaction
      if (!t) return null
      dispatch({ type: 'MERGE_TRANSACTION', payload: t })
      dispatch({ type: 'SELECT_TXN', payload: id })
      return t
    } catch {
      return null
    }
  }, [])

  const applyFilters = useCallback((filters) => {
    dispatch({ type: 'SET_FILTERS', payload: filters })
  }, [])

  const updateTxn = useCallback(async (id, body) => {
    const prev = txnRef.current.find((t) => t.id === id)
    if (prev) {
      dispatch({ type: 'UPDATE_TXN', payload: { ...prev, ...body } })
    }
    try {
      const res = await txnApi.updateTransaction(id, body)
      dispatch({ type: 'UPDATE_TXN', payload: res.data.transaction })
      return res.data.transaction
    } catch (err) {
      if (prev) dispatch({ type: 'UPDATE_TXN', payload: prev })
      throw err
    }
  }, [])

  const deleteTxn = useCallback(async (id) => {
    await txnApi.deleteTransaction(id)
    dispatch({ type: 'REMOVE_TXN', payload: id })
  }, [])

  const addTxn = useCallback(async (body) => {
    const res = await txnApi.createTransaction(body)
    dispatch({ type: 'ADD_TXN', payload: res.data.transaction })
    return res.data.transaction
  }, [])

  const addGroup = useCallback(async (name) => {
    const res = await txnApi.createGroup(name)
    dispatch({ type: 'ADD_GROUP', payload: res.data.group })
    return res.data.group
  }, [])

  const removeGroup = useCallback(async (id) => {
    await txnApi.deleteGroup(id)
    dispatch({ type: 'REMOVE_GROUP', payload: id })
  }, [])

  const value = useMemo(
    () => ({
      ...state,
      selectedTxn: state.transactions.find((t) => t.id === state.selectedTxnId) || null,
      loadTransactions,
      loadGroups,
      selectTransaction,
      showTransactionById,
      applyFilters,
      updateTxn,
      deleteTxn,
      addTxn,
      addGroup,
      removeGroup,
    }),
    [
      state,
      loadTransactions,
      loadGroups,
      selectTransaction,
      showTransactionById,
      applyFilters,
      updateTxn,
      deleteTxn,
      addTxn,
      addGroup,
      removeGroup,
    ],
  )

  return (
    <TransactionContext.Provider value={value}>
      {children}
    </TransactionContext.Provider>
  )
}

export function useTransactions() {
  const ctx = useContext(TransactionContext)
  if (!ctx) throw new Error('useTransactions must be used within TransactionProvider')
  return ctx
}
