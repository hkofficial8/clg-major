import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/auth/AuthLayout'
import AuthInput from '../components/auth/AuthInput'
import AuthMessage from '../components/auth/AuthMessage'
import AuthSubmitButton from '../components/auth/AuthSubmitButton'
import AuthGoogleButton from '../components/auth/AuthGoogleButton'
import { getGoogleOAuthUrl, login } from '../api/authApi'
import { setSession } from '../lib/tokenStorage'
import { getErrorMessage } from '../lib/errorMessage'

const LoginPage = () => {
  const navigate = useNavigate()
  const location = useLocation()

  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const infoMessage = useMemo(() => location.state?.message || '', [location.state])

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const payload = await login(form)
      const session = payload?.data?.session

      if (!session?.access_token) {
        throw new Error('Session is missing from login response.')
      }

      setSession(session)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to login. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSignIn = async () => {
    setError('')
    setGoogleLoading(true)

    try {
      const payload = await getGoogleOAuthUrl()
      const url = payload?.data?.url

      if (!url) {
        throw new Error('Google authorization URL not available.')
      }

      window.location.href = url
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to start Google login.'))
      setGoogleLoading(false)
    }
  }

  return (
    <AuthLayout title="Sign In" subtitle="Track your finances, effortlessly.">
      <AuthMessage type="success">{infoMessage}</AuthMessage>
      <AuthMessage type="error">{error}</AuthMessage>

      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthInput
          label="Email"
          type="email"
          name="email"
          value={form.email}
          onChange={handleChange}
          placeholder="you@example.com"
          autoComplete="email"
        />
        <AuthInput
          label="Password"
          type="password"
          name="password"
          value={form.password}
          onChange={handleChange}
          placeholder="Enter your password"
          autoComplete="current-password"
        />
        <AuthSubmitButton
          loading={loading}
          idleText="Login"
          loadingText="Signing in..."
        />
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#2a2d34]" />
        <span className="text-[10px] uppercase tracking-[0.18em] text-[#6f7480]">
          verification method
        </span>
        <div className="h-px flex-1 bg-[#2a2d34]" />
      </div>

      <AuthGoogleButton
        loading={googleLoading}
        onClick={handleGoogleSignIn}
        label="Sign in with Google"
      />

      <p className="mt-6 text-center text-sm text-[#8f949d]">
        New to the platform?{' '}
        <Link to="/register" className="font-medium text-[#f3d1b2] hover:text-[#ffd9b8]">
          Create an Account
        </Link>
      </p>
    </AuthLayout>
  )
}

export default LoginPage
