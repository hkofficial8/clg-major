const ACCESS_TOKEN_KEY = 'spendflow.access_token'
const REFRESH_TOKEN_KEY = 'spendflow.refresh_token'
const EXPIRES_AT_KEY = 'spendflow.expires_at'

export const setSession = (session) => {
  if (!session?.access_token) return

  localStorage.setItem(ACCESS_TOKEN_KEY, session.access_token)

  if (session.refresh_token) {
    localStorage.setItem(REFRESH_TOKEN_KEY, session.refresh_token)
  }

  if (session.expires_at) {
    localStorage.setItem(EXPIRES_AT_KEY, String(session.expires_at))
  }
}

export const getAccessToken = () => localStorage.getItem(ACCESS_TOKEN_KEY)

export const getRefreshToken = () => localStorage.getItem(REFRESH_TOKEN_KEY)

export const getExpiresAt = () => localStorage.getItem(EXPIRES_AT_KEY)

export const clearSession = () => {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(EXPIRES_AT_KEY)
}

export const hasSession = () => Boolean(getAccessToken())
