const styles = {
  error: 'border-red-500/40 bg-red-900/20 text-red-200',
  success: 'border-[#d39b69]/40 bg-[#d39b69]/10 text-[#f7d8ba]',
}

const AuthMessage = ({ type = 'error', children }) => {
  if (!children) return null

  return (
    <div className={`mb-4 rounded-xl border px-4 py-3 text-sm ${styles[type]}`}>
      {children}
    </div>
  )
}

export default AuthMessage
