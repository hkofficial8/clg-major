import { Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import AuthCallbackPage from './pages/AuthCallbackPage'
import DashboardPage from './pages/DashboardPage'
import OnboardingPage from './pages/OnboardingPage'
import TransactionsPage from './pages/TransactionsPage'
import BillsPage from './pages/BillsPage'
import AnalyticsPage from './pages/AnalyticsPage'
import SightDashboard from './pages/SightDashboard'
import SettingsPage from './pages/SettingsPage'
import ProtectedRoute from './routes/ProtectedRoute'
import OnboardingRoute from './routes/OnboardingRoute'
import GmailRequiredRoute from './routes/GmailRequiredRoute'
import { hasSession } from './lib/tokenStorage'

const App = () => {
  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to={hasSession() ? '/dashboard' : '/login'} replace />}
      />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />

      <Route element={<ProtectedRoute />}>
        {/* Onboarding — always accessible (no account gate) */}
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/settings" element={<SettingsPage />} />

        {/* Dashboard requires at least 1 account */}
        <Route element={<OnboardingRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/sight" element={<SightDashboard />} />
        </Route>

        {/* Bills — Gmail-gated (separate from dashboard) */}
        <Route element={<GmailRequiredRoute />}>
          <Route path="/bills" element={<BillsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
