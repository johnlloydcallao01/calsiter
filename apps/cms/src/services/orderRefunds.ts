import crypto from 'node:crypto'
import type { Payload, PayloadRequest, Where } from 'payload'
import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { sql } from 'drizzle-orm'
import { CouponService } from './CouponService'
import { creditWalletRefund } from './customerWallet'
import { amountInMinorUnits, getPayMongoSecretKey, retrievePayMongoIntent } from './paymongoIntent'
import { bustRefundsCache } from '../utils/dashboardCache'

type RefundDoc = Record<string, any> & {
  id: number | string
  transaction: number | string | { id: number | string }
  provider: 'paymongo' | 'wallet' | 'manual'
  amount_minor: number
  currency: string
  status: 'processing' | 'unknown' | 'succeeded' | 'failed'
  idempotency_key: string
  provider_refund_id?: string | null
  settlement_method?: string | null
  settlement_reference?: string | null
  completed_by?: number | string | { id: number | string } | null
}

type TransactionDoc = Record<string, any> & {
  id: number | string
  order: number | string | { id: number | string }
  status: string
  transaction_type?: string | null
  amount: number
  currency: string
  payment_method?: string | null
  payment_intent_id?: string | null
  payment_id?: string | null
}

type OrderDoc = Record<string, any> & {
  id: number | string
  status: string
  customer: number | string | { id: number | string }
}

type RefundRequestInput = {
  transactionId: number
  reasonNote?: string | null
  initiatedBy: number
  idempotencyKey: string
}

type ManualRefundRequestInput = RefundRequestInput & {
  amountMinor: number
  settlementMethod: string
  settlementReference?: string | null
}

type EligibilityResult =
  | { eligible: true; amountMinor: number; currency: string; paymentMethod: string; provider: 'paymongo' | 'wallet' }
  | { eligible: false; code: string; message: string }

export class RefundOperationError extends Error {
  statusCode: number
  code: string

  constructor(message: string, statusCode: number, code: string) {
    super(message)
    this.name = 'RefundOperationError'
    this.statusCode = statusCode
    this.code = code
  }
}

function invalidateRefundsCache(): void {
  void bustRefundsCache().catch((error) =>
    console.error('[refunds] cache invalidation failed:', error),
  )
}

function relationId(value: unknown): number | null {
  const raw = value && typeof value === 'object' && 'id' in value
    ? (value as { id?: unknown }).id
    : value
  const id = Number(raw)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export function checkOrderRefundEligibility(
  order: unknown,
  transaction: unknown,
  options: { allowManualWithoutPaymentReference?: boolean } = {},
): EligibilityResult {
  const orderDoc = isRecord(order) ? order : {}
  const transactionDoc = isRecord(transaction) ? transaction : {}
  if (String(orderDoc.status || '').toLowerCase() !== 'cancelled') {
    return { eligible: false, code: 'order_not_cancelled', message: 'Only cancelled orders are eligible for refunds.' }
  }
  if (String(transactionDoc.status || '').toLowerCase() !== 'paid') {
    return { eligible: false, code: 'transaction_not_paid', message: 'The order payment transaction must be confirmed as paid.' }
  }
  if (String(transactionDoc.transaction_type || 'order') !== 'order') {
    return {
      eligible: false,
      code: 'unsupported_transaction_type',
      message: 'Only normal order-payment transactions can be refunded here.',
    }
  }
  const amountMinor = amountInMinorUnits(transactionDoc.amount)
  if (!amountMinor || amountMinor <= 0) {
    return { eligible: false, code: 'invalid_transaction_amount', message: 'The captured transaction amount is invalid.' }
  }
  const currency = String(transactionDoc.currency || 'PHP').toUpperCase()
  if (currency !== 'PHP') {
    return { eligible: false, code: 'unsupported_currency', message: 'Order refunds currently support PHP only.' }
  }
  const paymentMethod = String(transactionDoc.payment_method || '').toLowerCase()
  const provider = paymentMethod === 'wallet' ? 'wallet' : 'paymongo'
  if (
    provider === 'paymongo'
    && !options.allowManualWithoutPaymentReference
    && !transactionDoc.payment_id
    && !transactionDoc.payment_intent_id
  ) {
    return {
      eligible: false,
      code: 'payment_reference_missing',
      message: 'The paid transaction has no PayMongo payment reference.',
    }
  }
  return { eligible: true, amountMinor, currency, paymentMethod: paymentMethod || 'unknown', provider }
}

function isRecord(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === 'object'
}

function providerStatusToLocal(status: unknown, eventType?: string): RefundDoc['status'] | null {
  const value = String(status || '').toLowerCase()
  const event = String(eventType || '').toLowerCase()
  if (['succeeded', 'success', 'completed'].includes(value) || event.includes('succeeded')) return 'succeeded'
  if (['failed', 'canceled', 'cancelled'].includes(value) || event.includes('failed')) return 'failed'
  if (['pending', 'processing', 'queued'].includes(value)) return 'processing'
  return null
}

function getProviderError(body: Record<string, any>): { code: string | null; message: string | null } {
  const firstError = Array.isArray(body.errors) ? body.errors[0] : null
  return {
    code: typeof firstError?.code === 'string' ? firstError.code.slice(0, 200) : null,
    message: typeof firstError?.detail === 'string' ? firstError.detail.slice(0, 2000) : null,
  }
}

async function reverseCouponsForRefund(payload: Payload, refund: RefundDoc) {
  const transactionId = relationId(refund.transaction)
  if (!transactionId) return
  const transaction = await payload.findByID({
    collection: 'transactions',
    id: transactionId,
    depth: 0,
    overrideAccess: true,
  }) as unknown as TransactionDoc
  const orderId = relationId(transaction.order)
  if (orderId) await new CouponService(payload).reverseForOrder(orderId, 'refunded')
}

async function lockRow(req: PayloadRequest, tableName: 'transactions' | 'refunds', id: number | string) {
  if (!req.transactionID) {
    throw new Error('A database transaction is required for refund state changes.')
  }
  const adapter = req.payload.db as typeof req.payload.db & PostgresAdapter
  const session = adapter.sessions[String(await req.transactionID)]
  if (!session) throw new Error('The refund database transaction is unavailable.')
  await session.db.execute(
    sql`SELECT id FROM ${sql.raw(tableName)} WHERE id = ${id} FOR UPDATE` as never,
  )
}

async function withTransaction<T>(req: PayloadRequest, run: () => Promise<T>): Promise<T> {
  const transactionID = await req.payload.db.beginTransaction()
  if (!transactionID) {
    throw new RefundOperationError('Refund persistence is unavailable.', 503, 'database_unavailable')
  }
  req.transactionID = transactionID
  try {
    const result = await run()
    await req.payload.db.commitTransaction(transactionID)
    return result
  } catch (error) {
    await req.payload.db.rollbackTransaction(transactionID)
    throw error
  } finally {
    req.transactionID = undefined
  }
}

export async function deleteOrderRefund(
  req: PayloadRequest,
  refundId: number,
): Promise<{ provider: RefundDoc['provider']; status: RefundDoc['status']; paymentRestored: boolean }> {
  if (!Number.isSafeInteger(refundId) || refundId <= 0) {
    throw new RefundOperationError('Refund ID must be a positive integer.', 400, 'invalid_refund_id')
  }

  const initialResult = await req.payload.find({
    collection: 'refunds',
    where: { id: { equals: refundId } },
    limit: 1,
    pagination: false,
    depth: 0,
    overrideAccess: true,
    req,
  })
  const initial = initialResult.docs[0] as unknown as RefundDoc | undefined
  if (!initial) throw new RefundOperationError('Refund not found.', 404, 'refund_not_found')
  const initialTransactionId = relationId(initial.transaction)

  const result = await withTransaction(req, async () => {
    if (initialTransactionId) await lockRow(req, 'transactions', initialTransactionId)
    await lockRow(req, 'refunds', refundId)

    const currentResult = await req.payload.find({
      collection: 'refunds',
      where: { id: { equals: refundId } },
      limit: 1,
      pagination: false,
      depth: 0,
      overrideAccess: true,
      req,
    })
    const refund = currentResult.docs[0] as unknown as RefundDoc | undefined
    if (!refund) throw new RefundOperationError('Refund not found.', 404, 'refund_not_found')

    const transactionId = relationId(refund.transaction)
    if (transactionId !== initialTransactionId) {
      throw new RefundOperationError('The refund transaction changed while deleting the record.', 409, 'refund_changed')
    }

    let transaction: TransactionDoc | null = null
    if (refund.provider === 'manual' && refund.status === 'succeeded') {
      if (!transactionId) {
        throw new RefundOperationError('Refund has no valid payment transaction.', 409, 'transaction_missing')
      }
      transaction = await req.payload.findByID({
        collection: 'transactions',
        id: transactionId,
        depth: 0,
        overrideAccess: true,
        req,
      }) as unknown as TransactionDoc
    }

    await req.payload.delete({
      collection: 'refunds',
      id: refundId,
      overrideAccess: true,
      req,
    })

    let paymentRestored = false
    if (transaction?.status === 'refunded' && transactionId) {
      const remainingRefunds = await req.payload.find({
        collection: 'refunds',
        where: { transaction: { equals: transactionId } },
        limit: 100,
        pagination: false,
        depth: 0,
        overrideAccess: true,
        req,
      })
      const succeededAmount = (remainingRefunds.docs as unknown as RefundDoc[])
        .filter((refund) => refund.status === 'succeeded')
        .reduce((sum, refund) => sum + Number(refund.amount_minor), 0)
      const originalAmount = amountInMinorUnits(transaction.amount)

      if (
        originalAmount !== null
        && originalAmount > 0
        && Number.isSafeInteger(succeededAmount)
        && succeededAmount < originalAmount
      ) {
        await req.payload.update({
          collection: 'transactions',
          id: transactionId,
          data: { status: 'paid' } as never,
          overrideAccess: true,
          req,
        })
        paymentRestored = true
      }
    }

    return { provider: refund.provider, status: refund.status, paymentRestored }
  })

  invalidateRefundsCache()
  return result
}

async function updateRefund(
  payload: Payload,
  refund: RefundDoc,
  data: Record<string, unknown>,
  req?: PayloadRequest,
) {
  return payload.update({
    collection: 'refunds',
    id: refund.id as number,
    data: data as never,
    depth: 0,
    overrideAccess: true,
    ...(req ? { req } : {}),
  }) as Promise<RefundDoc>
}

async function markRefundSucceeded(
  req: PayloadRequest,
  refund: RefundDoc,
  providerRefundId: string | null,
  providerStatus: string | null,
) {
  await lockRow(req, 'transactions', relationId(refund.transaction) || 0)
  await lockRow(req, 'refunds', refund.id)
  const current = await req.payload.findByID({
    collection: 'refunds',
    id: refund.id as number,
    depth: 0,
    overrideAccess: true,
    req,
  }) as unknown as RefundDoc
  if (current.status === 'succeeded') return current

  const transactionId = relationId(current.transaction)
  if (!transactionId) throw new Error('Refund has no valid payment transaction.')
  const transaction = await req.payload.findByID({
    collection: 'transactions',
    id: transactionId,
    depth: 0,
    overrideAccess: true,
    req,
  }) as unknown as TransactionDoc

  const updatedRefund = await updateRefund(req.payload, current, {
    status: 'succeeded',
    ...(providerRefundId ? { provider_refund_id: providerRefundId } : {}),
    ...(providerStatus ? { provider_status: providerStatus } : {}),
    completed_at: new Date().toISOString(),
    last_error: null,
    last_error_code: null,
  }, req)
  await req.payload.update({
    collection: 'transactions',
    id: transaction.id as number,
    data: {
      status: 'refunded',
      ...(providerRefundId ? { refund_id: providerRefundId } : {}),
    } as never,
    overrideAccess: true,
    req,
  })
  return updatedRefund
}

async function finishPayMongoResponse(
  req: PayloadRequest,
  refund: RefundDoc,
  httpStatus: number,
  body: Record<string, any>,
) {
  const providerRefundId = String(body?.data?.id || '')
  const attributes = isRecord(body?.data?.attributes) ? body.data.attributes : {}
  const providerStatus = String(attributes.status || '').toLowerCase() || null
  const reportedAmount = Number(attributes.amount)
  const providerState = providerStatusToLocal(providerStatus)
  const amountMatches = !Number.isFinite(reportedAmount) || reportedAmount === refund.amount_minor

  if (httpStatus >= 200 && httpStatus < 300 && providerRefundId && amountMatches && providerState === 'succeeded') {
    const completed = await withTransaction(req, () =>
      markRefundSucceeded(req, refund, providerRefundId, providerStatus),
    )
    return completed
  }

  const providerError = getProviderError(body)
  const state: RefundDoc['status'] = !amountMatches
    ? 'unknown'
    : httpStatus >= 200 && httpStatus < 300
      ? providerState || 'unknown'
      : httpStatus === 0 || httpStatus >= 500
        ? 'unknown'
        : 'failed'
  const failureMessage = !amountMatches
    ? 'PayMongo returned a refund amount that does not match the requested full refund.'
    : providerError.message || (providerState === 'failed'
      ? 'PayMongo reported that the refund failed.'
      : httpStatus === 0
        ? 'The PayMongo refund outcome could not be confirmed.'
        : `PayMongo returned HTTP ${httpStatus}.`)

  return withTransaction(req, async () => {
    await lockRow(req, 'refunds', refund.id)
    const current = await req.payload.findByID({
      collection: 'refunds',
      id: refund.id as number,
      depth: 0,
      overrideAccess: true,
      req,
    }) as unknown as RefundDoc
    if (current.status === 'succeeded') return current
    return updateRefund(req.payload, current, {
      status: state,
      ...(providerRefundId ? { provider_refund_id: providerRefundId } : {}),
      provider_status: providerStatus,
      last_error_code: providerError.code || (!amountMatches ? 'refund_amount_mismatch' : null),
      last_error: failureMessage,
    }, req)
  })
}

async function submitPayMongoRefund(req: PayloadRequest, refundId: number | string): Promise<RefundDoc> {
  const refund = await req.payload.findByID({
    collection: 'refunds',
    id: refundId as number,
    depth: 0,
    overrideAccess: true,
  }) as unknown as RefundDoc
  if (refund.provider !== 'paymongo') {
    throw new RefundOperationError('Only PayMongo refunds can be submitted to the payment provider.', 409, 'wrong_provider')
  }
  if (refund.status === 'succeeded') return refund

  const secretKey = getPayMongoSecretKey()
  if (!secretKey) {
    return withTransaction(req, async () => {
      await lockRow(req, 'refunds', refund.id)
      const current = await req.payload.findByID({
        collection: 'refunds',
        id: refund.id as number,
        depth: 0,
        overrideAccess: true,
        req,
      }) as unknown as RefundDoc
      if (current.status === 'succeeded') return current
      return updateRefund(req.payload, current, {
        status: 'failed',
        last_error_code: 'paymongo_key_missing',
        last_error: 'PayMongo API key is not configured.',
      }, req)
    })
  }

  const transactionId = relationId(refund.transaction)
  if (!transactionId) throw new Error('Refund has no valid payment transaction.')
  const transaction = await req.payload.findByID({
    collection: 'transactions',
    id: transactionId,
    depth: 0,
    overrideAccess: true,
  }) as unknown as TransactionDoc

  let paymentId = String(refund.provider_payment_id || transaction.payment_id || '')
  if (!paymentId && transaction.payment_intent_id) {
    try {
      const intent = await retrievePayMongoIntent(transaction.payment_intent_id, secretKey)
      paymentId = String(intent?.attributes?.payments?.data?.[0]?.id || '')
    } catch (error) {
      console.error(`[refunds] PayMongo payment lookup failed for refund ${refund.id}:`, error)
      return withTransaction(req, async () => {
        await lockRow(req, 'refunds', refund.id)
        const current = await req.payload.findByID({
          collection: 'refunds',
          id: refund.id as number,
          depth: 0,
          overrideAccess: true,
          req,
        }) as unknown as RefundDoc
        if (current.status === 'succeeded') return current
        return updateRefund(req.payload, current, {
          status: 'failed',
          last_error_code: 'payment_lookup_failed',
          last_error: 'PayMongo could not resolve the captured payment for this refund.',
        }, req)
      })
    }
  }
  if (!paymentId) {
    return withTransaction(req, async () => {
      await lockRow(req, 'refunds', refund.id)
      const current = await req.payload.findByID({
        collection: 'refunds',
        id: refund.id as number,
        depth: 0,
        overrideAccess: true,
        req,
      }) as unknown as RefundDoc
      if (current.status === 'succeeded') return current
      return updateRefund(req.payload, current, {
        status: 'failed',
        last_error_code: 'payment_id_missing',
        last_error: 'A PayMongo payment ID could not be resolved for this paid transaction.',
      }, req)
    })
  }

  const attempt = await withTransaction(req, async () => {
    await lockRow(req, 'refunds', refund.id)
    const current = await req.payload.findByID({
      collection: 'refunds',
      id: refund.id as number,
      depth: 0,
      overrideAccess: true,
      req,
    }) as unknown as RefundDoc
    if (current.status === 'succeeded') return current
    const next = await updateRefund(req.payload, current, {
      status: 'processing',
      provider_payment_id: paymentId,
      attempt_count: Number(current.attempt_count || 0) + 1,
      last_attempt_at: new Date().toISOString(),
      last_error_code: null,
      last_error: null,
    }, req)
    return next
  })
  if (attempt.status === 'succeeded') return attempt

  if (refund.provider_refund_id) {
    let response: Response
    try {
      response = await fetch(
        `https://api.paymongo.com/v1/refunds/${encodeURIComponent(refund.provider_refund_id)}`,
        {
          headers: { Authorization: `Basic ${Buffer.from(`${secretKey}:`).toString('base64')}` },
          signal: AbortSignal.timeout(12_000),
        },
      )
    } catch (error) {
      console.error(`[refunds] PayMongo reconciliation request failed for refund ${refund.id}:`, error)
      return finishPayMongoResponse(req, refund, 0, {})
    }
    const body = await response.json().catch(() => ({}))
    return finishPayMongoResponse(req, refund, response.status, body)
  }

  let response: Response
  try {
    response = await fetch('https://api.paymongo.com/v1/refunds', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${Buffer.from(`${secretKey}:`).toString('base64')}`,
        'Idempotency-Key': refund.idempotency_key,
      },
      body: JSON.stringify({
        data: {
          attributes: {
            amount: refund.amount_minor,
            payment_id: paymentId,
            reason: 'others',
            notes: `Cancelled order #${relationId(transaction.order)} refund.`,
          },
        },
      }),
      signal: AbortSignal.timeout(12_000),
    })
  } catch (error) {
    console.error(`[refunds] PayMongo request outcome is unknown for refund ${refund.id}:`, error)
    return finishPayMongoResponse(req, refund, 0, {})
  }
  const body = await response.json().catch(() => ({}))
  return finishPayMongoResponse(req, refund, response.status, body)
}

export async function createOrderRefund(
  req: PayloadRequest,
  input: RefundRequestInput,
): Promise<{ refund: RefundDoc; alreadyExists: boolean }> {
  if (!Number.isSafeInteger(input.transactionId) || input.transactionId <= 0) {
    throw new RefundOperationError('transactionId must be a positive integer.', 400, 'invalid_transaction_id')
  }
  if (!Number.isSafeInteger(input.initiatedBy) || input.initiatedBy <= 0) {
    throw new RefundOperationError('A valid admin identity is required.', 401, 'admin_required')
  }
  if (!/^[A-Za-z0-9._:-]{1,200}$/.test(input.idempotencyKey)) {
    throw new RefundOperationError('Idempotency-Key must be 1-200 safe characters.', 400, 'invalid_idempotency_key')
  }
  const reasonNote = input.reasonNote?.trim() || null
  if (reasonNote && reasonNote.length > 1000) {
    throw new RefundOperationError('reasonNote must be 1000 characters or fewer.', 400, 'reason_too_long')
  }

  const creation = await withTransaction(req, async () => {
    await lockRow(req, 'transactions', input.transactionId)
    const priorByKey = await req.payload.find({
      collection: 'refunds',
      where: { idempotency_key: { equals: input.idempotencyKey } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      req,
    })
    if (priorByKey.docs[0]) {
      const existing = priorByKey.docs[0] as unknown as RefundDoc
      if (relationId(existing.transaction) !== input.transactionId) {
        throw new RefundOperationError('This idempotency key has already been used for another refund.', 409, 'idempotency_conflict')
      }
      return { refund: existing, alreadyExists: true }
    }

    const transactionResult = await req.payload.find({
      collection: 'transactions',
      where: { id: { equals: input.transactionId } },
      limit: 1,
      pagination: false,
      depth: 0,
      overrideAccess: true,
      req,
    })
    const transaction = transactionResult.docs[0] as unknown as TransactionDoc | undefined
    if (!transaction) throw new RefundOperationError('Payment transaction not found.', 404, 'transaction_not_found')
    const orderId = relationId(transaction.order)
    if (!orderId) throw new RefundOperationError('The payment transaction has no valid order.', 409, 'order_missing')
    const orderResult = await req.payload.find({
      collection: 'orders',
      where: { id: { equals: orderId } },
      limit: 1,
      pagination: false,
      depth: 0,
      overrideAccess: true,
      req,
    })
    const order = orderResult.docs[0] as unknown as OrderDoc | undefined
    if (!order) throw new RefundOperationError('Order not found.', 404, 'order_not_found')
    const eligibility = checkOrderRefundEligibility(order, transaction)
    if (!eligibility.eligible) {
      throw new RefundOperationError(eligibility.message, 409, eligibility.code)
    }

    const orderTransactions = await req.payload.find({
      collection: 'transactions',
      where: {
        and: [
          { order: { equals: orderId } },
          { status: { equals: 'paid' } },
        ],
      },
      limit: 100,
      pagination: false,
      depth: 0,
      overrideAccess: true,
      req,
    })
    const paidOrderTransactions = orderTransactions.docs.filter((doc) =>
      String((doc as Record<string, any>).transaction_type || 'order') === 'order',
    )
    if (paidOrderTransactions.length !== 1 || String(paidOrderTransactions[0]?.id) !== String(transaction.id)) {
      throw new RefundOperationError(
        'This order does not have exactly one paid order-payment transaction. Resolve the payment attempts before refunding.',
        409,
        'ambiguous_paid_transactions',
      )
    }

    const priorRefunds = await req.payload.find({
      collection: 'refunds',
      where: { transaction: { equals: transaction.id } },
      limit: 100,
      pagination: false,
      depth: 0,
      overrideAccess: true,
      req,
    })
    const activeOrSuccessfulRefund = priorRefunds.docs.find((doc) =>
      ['processing', 'unknown', 'succeeded'].includes(String((doc as Record<string, any>).status)),
    )
    if (activeOrSuccessfulRefund) {
      throw new RefundOperationError(
        'A refund for this payment is already processing or has succeeded.',
        409,
        'refund_already_exists',
      )
    }

    const { amountMinor, currency, paymentMethod, provider } = eligibility
    const created = await req.payload.create({
      collection: 'refunds',
      data: {
        order: Number(orderId),
        transaction: transaction.id,
        provider,
        payment_method: paymentMethod || 'unknown',
        amount_minor: amountMinor,
        currency,
        reason_code: 'cancelled_order',
        reason_note: reasonNote,
        status: provider === 'wallet' ? 'succeeded' : 'processing',
        idempotency_key: input.idempotencyKey,
        provider_payment_id: transaction.payment_id || null,
        attempt_count: 0,
        ...(provider === 'wallet' ? { completed_at: new Date().toISOString() } : {}),
        initiated_by: input.initiatedBy,
      } as never,
      depth: 0,
      overrideAccess: true,
      req,
    }) as unknown as RefundDoc

    if (provider === 'wallet') {
      const customerId = relationId(order.customer)
      if (!customerId) throw new RefundOperationError('The order has no valid customer.', 409, 'customer_missing')
      await creditWalletRefund(req, Number(customerId), created.id, amountMinor, currency)
      await req.payload.update({
        collection: 'transactions',
        id: transaction.id as number,
        data: { status: 'refunded' } as never,
        overrideAccess: true,
        req,
      })
    }
    return { refund: created, alreadyExists: false }
  })

  if (!creation.alreadyExists) invalidateRefundsCache()
  if (creation.refund.status === 'succeeded') {
    await reverseCouponsForRefund(req.payload, creation.refund)
  }
  if (creation.alreadyExists || creation.refund.provider === 'wallet') return creation
  const processed = await submitPayMongoRefund(req, creation.refund.id)
  invalidateRefundsCache()
  if (processed.status === 'succeeded') await reverseCouponsForRefund(req.payload, processed)
  return { refund: processed, alreadyExists: false }
}

export async function createManualOrderRefund(
  req: PayloadRequest,
  input: ManualRefundRequestInput,
): Promise<{ refund: RefundDoc; alreadyExists: boolean }> {
  if (!Number.isSafeInteger(input.transactionId) || input.transactionId <= 0) {
    throw new RefundOperationError('transactionId must be a positive integer.', 400, 'invalid_transaction_id')
  }
  if (!Number.isSafeInteger(input.initiatedBy) || input.initiatedBy <= 0) {
    throw new RefundOperationError('A valid admin identity is required.', 401, 'admin_required')
  }
  if (!Number.isSafeInteger(input.amountMinor) || input.amountMinor <= 0) {
    throw new RefundOperationError('amountMinor must be a positive whole number of centavos.', 400, 'invalid_refund_amount')
  }
  if (!/^[A-Za-z0-9._:-]{1,200}$/.test(input.idempotencyKey)) {
    throw new RefundOperationError('Idempotency-Key must be 1-200 safe characters.', 400, 'invalid_idempotency_key')
  }
  const settlementMethod = input.settlementMethod.trim()
  const settlementReference = input.settlementReference?.trim() || null
  const reasonNote = input.reasonNote?.trim() || null
  if (!settlementMethod || settlementMethod.length > 100) {
    throw new RefundOperationError('settlementMethod must be between 1 and 100 characters.', 400, 'invalid_settlement_method')
  }
  if (settlementReference && settlementReference.length > 200) {
    throw new RefundOperationError('settlementReference must be 200 characters or fewer.', 400, 'settlement_reference_too_long')
  }
  if (reasonNote && reasonNote.length > 1000) {
    throw new RefundOperationError('reasonNote must be 1000 characters or fewer.', 400, 'reason_too_long')
  }

  const result = await withTransaction(req, async () => {
    await lockRow(req, 'transactions', input.transactionId)
    const priorByKey = await req.payload.find({
      collection: 'refunds',
      where: { idempotency_key: { equals: input.idempotencyKey } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      req,
    })
    if (priorByKey.docs[0]) {
      const existing = priorByKey.docs[0] as unknown as RefundDoc
      if (relationId(existing.transaction) !== input.transactionId || existing.provider !== 'manual') {
        throw new RefundOperationError('This idempotency key has already been used for another refund.', 409, 'idempotency_conflict')
      }
      if (
        Number(existing.amount_minor) !== input.amountMinor
        || String(existing.settlement_method || '') !== settlementMethod
        || String(existing.settlement_reference || '') !== String(settlementReference || '')
      ) {
        throw new RefundOperationError('This idempotency key was reused with different refund details.', 409, 'idempotency_conflict')
      }
      return { refund: existing, alreadyExists: true }
    }

    const transactionResult = await req.payload.find({
      collection: 'transactions',
      where: { id: { equals: input.transactionId } },
      limit: 1,
      pagination: false,
      depth: 0,
      overrideAccess: true,
      req,
    })
    const transaction = transactionResult.docs[0] as unknown as TransactionDoc | undefined
    if (!transaction) throw new RefundOperationError('Payment transaction not found.', 404, 'transaction_not_found')
    const orderId = relationId(transaction.order)
    if (!orderId) throw new RefundOperationError('The payment transaction has no valid order.', 409, 'order_missing')
    const orderResult = await req.payload.find({
      collection: 'orders',
      where: { id: { equals: orderId } },
      limit: 1,
      pagination: false,
      depth: 0,
      overrideAccess: true,
      req,
    })
    const order = orderResult.docs[0] as unknown as OrderDoc | undefined
    if (!order) throw new RefundOperationError('Order not found.', 404, 'order_not_found')
    const eligibility = checkOrderRefundEligibility(order, transaction, {
      allowManualWithoutPaymentReference: true,
    })
    if (!eligibility.eligible) {
      throw new RefundOperationError(eligibility.message, 409, eligibility.code)
    }

    const orderTransactions = await req.payload.find({
      collection: 'transactions',
      where: {
        and: [
          { order: { equals: orderId } },
          { status: { equals: 'paid' } },
        ],
      },
      limit: 100,
      pagination: false,
      depth: 0,
      overrideAccess: true,
      req,
    })
    const paidOrderTransactions = orderTransactions.docs.filter((doc) =>
      String((doc as Record<string, any>).transaction_type || 'order') === 'order',
    )
    if (paidOrderTransactions.length !== 1 || String(paidOrderTransactions[0]?.id) !== String(transaction.id)) {
      throw new RefundOperationError(
        'This order does not have exactly one paid order-payment transaction. Resolve the payment attempts before refunding.',
        409,
        'ambiguous_paid_transactions',
      )
    }

    const priorRefunds = await req.payload.find({
      collection: 'refunds',
      where: { transaction: { equals: transaction.id } },
      limit: 100,
      pagination: false,
      depth: 0,
      overrideAccess: true,
      req,
    })
    const refunds = priorRefunds.docs as unknown as RefundDoc[]
    const unresolvedRefund = refunds.find((refund) => ['processing', 'unknown'].includes(refund.status))
    if (unresolvedRefund) {
      throw new RefundOperationError(
        'Another refund is still processing or has an unknown outcome.',
        409,
        'refund_already_processing',
      )
    }
    const reservedAmount = refunds
      .filter((refund) => refund.status === 'succeeded')
      .reduce((sum, refund) => sum + Number(refund.amount_minor), 0)
    const remainingAmount = eligibility.amountMinor - reservedAmount
    if (input.amountMinor > remainingAmount) {
      throw new RefundOperationError(
        `The manual refund cannot exceed the remaining refundable amount of ${remainingAmount} centavos.`,
        409,
        'refund_amount_exceeds_remaining',
      )
    }

    const refund = await req.payload.create({
      collection: 'refunds',
      data: {
        order: orderId,
        transaction: transaction.id,
        provider: 'manual',
        payment_method: eligibility.paymentMethod,
        amount_minor: input.amountMinor,
        currency: eligibility.currency,
        reason_code: 'cancelled_order',
        reason_note: reasonNote,
        settlement_method: settlementMethod,
        settlement_reference: settlementReference,
        status: 'processing',
        idempotency_key: input.idempotencyKey,
        attempt_count: 0,
        initiated_by: input.initiatedBy,
      } as never,
      depth: 0,
      overrideAccess: true,
      req,
    }) as unknown as RefundDoc
    return { refund, alreadyExists: false }
  })
  if (!result.alreadyExists) invalidateRefundsCache()
  return result
}

export async function completeManualOrderRefund(
  req: PayloadRequest,
  refundId: number,
  completedBy: number,
): Promise<{ refund: RefundDoc; paymentFullyRefunded: boolean }> {
  if (!Number.isSafeInteger(refundId) || refundId <= 0) {
    throw new RefundOperationError('Refund ID must be a positive integer.', 400, 'invalid_refund_id')
  }
  if (!Number.isSafeInteger(completedBy) || completedBy <= 0) {
    throw new RefundOperationError('A valid admin identity is required.', 401, 'admin_required')
  }
  const initial = await req.payload.findByID({
    collection: 'refunds',
    id: refundId,
    depth: 0,
    overrideAccess: true,
    req,
  }) as unknown as RefundDoc
  if (!initial) throw new RefundOperationError('Refund not found.', 404, 'refund_not_found')
  if (initial.provider !== 'manual') {
    throw new RefundOperationError('Only manual refunds can be confirmed manually.', 409, 'wrong_provider')
  }
  const transactionId = relationId(initial.transaction)
  if (!transactionId) throw new RefundOperationError('Refund has no valid payment transaction.', 409, 'transaction_missing')

  const result = await withTransaction(req, async () => {
    await lockRow(req, 'transactions', transactionId)
    await lockRow(req, 'refunds', refundId)
    const current = await req.payload.findByID({
      collection: 'refunds',
      id: refundId,
      depth: 0,
      overrideAccess: true,
      req,
    }) as unknown as RefundDoc
    const transaction = await req.payload.findByID({
      collection: 'transactions',
      id: transactionId,
      depth: 0,
      overrideAccess: true,
      req,
    }) as unknown as TransactionDoc
    if (current.provider !== 'manual') {
      throw new RefundOperationError('Only manual refunds can be confirmed manually.', 409, 'wrong_provider')
    }
    if (current.status === 'succeeded') {
      return { refund: current, paymentFullyRefunded: transaction.status === 'refunded' }
    }
    if (current.status !== 'processing') {
      throw new RefundOperationError('Only processing manual refunds can be marked as paid.', 409, 'refund_not_confirmable')
    }
    if (transaction.status !== 'paid') {
      throw new RefundOperationError('The order payment is no longer in a refundable paid state.', 409, 'transaction_not_paid')
    }
    const orderId = relationId(transaction.order)
    if (!orderId) throw new RefundOperationError('The payment transaction has no valid order.', 409, 'order_missing')
    const order = await req.payload.findByID({
      collection: 'orders',
      id: orderId,
      depth: 0,
      overrideAccess: true,
      req,
    }) as unknown as OrderDoc
    if (String(order.status).toLowerCase() !== 'cancelled') {
      throw new RefundOperationError('Only cancelled orders are eligible for refunds.', 409, 'order_not_cancelled')
    }

    const originalAmount = amountInMinorUnits(transaction.amount)
    if (!originalAmount || originalAmount <= 0) {
      throw new RefundOperationError('The captured transaction amount is invalid.', 409, 'invalid_transaction_amount')
    }
    const priorRefunds = await req.payload.find({
      collection: 'refunds',
      where: { transaction: { equals: transactionId } },
      limit: 100,
      pagination: false,
      depth: 0,
      overrideAccess: true,
      req,
    })
    const succeededAmount = (priorRefunds.docs as unknown as RefundDoc[])
      .filter((refund) => String(refund.id) !== String(current.id) && refund.status === 'succeeded')
      .reduce((sum, refund) => sum + Number(refund.amount_minor), 0)
    const totalRefunded = succeededAmount + Number(current.amount_minor)
    if (!Number.isSafeInteger(totalRefunded) || totalRefunded > originalAmount) {
      throw new RefundOperationError('Confirmed refunds cannot exceed the captured payment amount.', 409, 'refund_amount_exceeds_payment')
    }

    const paymentFullyRefunded = totalRefunded === originalAmount
    const refund = await updateRefund(req.payload, current, {
      status: 'succeeded',
      provider_status: 'manually_confirmed',
      completed_at: new Date().toISOString(),
      completed_by: completedBy,
      last_error: null,
      last_error_code: null,
    }, req)
    if (paymentFullyRefunded) {
      await req.payload.update({
        collection: 'transactions',
        id: transactionId,
        data: { status: 'refunded' } as never,
        overrideAccess: true,
        req,
      })
    }
    return { refund, paymentFullyRefunded }
  })

  invalidateRefundsCache()
  if (result.paymentFullyRefunded) await reverseCouponsForRefund(req.payload, result.refund)
  return result
}

export async function retryOrderRefund(
  req: PayloadRequest,
  refundId: number,
): Promise<RefundDoc> {
  if (!Number.isSafeInteger(refundId) || refundId <= 0) {
    throw new RefundOperationError('Refund ID must be a positive integer.', 400, 'invalid_refund_id')
  }
  const existingResult = await req.payload.find({
    collection: 'refunds',
    where: { id: { equals: refundId } },
    limit: 1,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  const existing = existingResult.docs[0] as unknown as RefundDoc | undefined
  if (!existing) throw new RefundOperationError('Refund not found.', 404, 'refund_not_found')
  if (existing.provider !== 'paymongo') {
    throw new RefundOperationError('Wallet refunds do not require provider reconciliation.', 409, 'wrong_provider')
  }
  if (existing.status === 'succeeded') {
    await reverseCouponsForRefund(req.payload, existing)
    return existing
  }
  if (!['processing', 'unknown', 'failed'].includes(existing.status)) {
    throw new RefundOperationError('This refund is not retryable.', 409, 'refund_not_retryable')
  }
  const result = await submitPayMongoRefund(req, existing.id)
  invalidateRefundsCache()
  if (result.status === 'succeeded') await reverseCouponsForRefund(req.payload, result)
  return result
}

export async function reconcilePayMongoRefundEvent(
  req: PayloadRequest,
  resource: Record<string, any>,
  eventType?: string,
): Promise<boolean> {
  const attributes = isRecord(resource.attributes) ? resource.attributes : {}
  const mappedStatus = providerStatusToLocal(attributes.status, eventType)
  if (!mappedStatus) return false

  const providerRefundId = String(resource.id || '')
  let matching = providerRefundId
    ? await req.payload.find({
        collection: 'refunds',
        where: { provider_refund_id: { equals: providerRefundId } },
        limit: 2,
        depth: 0,
        overrideAccess: true,
        req,
      })
    : { docs: [] }

  if (!matching.docs.length) {
    const paymentId = String(attributes.payment_id || '')
    const paymentIntentId = String(attributes.payment_intent_id || '')
    const transactionWhere: Where[] = []
    if (paymentId) transactionWhere.push({ payment_id: { equals: paymentId } })
    if (paymentIntentId) transactionWhere.push({ payment_intent_id: { equals: paymentIntentId } })
    if (!transactionWhere.length) return false
    let transactions = { docs: [] as Record<string, any>[] }
    for (const where of transactionWhere) {
      transactions = await req.payload.find({
        collection: 'transactions',
        where,
        limit: 2,
        depth: 0,
        overrideAccess: true,
        req,
      })
      if (transactions.docs.length) break
    }
    if (transactions.docs.length !== 1) return false
    const transaction = transactions.docs[0] as unknown as TransactionDoc
    const refunds = await req.payload.find({
      collection: 'refunds',
      where: {
        and: [
          { transaction: { equals: transaction.id } },
          { provider: { equals: 'paymongo' } },
          { status: { in: ['processing', 'unknown', 'failed'] } },
        ],
      },
      limit: 2,
      depth: 0,
      overrideAccess: true,
      req,
    })
    matching = refunds
  }

  if (matching.docs.length !== 1) return false
  const refund = matching.docs[0] as unknown as RefundDoc
  const eventAmount = Number(attributes.amount)
  if (Number.isFinite(eventAmount) && eventAmount !== Number(refund.amount_minor)) {
    console.error('[refunds] PayMongo refund event amount mismatch', {
      refundId: refund.id,
      providerRefundId,
    })
    return false
  }

  const updated = await withTransaction(req, async () => {
    if (mappedStatus === 'succeeded') {
      return markRefundSucceeded(req, refund, providerRefundId || null, String(attributes.status || 'succeeded'))
    }
    await lockRow(req, 'refunds', refund.id)
    const current = await req.payload.findByID({
      collection: 'refunds',
      id: refund.id as number,
      depth: 0,
      overrideAccess: true,
      req,
    }) as unknown as RefundDoc
    if (current.status === 'succeeded') return current
    return updateRefund(req.payload, current, {
      status: mappedStatus,
      ...(providerRefundId ? { provider_refund_id: providerRefundId } : {}),
      provider_status: String(attributes.status || eventType || '').slice(0, 200),
      ...(mappedStatus === 'failed' ? {
        last_error_code: 'provider_refund_failed',
        last_error: 'PayMongo reported that the refund failed.',
      } : {}),
      ...(mappedStatus === 'failed' ? { completed_at: new Date().toISOString() } : {}),
    }, req)
  })

  invalidateRefundsCache()
  if (updated.status === 'succeeded') {
    await reverseCouponsForRefund(req.payload, updated)
  }
  return true
}

export function newRefundIdempotencyKey(transactionId: number): string {
  return `order-refund:${transactionId}:${crypto.randomUUID()}`
}

export function toRefundResponse(doc: RefundDoc) {
  return {
    id: doc.id,
    order: relationId(doc.order),
    transaction: relationId(doc.transaction),
    provider: doc.provider,
    payment_method: doc.payment_method,
    amount_minor: Number(doc.amount_minor),
    currency: doc.currency,
    reason_code: doc.reason_code,
    reason_note: doc.reason_note || null,
    status: doc.status,
    provider_payment_id: doc.provider_payment_id || null,
    provider_refund_id: doc.provider_refund_id || null,
    provider_status: doc.provider_status || null,
    settlement_method: doc.settlement_method || null,
    settlement_reference: doc.settlement_reference || null,
    attempt_count: Number(doc.attempt_count || 0),
    last_attempt_at: doc.last_attempt_at || null,
    completed_at: doc.completed_at || null,
    last_error_code: doc.last_error_code || null,
    last_error: doc.last_error || null,
    initiated_by: relationId(doc.initiated_by),
    completed_by: relationId(doc.completed_by),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  }
}

export function getRefundAmountMinor(value: unknown): number | null {
  const amount = amountInMinorUnits(value)
  return amount && amount > 0 ? amount : null
}
