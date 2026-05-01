const ICON_MAP = {
  food: '🍔',
  'food & drinks': '🍔',
  dining: '🍔',
  restaurant: '🍔',
  groceries: '🛒',
  grocery: '🛒',
  uber: '🚕',
  transport: '🚕',
  transportation: '🚕',
  taxi: '🚕',
  travel: '✈️',
  amazon: '🛒',
  shopping: '🛒',
  online: '🛒',
  salary: '💰',
  income: '💰',
  freelance: '💰',
  bills: '📄',
  utilities: '📄',
  electricity: '📄',
  rent: '🏠',
  housing: '🏠',
  entertainment: '🎬',
  subscription: '📱',
  health: '🏥',
  medical: '🏥',
  education: '📚',
  investment: '📈',
  insurance: '🛡️',
  gift: '🎁',
  refund: '↩️',
  cashback: '💸',
  transfer: '🔄',
  'self transfer': '🔄',
  pocket: '👛',
  'pocket money': '👛',
  misc: '💳',
  other: '💳',
}

export function getTransactionIcon(categoryOrPayee = '') {
  const key = categoryOrPayee.toLowerCase().trim()
  if (ICON_MAP[key]) return ICON_MAP[key]

  for (const [pattern, icon] of Object.entries(ICON_MAP)) {
    if (key.includes(pattern)) return icon
  }
  return '💳'
}
