/** @param {number | null | undefined} n */
export function formatInr(n, opts = {}) {
  const num = Number(n)
  if (!Number.isFinite(num)) return '₹0'
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 0, ...opts })}`
}
