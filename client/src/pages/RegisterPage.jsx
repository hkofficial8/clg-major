import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/auth/AuthLayout'
import AuthInput from '../components/auth/AuthInput'
import AuthMessage from '../components/auth/AuthMessage'
import AuthSubmitButton from '../components/auth/AuthSubmitButton'
import AuthGoogleButton from '../components/auth/AuthGoogleButton'
import { getGoogleOAuthUrl, register } from '../api/authApi'
import { setSession } from '../lib/tokenStorage'
import { getErrorMessage } from '../lib/errorMessage'

const RegisterPage = () => {
  const navigate = useNavigate()

  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const payload = await register(form)
      const session = payload?.data?.session

      if (session?.access_token) {
        setSession(session)
        navigate('/dashboard', { replace: true })
        return
      }

      navigate('/login', {
        replace: true,
        state: { message: 'Registration successful. Please verify your email, then login.' },
      })
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to register. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleSignUp = async () => {
    setError('')
    setGoogleLoading(true)

    try {
      const redirect = `${window.location.origin}/auth/callback`
      const payload = await getGoogleOAuthUrl(redirect)
      const url = payload?.data?.url

      if (!url) {
        throw new Error('Google authorization URL not available.')
      }

      window.location.href = url
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to start Google signup.'))
      setGoogleLoading(false)
    }
  }

  return (
    <AuthLayout title="Create Account" subtitle="Create your account in seconds">
      <AuthMessage type="error">{error}</AuthMessage>

      <form onSubmit={handleSubmit} className="space-y-4">
        <AuthInput
          label="Full name"
          type="text"
          name="name"
          value={form.name}
          onChange={handleChange}
          placeholder="Jane Doe"
          minLength={2}
          autoComplete="name"
        />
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
          placeholder="At least 6 characters"
          minLength={6}
          autoComplete="new-password"
        />
        <AuthSubmitButton
          loading={loading}
          idleText="Create account"
          loadingText="Creating account..."
        />
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#2a2d34]" />
        <span className="text-[10px] uppercase tracking-[0.18em] text-[#6f7480]">
          access via
        </span>
        <div className="h-px flex-1 bg-[#2a2d34]" />
      </div>

      <AuthGoogleButton
        loading={googleLoading}
        onClick={handleGoogleSignUp}
        label="Sign up with Google"
      />

      <p className="mt-6 text-center text-sm text-[#8f949d]">
        Already an associate?{' '}
        <Link to="/login" className="font-medium text-[#f3d1b2] hover:text-[#ffd9b8]">
          Log In
        </Link>
      </p>
    </AuthLayout>
  )
}

export default RegisterPage
