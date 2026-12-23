import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  checkOrderRefundEligibility,
  completeManualOrderRefund,
  createManualOrderRefund,
  createOrderRefund,
  deleteOrderRefund,
} from '../../src/services/orderRefunds'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('cancelled order refund eligibility', () => {
  const paidPayMongoTransaction = {
    status: 'paid',
    transaction_type: 'order',
    amount: 125.5,
    currency: 'PHP',
    payment_method: 'gcash',
    payment_intent_id: 'pi_order_payment',
  }

  it('allows a full refund for a cancelled order with one valid paid order transaction', () => {
    expect(checkOrderRefundEligibility(
      { status: 'cancelled' },
      paidPayMongoTransaction,
    )).toEqual({
      eligible: true,
      amountMinor: 12550,
      currency: 'PHP',
      paymentMethod: 'gcash',
      provider: 'paymongo',
    })
  })

  it('rejects transactions that are unpaid or belong to a priority fee', () => {
    expect(checkOrderRefundEligibility(
      { status: 'cancelled' },
      { ...paidPayMongoTransaction, status: 'pending' },
    )).toMatchObject({ eligible: false, code: 'transaction_not_paid' })
    expect(checkOrderRefundEligibility(
      { status: 'cancelled' },
      { ...paidPayMongoTransaction, transaction_type: 'priority_fee' },
    )).toMatchObject({ eligible: false, code: 'unsupported_transaction_type' })
  })

  it('allows a wallet refund without a PayMongo payment reference', () => {
    expect(checkOrderRefundEligibility(
      { status: 'cancelled' },
      { ...paidPayMongoTransaction, payment_method: 'wallet', payment_intent_id: null },
    )).toMatchObject({ eligible: true, provider: 'wallet' })
  })

  it('rejects non-cancelled orders, invalid amounts, and untraceable PayMongo payments', () => {
    expect(checkOrderRefundEligibility(
      { status: 'delivered' },
      paidPayMongoTransaction,
    )).toMatchObject({ eligible: false, code: 'order_not_cancelled' })
    expect(checkOrderRefundEligibility(
      { status: 'cancelled' },
      { ...paidPayMongoTransaction, amount: 0 },
    )).toMatchObject({ eligible: false, code: 'invalid_transaction_amount' })
    expect(checkOrderRefundEligibility(
      { status: 'cancelled' },
      { ...paidPayMongoTransaction, payment_intent_id: null },
    )).toMatchObject({ eligible: false, code: 'payment_reference_missing' })
  })
})

function createRefundRequest(paymentMethod: 'gcash' | 'wallet' = 'gcash') {
  let refund: Record<string, any> | null = null
  const refunds: Record<string, any>[] = []
  const transaction: Record<string, any> = {
    id: 21,
    order: 11,
    status: 'paid',
    transaction_type: 'order',
    amount: 125.5,
    currency: 'PHP',
    payment_method: paymentMethod,
    payment_id: paymentMethod === 'wallet' ? null : 'pay_21',
    payment_intent_id: paymentMethod === 'wallet' ? null : 'pi_21',
  }
  const order = { id: 11, status: 'cancelled', customer: 5 }
  const wallet = { id: 5, balance_minor: 3000, currency: 'PHP' }
  const sessions: Record<string, any> = {}
  let transactionCount = 0

  const payload = {
    find: vi.fn(async ({ collection }: { collection: string }) => {
      if (collection === 'transactions') return { docs: [transaction] }
      if (collection === 'orders') return { docs: [order] }
      if (collection === 'customer-wallets') return { docs: [wallet] }
      if (collection === 'refunds') return { docs: refunds }
      return { docs: [] }
    }),
    findByID: vi.fn(async ({ collection }: { collection: string }) => {
      if (collection === 'transactions') return transaction
      if (collection === 'orders') return order
      if (collection === 'refunds') return refund
      if (collection === 'customer-wallets') return wallet
      throw new Error(`Unexpected collection ${collection}`)
    }),
    create: vi.fn(async ({ collection, data }: { collection: string; data: Record<string, any> }) => {
      if (collection === 'refunds') {
        refund = { id: 77, ...data }
        refunds.push(refund)
        return refund
      }
      if (collection === 'wallet-ledger-entries') return { id: 88, ...data }
      throw new Error(`Unexpected collection ${collection}`)
    }),
    update: vi.fn(async ({ collection, data }: { collection: string; data: Record<string, any> }) => {
      if (collection === 'refunds' && refund) {
        refund = { ...refund, ...data }
        const index = refunds.findIndex((item) => item.id === refund?.id)
        if (index >= 0) refunds[index] = refund
        return refund
      }
      if (collection === 'transactions') {
        Object.assign(transaction, data)
        return transaction
      }
      if (collection === 'customer-wallets') {
        Object.assign(wallet, data)
        return wallet
      }
      throw new Error(`Unexpected collection ${collection}`)
    }),
    delete: vi.fn(async ({ collection, id }: { collection: string; id: number }) => {
      if (collection === 'refunds') {
        const index = refunds.findIndex((item) => item.id === id)
        if (index >= 0) refunds.splice(index, 1)
        if (refund?.id === id) refund = null
        return { id }
      }
      throw new Error(`Unexpected collection ${collection}`)
    }),
    db: {
      beginTransaction: vi.fn(async () => {
        const id = `refund-tx-${++transactionCount}`
        sessions[id] = { db: { execute: vi.fn(async () => ({ rows: [] })) } }
        return id
      }),
      commitTransaction: vi.fn(async () => undefined),
      rollbackTransaction: vi.fn(async () => undefined),
      sessions,
    },
  }
  const req = { payload, transactionID: undefined }
  return { payload, req, transaction, wallet }
}

describe('order refund execution', () => {
  it('creates a PayMongo refund idempotently and marks the transaction refunded only after success', async () => {
    vi.stubEnv('CALSITER_PAYMONGO_SANDBOX', 'true')
    vi.stubEnv('CALSITER_PAYMONGO_SANDBOX_API_KEY', 'sk_test_refund')
    const { payload, req, transaction } = createRefundRequest()
    const fetch = vi.fn(async () => ({
      status: 200,
      json: async () => ({
        data: {
          id: 're_21',
          attributes: { status: 'succeeded', amount: 12550 },
        },
      }),
    }))
    vi.stubGlobal('fetch', fetch)

    const result = await createOrderRefund(req as any, {
      transactionId: 21,
      initiatedBy: 9,
      idempotencyKey: 'refund-test-21',
    })

    expect(result.refund.status).toBe('succeeded')
    expect(result.refund.provider_refund_id).toBe('re_21')
    expect(transaction.status).toBe('refunded')
    expect(fetch).toHaveBeenCalledWith(
      'https://api.paymongo.com/v1/refunds',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'Idempotency-Key': 'refund-test-21' }),
        body: expect.stringContaining('"amount":12550'),
      }),
    )
    expect(payload.db.rollbackTransaction).not.toHaveBeenCalled()
  })

  it('keeps an ambiguous provider timeout in unknown state without marking payment refunded', async () => {
    vi.stubEnv('CALSITER_PAYMONGO_SANDBOX', 'true')
    vi.stubEnv('CALSITER_PAYMONGO_SANDBOX_API_KEY', 'sk_test_refund')
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { req, transaction } = createRefundRequest()
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new Error('network timeout')
    }))

    const result = await createOrderRefund(req as any, {
      transactionId: 21,
      initiatedBy: 9,
      idempotencyKey: 'refund-timeout-21',
    })

    expect(result.refund.status).toBe('unknown')
    expect(result.refund.last_error_code).toBeNull()
    expect(transaction.status).toBe('paid')
  })

  it('credits wallet refunds through the immutable ledger in the same flow', async () => {
    const { payload, req, transaction, wallet } = createRefundRequest('wallet')

    const result = await createOrderRefund(req as any, {
      transactionId: 21,
      initiatedBy: 9,
      idempotencyKey: 'wallet-refund-21',
    })

    expect(result.refund.status).toBe('succeeded')
    expect(transaction.status).toBe('refunded')
    expect(wallet.balance_minor).toBe(15550)
    expect(payload.create).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'wallet-ledger-entries',
      data: expect.objectContaining({
        entry_type: 'refund',
        amount_minor: 12550,
        source_type: 'refund',
        source_id: '77',
      }),
    }))
  })

  it('creates a custom manual refund and marks it refunded only after admin confirmation', async () => {
    const { payload, req, transaction } = createRefundRequest()
    transaction.payment_id = null
    transaction.payment_intent_id = null

    const created = await createManualOrderRefund(req as any, {
      transactionId: 21,
      amountMinor: 5000,
      settlementMethod: 'Bank transfer',
      settlementReference: 'BANK-REF-001',
      reasonNote: 'Refund sent outside Calsiter',
      initiatedBy: 9,
      idempotencyKey: 'manual-refund-21',
    })

    expect(created.refund).toMatchObject({
      provider: 'manual',
      amount_minor: 5000,
      status: 'processing',
      settlement_method: 'Bank transfer',
      settlement_reference: 'BANK-REF-001',
    })
    expect(transaction.status).toBe('paid')

    const completed = await completeManualOrderRefund(req as any, 77, 9)

    expect(completed.refund.status).toBe('succeeded')
    expect(completed.refund.completed_by).toBe(9)
    expect(completed.paymentFullyRefunded).toBe(false)
    expect(transaction.status).toBe('paid')
    expect(payload.update).not.toHaveBeenCalledWith(expect.objectContaining({
      collection: 'transactions',
      data: { status: 'refunded' },
    }))
  })

  it('marks the payment refunded when the manually confirmed amount covers the captured payment', async () => {
    const { payload, req, transaction } = createRefundRequest()
    await createManualOrderRefund(req as any, {
      transactionId: 21,
      amountMinor: 12550,
      settlementMethod: 'Cash',
      initiatedBy: 9,
      idempotencyKey: 'manual-full-refund-21',
    })
    const completed = await completeManualOrderRefund(req as any, 77, 9)

    expect(completed.paymentFullyRefunded).toBe(true)
    expect(transaction.status).toBe('refunded')
    expect(payload.update).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'transactions',
      data: { status: 'refunded' },
    }))
  })

  it('restores a fully refunded transaction to paid when its successful manual refund is deleted', async () => {
    const { payload, req, transaction } = createRefundRequest()
    await createManualOrderRefund(req as any, {
      transactionId: 21,
      amountMinor: 12550,
      settlementMethod: 'Cash',
      initiatedBy: 9,
      idempotencyKey: 'manual-delete-full-21',
    })
    await completeManualOrderRefund(req as any, 77, 9)

    const result = await deleteOrderRefund(req as any, 77)

    expect(result).toMatchObject({
      provider: 'manual',
      status: 'succeeded',
      paymentRestored: true,
    })
    expect(transaction.status).toBe('paid')
    expect(payload.delete).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'refunds',
      id: 77,
      overrideAccess: true,
      req,
    }))
  })

  it('does not restore eligibility when a successful PayMongo refund record is deleted', async () => {
    vi.stubEnv('CALSITER_PAYMONGO_SANDBOX', 'true')
    vi.stubEnv('CALSITER_PAYMONGO_SANDBOX_API_KEY', 'sk_test_refund')
    const { req, transaction } = createRefundRequest()
    vi.stubGlobal('fetch', vi.fn(async () => ({
      status: 200,
      json: async () => ({
        data: { id: 're_delete_21', attributes: { status: 'succeeded', amount: 12550 } },
      }),
    })))
    await createOrderRefund(req as any, {
      transactionId: 21,
      initiatedBy: 9,
      idempotencyKey: 'paymongo-delete-full-21',
    })

    const result = await deleteOrderRefund(req as any, 77)

    expect(result).toMatchObject({
      provider: 'paymongo',
      status: 'succeeded',
      paymentRestored: false,
    })
    expect(transaction.status).toBe('refunded')
  })

  it('rejects a manual refund larger than the remaining captured payment', async () => {
    const { payload, req } = createRefundRequest()
    await expect(createManualOrderRefund(req as any, {
      transactionId: 21,
      amountMinor: 12551,
      settlementMethod: 'Bank transfer',
      initiatedBy: 9,
      idempotencyKey: 'manual-over-refund-21',
    })).rejects.toMatchObject({ code: 'refund_amount_exceeds_remaining' })
    expect(payload.create).not.toHaveBeenCalled()
  })
})
