import { memo } from 'react'
import { getTransactionIcon } from '../../lib/transactionIcons'

const TransactionIcon = memo(({ category, payee, className = '' }) => {
  const icon = getTransactionIcon(payee || category)
  return (
    <div
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#23262d] bg-[#15171d] text-lg ${className}`}
    >
      {icon}
    </div>
  )
})

export default TransactionIcon
