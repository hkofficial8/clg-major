import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { hasSession } from '../lib/tokenStorage'

const ProtectedRoute = () => {
  const location = useLocation()

  if (!hasSession()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}

export default ProtectedRoute
