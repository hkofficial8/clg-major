const AuthSubmitButton = ({ loading, idleText, loadingText }) => {
  return (
    <button
      type="submit"
      disabled={loading}
      className="w-full rounded-sm border border-[#d39b69] bg-[#d39b69] px-4 py-3 text-sm font-semibold uppercase tracking-[0.12em] text-black transition hover:bg-[#e0ac7d] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? loadingText : idleText}
    </button>
  )
}

export default AuthSubmitButton
