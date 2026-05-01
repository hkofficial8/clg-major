const AuthGoogleButton = ({ loading, onClick, label = 'Continue with Google' }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="w-full rounded-sm border border-[#2b2d34] bg-[#17191f] px-4 py-3 text-sm font-medium text-[#e5e7ea] transition hover:bg-[#1d2027] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? 'Redirecting...' : label}
    </button>
  )
}

export default AuthGoogleButton
