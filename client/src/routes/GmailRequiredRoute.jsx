import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { getMe } from '../api/authApi'
import GmailConnectScreen from '../components/gmail/GmailConnectScreen'
import { canAccessFinancialData } from '../lib/gmailGate'

const GmailRequiredRoute = () => {
  const location = useLocation()
  const [loading, setLoading] = useState(true)
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    let active = true
    const run = async () => {
      setLoading(true)
      try {
        const me = await getMe()
        const user = me?.data?.user || null
        if (!active) return
        setAllowed(canAccessFinancialData(user))
      } catch {
        if (!active) return
        setAllowed(false)
      } finally {
        if (active) setLoading(false)
      }
    }
    run()
    return () => {
      active = false
    }
  }, [location.pathname])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090a0c] text-sm text-[#9a9daa]">
        Checking Gmail connection...
      </div>
    )
  }

  if (!allowed) {
    return <GmailConnectScreen returnTo={location.pathname} />
  }

  return <Outlet />
}

export default GmailRequiredRoute
