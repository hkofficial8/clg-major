const DEFAULT_REMINDER_DAYS = 3

function toIsoDate(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function shiftDate(baseDate, deltaDays) {
  const d = new Date(baseDate)
  d.setDate(d.getDate() + deltaDays)
  return toIsoDate(d)
}

function advanceDate(dateStr, frequency) {
  const d = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(d.getTime())) return dateStr
  switch (frequency) {
    case 'weekly':
      d.setDate(d.getDate() + 7)
      break
    case 'yearly':
      d.setFullYear(d.getFullYear() + 1)
      break
    default:
      d.setMonth(d.getMonth() + 1)
      break
  }
  return toIsoDate(d)
}

function withOverdueFlag(bill) {
  const today = toIsoDate(new Date())
  return {
    ...bill,
    is_overdue: bill.status === 'active' && bill.next_due_date < today,
  }
}

/** Normalise POST /bills response (standard envelope or rare flattened shapes). */
function extractBillFromCreateEnvelope(envelope) {
  if (!envelope || typeof envelope !== 'object') return null
  if (envelope.success === false) return null
  const inner = envelope.data
  if (inner && typeof inner === 'object' && inner.bill) return inner.bill
  if (
    inner &&
    typeof inner === 'object' &&
    inner.id &&
    inner.name != null &&
    (inner.next_due_date != null || inner.due_date != null)
  ) {
    return inner
  }
  if (envelope.bill) return envelope.bill
  return null
}

function createAdminFixtures() {
  const today = new Date()
  const upcomingDate = shiftDate(today, 5)
  const overdueDate = shiftDate(today, -4)
  const paidNextDate = shiftDate(today, 22)
  const paidDate = shiftDate(today, -8)

  const bills = [
    {
      id: 'admin-bill-1',
      name: 'Netflix Premium',
      merchant_name: 'Netflix',
      amount_type: 'fixed',
      amount: 1499,
      frequency: 'monthly',
      due_date: upcomingDate,
      next_due_date: upcomingDate,
      last_paid_date: null,
      reminder_days_before: 3,
      auto_detect: true,
      icon: '▶️',
      status: 'active',
      tag: 'Entertainment',
      category_label: 'Entertainment & Digital Media',
    },
    {
      id: 'admin-bill-2',
      name: 'Estate Management - Rent',
      merchant_name: 'Landlord',
      amount_type: 'fixed',
      amount: 85000,
      frequency: 'monthly',
      due_date: overdueDate,
      next_due_date: overdueDate,
      last_paid_date: null,
      reminder_days_before: 5,
      auto_detect: false,
      icon: '🏠',
      status: 'active',
      tag: 'Housing',
      category_label: 'Housing & Real Estate',
    },
    {
      id: 'admin-bill-3',
      name: 'Tata Power Company',
      merchant_name: 'Tata Power',
      amount_type: 'fixed',
      amount: 4200,
      frequency: 'monthly',
      due_date: upcomingDate,
      next_due_date: shiftDate(today, 9),
      last_paid_date: null,
      reminder_days_before: 3,
      auto_detect: true,
      icon: '⚡',
      status: 'active',
      tag: 'Utilities',
      category_label: 'Utilities & Maintenance',
    },
    {
      id: 'admin-bill-4',
      name: 'HDFC Ergo Health',
      merchant_name: 'HDFC',
      amount_type: 'fixed',
      amount: 22800,
      frequency: 'monthly',
      due_date: paidDate,
      next_due_date: paidNextDate,
      last_paid_date: paidDate,
      reminder_days_before: 3,
      auto_detect: true,
      icon: '🛡️',
      status: 'active',
      tag: 'Insurance',
      category_label: 'Security & Insurance',
    },
  ]

  const logsByBillId = {
    'admin-bill-1': [{ id: 'admin-log-11', status: 'upcoming', date: upcomingDate, amount: 1499 }],
    'admin-bill-2': [{ id: 'admin-log-21', status: 'overdue', date: overdueDate, amount: 85000 }],
    'admin-bill-3': [{ id: 'admin-log-31', status: 'upcoming', date: shiftDate(today, 9), amount: 4200 }],
    'admin-bill-4': [{ id: 'admin-log-41', status: 'paid', date: paidDate, amount: 22800 }],
  }

  return { bills, logsByBillId }
}

export {
  DEFAULT_REMINDER_DAYS,
  toIsoDate,
  advanceDate,
  withOverdueFlag,
  extractBillFromCreateEnvelope,
  createAdminFixtures,
}
