import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Sidebar from '../components/dashboard/Sidebar'
import { clearSession } from '../lib/tokenStorage'
import { getMe } from '../api/authApi'
import { connectGmail, disconnectGmail, fetchGmailStatus, syncGmailNow } from '../api/gmailApi'

function formatDate(value) {
  if (!value) return 'Never synced'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return 'Never synced'
  return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const SettingsPage = () => {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)
  const [profile, setProfile] = useState(null)
  const [gmail, setGmail] = useState({ connected: false, connected_email: null, last_sync: null })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [meRes, gmailRes] = await Promise.all([getMe(), fetchGmailStatus()])
      setProfile(meRes?.data?.user || null)
      setGmail(gmailRes?.data || { connected: false, connected_email: null, last_sync: null })
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load settings')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (params.get('gmail') === 'connected') setMessage('Gmail connected successfully')
    if (params.get('gmail') === 'error') setError(params.get('reason') || 'Gmail connection failed')
  }, [params])

  const handleLogout = useCallback(() => {
    clearSession()
    navigate('/login', { replace: true })
  }, [navigate])

  const handleConnect = useCallback(async () => {
    setWorking(true)
    setError('')
    try {
      const res = await connectGmail('/settings')
      const url = res?.data?.url
      if (!url) throw new Error('Gmail URL not received')
      window.location.href = url
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Unable to start Gmail connect')
      setWorking(false)
    }
  }, [])

  const handleDisconnect = useCallback(async () => {
    setWorking(true)
    setError('')
    try {
      await disconnectGmail()
      await load()
      setMessage('Gmail disconnected')
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to disconnect Gmail')
    } finally {
      setWorking(false)
    }
  }, [load])

  const handleSyncNow = useCallback(async () => {
    setWorking(true)
    setError('')
    try {
      await syncGmailNow()
      await load()
      setMessage('Sync completed')
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to sync now')
    } finally {
      setWorking(false)
    }
  }, [load])

  const isGoogleUser = useMemo(() => profile?.auth_provider === 'google', [profile])

  return (
    <div className="flex min-h-screen bg-[#090a0c]">
      <Sidebar onLogout={handleLogout} />

      <main className="flex-1 p-6 lg:p-8">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-2xl font-semibold text-[#f5cda8]">Settings</h1>
          <p className="mt-1 text-sm text-[#6b7080]">Manage account and Gmail email sync</p>

          {loading ? (
            <div className="mt-6 h-40 animate-pulse rounded-xl border border-[#1e2028] bg-[#0f1115]" />
          ) : (
            <div className="mt-6 space-y-4">
              {message && (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-900/20 px-4 py-3 text-sm text-emerald-300">
                  {message}
                </div>
              )}
              {error && (
                <div className="rounded-lg border border-red-500/30 bg-red-900/20 px-4 py-3 text-sm text-red-300">
                  {error}
                </div>
              )}

              <section className="rounded-xl border border-[#1e2028] bg-[#0f1115] p-5">
                <h2 className="text-base font-medium text-[#e8e9ec]">Account</h2>
                <div className="mt-3 grid gap-2 text-sm text-[#9a9daa]">
                  <p>Email: <span className="text-[#d7dae0]">{profile?.email || '—'}</span></p>
                  <p>Provider: <span className="text-[#d7dae0] capitalize">{profile?.auth_provider || '—'}</span></p>
                </div>
              </section>

              <section className="rounded-xl border border-[#1e2028] bg-[#0f1115] p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-base font-medium text-[#e8e9ec]">Gmail Sync</h2>
                    <p className="mt-1 text-sm text-[#6b7080]">
                      {gmail.connected
                        ? 'Email sync is active for your account.'
                        : isGoogleUser
                          ? 'Connect Gmail to begin auto transaction extraction.'
                          : 'Connect your Gmail to automatically track expenses.'}
                    </p>
                    <div className="mt-3 space-y-1 text-sm text-[#9a9daa]">
                      <p>Status: <span className={gmail.connected ? 'text-emerald-400' : 'text-amber-400'}>{gmail.connected ? 'Connected' : 'Not Connected'}</span></p>
                      <p>Connected email: <span className="text-[#d7dae0]">{gmail.connected_email || '—'}</span></p>
                      <p>Last sync: <span className="text-[#d7dae0]">{formatDate(gmail.last_sync)}</span></p>
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    {gmail.connected ? (
                      <>
                        <button
                          type="button"
                          onClick={handleSyncNow}
                          disabled={working}
                          className="rounded-md border border-[#2a2d34] px-3 py-2 text-xs text-[#d0d2d7] transition hover:bg-[#1a1c22] disabled:opacity-50"
                        >
                          Sync Now
                        </button>
                        <button
                          type="button"
                          onClick={handleDisconnect}
                          disabled={working}
                          className="rounded-md border border-red-400/40 px-3 py-2 text-xs text-red-300 transition hover:bg-red-900/20 disabled:opacity-50"
                        >
                          Disconnect
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={handleConnect}
                        disabled={working}
                        className="rounded-md bg-[#d39b69] px-4 py-2 text-xs font-medium text-black transition hover:bg-[#c08a58] disabled:opacity-50"
                      >
                        Connect Gmail
                      </button>
                    )}
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default SettingsPage
