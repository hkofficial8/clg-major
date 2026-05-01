import { useEffect, useState } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { fetchOnboardingStatus } from '../api/accountApi'

/**
 * Route guard: if user has 0 bank accounts → redirect to /onboarding.
 * Wraps dashboard and other post-setup routes.
 */
const OnboardingRoute = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const [checking, setChecking] = useState(true)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let active = true
    const check = async () => {
      try {
        const res = await fetchOnboardingStatus()
        const hasAccounts = res?.data?.hasAccounts
        if (!active) return

        if (hasAccounts) {
          setReady(true)
        } else {
          navigate('/onboarding', { replace: true })
        }
      } catch {
        if (active) setReady(true) // fail-open so user isn't stuck
      } finally {
        if (active) setChecking(false)
      }
    }
    check()
    return () => { active = false }
  }, [location.pathname, navigate])

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08090c] text-sm text-[#9a9daa]">
        Loading...
      </div>
    )
  }

  return ready ? <Outlet /> : null
}

export default OnboardingRoute
