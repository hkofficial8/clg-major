import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  fetchProfile,
  fetchAccounts,
  fetchNetWorth,
  fetchNetWorthHistory,
} from '../api/dashboardApi'
import { fetchDashboardRecentTransactions } from '../api/dashboardApi'
import { clearSession } from '../lib/tokenStorage'
import { getErrorMessage } from '../lib/errorMessage'
import { accountsExcludingDemo } from '../lib/accountsExcludingDemo'
import Sidebar from '../components/dashboard/Sidebar'
import TopBar from '../components/dashboard/TopBar'
import NetWorthWidget from '../components/dashboard/NetWorthWidget'
import AccountCards from '../components/dashboard/AccountCards'
import TransactionsPanel from '../components/dashboard/TransactionsPanel'
import AddAccountModal from '../components/dashboard/AddAccountModal'
import EditAccountModal from '../components/dashboard/EditAccountModal'
import AdjustBalanceModal from '../components/dashboard/AdjustBalanceModal'
import AddTransactionModal from '../components/transactions/AddTransactionModal'

const getDateRange = (period) => {
  const to = new Date()
  const from = new Date()

  if (period === '1M') from.setMonth(from.getMonth() - 1)
  if (period === '3M') from.setMonth(from.getMonth() - 3)
  if (period === '6M') from.setMonth(from.getMonth() - 6)
  if (period === '1Y') from.setFullYear(from.getFullYear() - 1)

  return {
    from: from.toISOString(),
    to: to.toISOString(),
  }
}

const DashboardPage = () => {
  const navigate = useNavigate()
  const [nwPeriod, setNwPeriod] = useState('3M')
  const [user, setUser] = useState(null)
  const [accounts, setAccounts] = useState([])
  const [netWorthData, setNetWorthData] = useState({ netWorth: 0, accountCount: 0 })
  const [nwHistory, setNwHistory] = useState([])
  const [transactions, setTransactions] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  // Modals
  const [showAddAccount, setShowAddAccount] = useState(false)
  const [editingAccount, setEditingAccount] = useState(null)
  const [adjustingAccount, setAdjustingAccount] = useState(null)
  const [showQuickAdd, setShowQuickAdd] = useState(false)

  const fetchAllData = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const nwRange = getDateRange(nwPeriod)

      const [profileRes, acctRes, nwRes, histRes, txRes] = await Promise.all([
        fetchProfile(),
        fetchAccounts(),
        fetchNetWorth(),
        fetchNetWorthHistory(nwRange),
        fetchDashboardRecentTransactions({ limit: 10 }),
      ])

      setUser(profileRes?.data?.user || null)
      setAccounts(acctRes?.data?.accounts || [])
      setNetWorthData(nwRes?.data || { netWorth: 0, accountCount: 0 })
      setNwHistory(histRes?.data?.points || [])
      setTransactions(txRes?.data?.transactions ?? [])
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load dashboard data.'))
    } finally {
      setLoading(false)
    }
  }, [nwPeriod])

  useEffect(() => {
    fetchAllData()
  }, [fetchAllData])

  const handleLogout = () => {
    clearSession()
    navigate('/login', { replace: true })
  }

  const handleAccountAdded = () => {
    fetchAllData()
  }

  const userName = user?.name || user?.email || 'SpendFlow user'
  const userRole = user?.auth_provider
    ? `${user.auth_provider} account`
    : 'Spending overview'

  return (
    <div className="min-h-screen bg-[#08090c] text-[#d7dae0]">
      <div className="mx-auto flex max-w-[1920px] flex-col lg:flex-row">
        <Sidebar onLogout={handleLogout} />

        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-7">
          <TopBar userName={userName} userRole={userRole} />

          {loading && (
            <div className="rounded-sm border border-[#24272e] bg-[#101218] px-4 py-8 text-center text-sm text-[#9aa0ab]">
              Loading dashboard data...
            </div>
          )}

          {!loading && error && (
            <div className="rounded-sm border border-red-500/40 bg-red-950/20 px-4 py-8 text-center text-sm text-red-200">
              {error}
            </div>
          )}

          {!loading && !error && (
            <div className="space-y-6">
              {/* ═══ Net Worth Widget + Graph ═══ */}
              <NetWorthWidget
                netWorth={netWorthData.netWorth}
                accountCount={netWorthData.accountCount}
                chartData={nwHistory}
                period={nwPeriod}
                onPeriodChange={setNwPeriod}
                onAddAccount={() => setShowAddAccount(true)}
              />

              {/* ═══ Recent Transactions + Account Cards ═══ */}
              <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
                <TransactionsPanel
                  transactions={transactions}
                  onQuickAdd={() => setShowQuickAdd(true)}
                />
                <AccountCards
                  accounts={accounts}
                  onAddAccount={() => setShowAddAccount(true)}
                  onEditAccount={(acct) => setEditingAccount(acct)}
                  onAdjustBalance={(acct) => setAdjustingAccount(acct)}
                  onRefresh={fetchAllData}
                />
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ═══ Add Account Modal ═══ */}
      <AddAccountModal
        isOpen={showAddAccount}
        onClose={() => setShowAddAccount(false)}
        onSuccess={handleAccountAdded}
      />

      {/* ═══ Edit Account Modal ═══ */}
      <EditAccountModal
        isOpen={!!editingAccount}
        account={editingAccount}
        onClose={() => setEditingAccount(null)}
        onSuccess={fetchAllData}
      />

      {/* ═══ Adjust Balance Modal ═══ */}
      <AdjustBalanceModal
        isOpen={!!adjustingAccount}
        account={adjustingAccount}
        onClose={() => setAdjustingAccount(null)}
        onSuccess={fetchAllData}
      />

      {/* ═══ Quick Add Transaction ═══ */}
      <AddTransactionModal
        open={showQuickAdd}
        onClose={() => setShowQuickAdd(false)}
        accounts={accountsExcludingDemo(accounts)}
        onRequestAddAccount={() => {
          setShowQuickAdd(false)
          setShowAddAccount(true)
        }}
      />
    </div>
  )
}

export default DashboardPage
