import { useState } from 'react'
import { connectGmail } from '../../api/gmailApi'

const GmailConnectScreen = ({ returnTo = '/settings' }) => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleConnect = async () => {
    try {
      setLoading(true)
      setError('')
      const res = await connectGmail(returnTo)
      const url = res?.data?.url
      if (!url) throw new Error('Gmail URL not received')
      window.location.href = url
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Unable to start Gmail connection')
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#090a0c] p-6">
      <div className="w-full max-w-md rounded-xl border border-[#1e2028] bg-[#0f1115] p-7 text-center">
        <h1 className="text-2xl font-semibold text-[#f5cda8]">Connect your Gmail</h1>
        <p className="mt-3 text-sm text-[#9a9daa]">
          SpendFlow securely reads your bank emails to track expenses automatically.
        </p>

        {error && (
          <div className="mt-4 rounded-md border border-red-500/30 bg-red-900/20 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleConnect}
          disabled={loading}
          className="mt-6 rounded-md bg-[#d39b69] px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-[#e0ac7d] disabled:opacity-50"
        >
          {loading ? 'Connecting...' : 'Connect Gmail'}
        </button>
      </div>
    </div>
  )
}

export default GmailConnectScreen
