export function getBillDisplayStatus(bill) {
  if (!bill) return 'upcoming'
  if (bill.status === 'paused' || bill.status === 'stopped') return 'inactive'
  if (bill.is_overdue) return 'overdue'
  if (bill.last_paid_date) {
    const today = new Date().toISOString().split('T')[0]
    if (bill.next_due_date && bill.next_due_date > today) return 'paid'
  }
  return 'upcoming'
}

export function getKpiMetrics(bills = []) {
  const activeBills = bills.filter((bill) => bill.status === 'active')
  const upcomingAmount = activeBills.reduce((sum, bill) => {
    const status = getBillDisplayStatus(bill)
    if (status !== 'upcoming') return sum
    return sum + (parseFloat(bill.amount) || 0)
  }, 0)

  const overdueAmount = activeBills.reduce((sum, bill) => {
    const status = getBillDisplayStatus(bill)
    if (status !== 'overdue') return sum
    return sum + (parseFloat(bill.amount) || 0)
  }, 0)

  return {
    activeCount: activeBills.length,
    upcomingAmount,
    overdueAmount,
  }
}
