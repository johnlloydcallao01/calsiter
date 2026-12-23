import type { Payload } from 'payload'

export const ORDER_PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded'] as const
export type OrderPaymentStatus = (typeof ORDER_PAYMENT_STATUSES)[number]

export class OrderPaymentStatusError extends Error {
  constructor(message: string, readonly status: number = 409) {
    super(message)
    this.name = 'OrderPaymentStatusError'
  }
}

type PaymentTransaction = {
  id: number | string
  amount?: unknown
  status?: unknown
  transaction_type?: unknown
}

export async function setOrderPaymentStatus(
  payload: Payload,
  orderId: number | string,
  nextStatus: OrderPaymentStatus,
) {
  const result = await payload.find({
    collection: 'transactions',
    where: { order: { equals: orderId } },
    sort: '-createdAt',
    limit: 1000,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  const transactions = (result.docs as unknown as PaymentTransaction[])
    .filter((transaction) => transaction.transaction_type !== 'priority_fee')
  const paidTransactions = transactions.filter((transaction) => transaction.status === 'paid')
  const latestStatus = typeof transactions[0]?.status === 'string'
    ? transactions[0].status.toLowerCase()
    : 'unpaid'
  const currentStatus = paidTransactions.length ? 'paid' : latestStatus

  if (currentStatus === nextStatus) return

  if (nextStatus === 'refunded') {
    if (paidTransactions.length !== 1 || transactions[0]?.id !== paidTransactions[0]?.id) {
      throw new OrderPaymentStatusError(
        'Refunded can only be set for one current successful payment. Use the Refunds page for payment history or multiple successful payments.',
      )
    }
    const target = paidTransactions[0]
    const refundResult = await payload.find({
      collection: 'refunds',
      where: {
        and: [
          { transaction: { equals: target.id } },
          { status: { equals: 'succeeded' } },
        ],
      },
      limit: 1000,
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
    const successfulRefundMinor = (refundResult.docs as unknown as Array<{ amount_minor?: unknown }>)
      .reduce((total, refund) => total + (Number(refund.amount_minor) || 0), 0)
    const transactionMinor = Math.round(Number(target.amount) * 100)
    if (!Number.isSafeInteger(transactionMinor) || transactionMinor <= 0 || successfulRefundMinor < transactionMinor) {
      throw new OrderPaymentStatusError(
        'Record and confirm a full refund in the Refunds workflow before marking this payment refunded.',
      )
    }
  } else if (currentStatus === 'paid') {
    throw new OrderPaymentStatusError(
      'This order has a successful payment. Use the Refunds page instead of changing it back to an unpaid or failed status.',
    )
  } else if (currentStatus === 'refunded') {
    throw new OrderPaymentStatusError(
      'A refunded payment cannot be changed here. Restore it through the Refunds workflow if appropriate.',
    )
  }

  const target = nextStatus === 'refunded'
    ? paidTransactions[0]
    : transactions.find((transaction) => transaction.status !== 'refunded')

  if (target) {
    await payload.update({
      collection: 'transactions',
      id: target.id as number,
      data: {
        status: nextStatus,
        ...(nextStatus === 'paid' ? { paid_at: new Date().toISOString() } : {}),
      } as never,
      overrideAccess: true,
    })
    return
  }

  if (nextStatus === 'refunded') {
    throw new OrderPaymentStatusError('An order without a successful payment cannot be marked refunded.')
  }

  let order: { total?: unknown }
  try {
    order = await payload.findByID({
      collection: 'orders',
      id: orderId as number,
      depth: 0,
      overrideAccess: true,
    }) as unknown as { total?: unknown }
  } catch {
    throw new OrderPaymentStatusError('Order not found.', 404)
  }
  const amount = Number(order.total)
  if (!Number.isFinite(amount) || amount < 0) {
    throw new OrderPaymentStatusError('The order total is invalid; its payment status cannot be set.', 400)
  }

  await payload.create({
    collection: 'transactions',
    data: {
      order: orderId,
      amount,
      currency: 'PHP',
      payment_method: 'manual',
      transaction_type: 'order',
      status: nextStatus,
      ...(nextStatus === 'paid' ? { paid_at: new Date().toISOString() } : {}),
    } as never,
    overrideAccess: true,
  })
}
