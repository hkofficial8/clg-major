import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { googleCallback } from '../api/authApi'
import { setSession } from '../lib/tokenStorage'
import { getErrorMessage } from '../lib/errorMessage'

const AuthCallbackPage = () => {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [error, setError] = useState('')
  const handledRef = useRef(false)

  useEffect(() => {
    if (handledRef.current) return
    handledRef.current = true

    const run = async () => {
      const code = params.get('code')

      if (!code) {
        setError('Authorization code is missing from callback.')
        return
      }

      try {
        const payload = await googleCallback(code)
        const session = payload?.data?.session

        if (!session?.access_token) {
          throw new Error('Session is missing from Google callback response.')
        }

        setSession(session)
        navigate('/dashboard', { replace: true })
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to complete Google authentication.'))
      }
    }

    run()
  }, [navigate, params])

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#090a0c] px-6">
      <div className="w-full max-w-md rounded-sm border border-[#2a2d34] bg-[#101217] p-8 text-center">
        <h1 className="text-2xl font-semibold text-[#f4f4f4]">SpendFlow sign-in</h1>
        {error ? (
          <>
            <p className="mt-3 text-sm text-red-300">{error}</p>
            <button
              type="button"
              onClick={() => navigate('/login', { replace: true })}
              className="mt-6 rounded-sm border border-[#d39b69] bg-[#d39b69] px-4 py-2.5 text-sm font-semibold uppercase tracking-[0.1em] text-black transition hover:bg-[#e0ac7d]"
            >
              Back to login
            </button>
          </>
        ) : (
          <p className="mt-3 text-sm text-slate-300">
            Completing sign in, please wait...
          </p>
        )}
      </div>
    </div>
  )
}

export default AuthCallbackPage
