export type PriorityFeeTransaction = {
  id: number
  transaction_type?: string | null
  amount?: number | string | null
  currency?: string | null
  payment_method?: string | null
  status?: string | null
  priority_fee_fulfillment_status?: string | null
  priority_fee_total?: number | string | null
  paid_at?: string | null
  createdAt?: string | null
}

export function buildPriorityFeeHistory(transactions: readonly PriorityFeeTransaction[]) {
  const priorityFeeHistory = transactions
    .filter((transaction) => transaction.transaction_type === 'priority_fee')
    .map((transaction) => ({
      id: transaction.id,
      amount: Number(transaction.amount) || 0,
      currency: transaction.currency || 'PHP',
      paymentMethod: transaction.payment_method || null,
      status: transaction.status || 'pending',
      fulfillmentStatus: transaction.priority_fee_fulfillment_status || null,
      priorityFeeTotal: transaction.priority_fee_total == null
        ? null
        : Number(transaction.priority_fee_total),
      paidAt: transaction.paid_at || null,
      createdAt: transaction.createdAt || '',
    }))

  const priorityFeeAddedTotal = priorityFeeHistory
    .filter((payment) => payment.status === 'paid' && payment.fulfillmentStatus === 'applied')
    .reduce((total, payment) => total + payment.amount, 0)

  return { priorityFeeHistory, priorityFeeAddedTotal }
}
