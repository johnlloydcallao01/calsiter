import { NextRequest, NextResponse } from 'next/server'
import { createLocalReq, getPayload, type PayloadRequest } from 'payload'
import { sql, type SQL } from 'drizzle-orm'
import configPromise from '@payload-config'
import { authenticateAdmin } from '@/utils/mediaLibrary'
import { bustRefundsCache, getOrBuildDashboard } from '@/utils/dashboardCache'
import {
  createManualOrderRefund,
  createOrderRefund,
  checkOrderRefundEligibility,
  newRefundIdempotencyKey,
  RefundOperationError,
  toRefundResponse,
} from '@/services/orderRefunds'

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback
}

function relationId(value: unknown): number | null {
  const raw = value && typeof value === 'object' && 'id' in value
    ? (value as { id?: unknown }).id
    : value
  const parsed = Number(raw)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
}

function relationshipSummary(value: unknown, fields: string[]) {
  if (!value || typeof value !== 'object') return relationId(value)
  const source = value as Record<string, unknown>
  const summary: Record<string, unknown> = { id: relationId(source.id) }
  for (const field of fields) {
    const raw = source[field]
    if (raw !== undefined) summary[field] = raw
  }
  return summary
}

function sanitizeRefund(raw: Record<string, any>) {
  const base = toRefundResponse(raw as never)
  return {
    ...base,
    order: relationshipSummary(raw.order, ['status', 'total', 'placed_at', 'merchant']),
    transaction: relationshipSummary(raw.transaction, ['status', 'amount', 'currency', 'payment_method']),
  }
}

type PaidTransactionRow = {
  id: number | string
  order_id: number | string
  transaction_type: string | null
  amount: number | string
  currency: string | null
  payment_method: string | null
  payment_id: string | null
  payment_intent_id: string | null
  paid_count: number | string
}

type RefundAggregateRow = {
  transaction_id: number | string
  succeeded_amount_minor: number | string
  active_count: number | string
  failed_count: number | string
}

type DrizzleRows<T> = { rows?: T[] }

async function queryRows<T>(
  payload: Awaited<ReturnType<typeof getPayload>>,
  query: SQL,
): Promise<T[]> {
  const result = await payload.db.drizzle.execute(query as never) as unknown as DrizzleRows<T>
  return Array.isArray(result.rows) ? result.rows : []
}

async function getEligibleOrders(
  payload: Awaited<ReturnType<typeof getPayload>>,
  page: number,
  limit: number,
) {
  const orders = await payload.find({
    collection: 'orders',
    where: { status: { equals: 'cancelled' } },
    page,
    limit,
    sort: '-createdAt',
    depth: 0,
    select: {
      id: true,
      status: true,
      total: true,
      placed_at: true,
      createdAt: true,
      merchant: true,
    },
    overrideAccess: true,
  })
  const orderIds = orders.docs.map((order) => Number(order.id)).filter((id) => Number.isSafeInteger(id) && id > 0)
  if (!orderIds.length) {
    return {
      docs: [],
      blocked: [],
      pagination: {
        page: orders.page,
        limit: orders.limit,
        totalPages: orders.totalPages,
        totalDocs: orders.totalDocs,
        hasNextPage: orders.hasNextPage,
        hasPrevPage: orders.hasPrevPage,
      },
    }
  }

  const merchantIds = Array.from(new Set(
    (orders.docs as Record<string, any>[])
      .map((order) => relationId(order.merchant))
      .filter((id): id is number => id !== null),
  ))
  const [merchantDocs, paidTransactions] = await Promise.all([
    merchantIds.length
      ? payload.find({
          collection: 'merchants',
          where: { id: { in: merchantIds } },
          limit: merchantIds.length,
          pagination: false,
          depth: 0,
          select: { id: true, outletName: true },
          overrideAccess: true,
        })
      : Promise.resolve({ docs: [] }),
    queryRows<PaidTransactionRow>(payload, sql`
    SELECT paid.id,
      paid.order_id,
      paid.transaction_type,
      paid.amount,
      paid.currency,
      paid.payment_method,
      paid.payment_id,
      paid.payment_intent_id,
      paid.paid_count
    FROM (
      SELECT t.id,
        t.order_id,
        t.transaction_type,
        t.amount,
        t.currency,
        t.payment_method,
        t.payment_id,
        t.payment_intent_id,
        COUNT(*) OVER (PARTITION BY t.order_id) AS paid_count,
        ROW_NUMBER() OVER (PARTITION BY t.order_id ORDER BY t.id) AS row_number
      FROM transactions t
      WHERE t.order_id IN (${sql.join(orderIds.map((id) => sql`${id}`), sql`, `)})
        AND t.status = 'paid'
        AND COALESCE(NULLIF(t.transaction_type, ''), 'order') = 'order'
    ) paid
    WHERE paid.row_number = 1
  `),
  ])

  const byId = new Map((orders.docs as Record<string, any>[]).map((order) => [Number(order.id), order]))
  const merchantsById = new Map(
    (merchantDocs.docs as Record<string, any>[]).map((merchant) => [Number(merchant.id), merchant]),
  )
  const transactionIds = paidTransactions
    .filter((transaction) => Number(transaction.paid_count) === 1)
    .map((transaction) => Number(transaction.id))
    .filter((id) => Number.isSafeInteger(id) && id > 0)
  const refundAggregates = transactionIds.length
    ? await queryRows<RefundAggregateRow>(payload, sql`
        SELECT transaction_id,
          COALESCE(SUM(amount_minor) FILTER (WHERE status = 'succeeded'), 0) AS succeeded_amount_minor,
          COUNT(*) FILTER (WHERE status IN ('processing', 'unknown')) AS active_count,
          COUNT(*) FILTER (WHERE status = 'failed') AS failed_count
        FROM refunds
        WHERE transaction_id IN (${sql.join(transactionIds.map((id) => sql`${id}`), sql`, `)})
        GROUP BY transaction_id
      `)
    : []
  const refundsByTransaction = new Map(
    refundAggregates.map((refund) => [Number(refund.transaction_id), refund]),
  )
  const eligible: Record<string, unknown>[] = []
  const blocked: Record<string, unknown>[] = []
  for (const paidTransaction of paidTransactions) {
    const orderId = Number(paidTransaction.order_id)
    const order = byId.get(orderId)
    if (!order) continue
    if (Number(paidTransaction.paid_count) !== 1) {
      blocked.push({ orderId, reason: 'ambiguous_paid_transactions' })
      continue
    }

    const transactionId = Number(paidTransaction.id)
    const refundAggregate = refundsByTransaction.get(transactionId)
    if (Number(refundAggregate?.active_count ?? 0) > 0) continue
    const transaction = {
      id: transactionId,
      order: orderId,
      transaction_type: paidTransaction.transaction_type || 'order',
      amount: Number(paidTransaction.amount),
      currency: paidTransaction.currency,
      payment_method: paidTransaction.payment_method,
      payment_id: paidTransaction.payment_id,
      payment_intent_id: paidTransaction.payment_intent_id,
      status: 'paid',
    }

    const eligibility = checkOrderRefundEligibility(order, transaction, {
      allowManualWithoutPaymentReference: true,
    })
    if (!eligibility.eligible) {
      blocked.push({ orderId, reason: eligibility.code })
      continue
    }
    const succeededAmount = Number(refundAggregate?.succeeded_amount_minor ?? 0)
    const remainingAmountMinor = eligibility.amountMinor - succeededAmount
    if (!Number.isSafeInteger(remainingAmountMinor) || remainingAmountMinor <= 0) continue

    eligible.push({
      orderId,
      orderNumber: `#${String(orderId).padStart(5, '0')}`,
      orderStatus: order.status,
      total: order.total,
      placedAt: order.placed_at || order.createdAt,
      merchant: relationshipSummary(merchantsById.get(relationId(order.merchant) ?? -1) ?? null, ['outletName']),
      transactionId,
      paymentMethod: eligibility.paymentMethod,
      amountMinor: eligibility.amountMinor,
      remainingAmountMinor,
      manualOnly: succeededAmount > 0,
      currency: eligibility.currency,
      previousFailedRefunds: Number(refundAggregate?.failed_count ?? 0),
    })
  }

  return {
    docs: eligible.sort((left, right) => Number(right.orderId) - Number(left.orderId)),
    blocked,
    pagination: {
      page: orders.page,
      limit: orders.limit,
      totalPages: orders.totalPages,
      totalDocs: orders.totalDocs,
      hasNextPage: orders.hasNextPage,
      hasPrevPage: orders.hasPrevPage,
    },
  }
}

export async function GET(request: NextRequest) {
  const startedAt = performance.now()
  try {
    const payload = await getPayload({ config: configPromise })
    const admin = await authenticateAdmin(payload, request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const page = parsePositiveInt(searchParams.get('page'), 1)
    const limit = Math.min(100, parsePositiveInt(searchParams.get('limit'), 20))
    const view = searchParams.get('view') === 'eligible' ? 'eligible' : 'history'
    const bypassCache = searchParams.get('refresh') === 'true'
    let responseData: unknown
    let cacheKey: string
    if (view === 'eligible') {
      cacheKey = `admin:refunds:v1:eligible:page=${page}:limit=${limit}`
      const cached = await getOrBuildDashboard(cacheKey, 30, () =>
        getEligibleOrders(payload, page, limit),
      { bypassCache, awaitRedisWrite: false })
      responseData = cached.data
      return NextResponse.json(responseData, {
        headers: {
          'Cache-Control': 'private, no-store',
          'Server-Timing': `refunds;dur=${(performance.now() - startedAt).toFixed(1)}`,
          'X-Refunds-Cache': cached.status,
        },
      })
    }

    const status = searchParams.get('status')?.trim().toLowerCase()
    const allowedStatuses = new Set(['processing', 'unknown', 'succeeded', 'failed'])
    if (status && !allowedStatuses.has(status)) {
      return NextResponse.json({ error: 'Invalid refund status filter.' }, { status: 400 })
    }
    const orderId = searchParams.get('orderId')
    const transactionId = searchParams.get('transactionId')
    const parsedOrderId = orderId ? Number(orderId) : null
    const parsedTransactionId = transactionId ? Number(transactionId) : null
    if (
      (parsedOrderId !== null && (!Number.isSafeInteger(parsedOrderId) || parsedOrderId <= 0))
      || (parsedTransactionId !== null && (!Number.isSafeInteger(parsedTransactionId) || parsedTransactionId <= 0))
    ) {
      return NextResponse.json({ error: 'orderId and transactionId must be positive integers.' }, { status: 400 })
    }
    const filters: Record<string, any>[] = []
    if (status) filters.push({ status: { equals: status } })
    if (parsedOrderId !== null) filters.push({ order: { equals: parsedOrderId } })
    if (parsedTransactionId !== null) filters.push({ transaction: { equals: parsedTransactionId } })

    cacheKey = `admin:refunds:v1:history:page=${page}:limit=${limit}:status=${status || ''}:order=${parsedOrderId || ''}:transaction=${parsedTransactionId || ''}`
    const cached = await getOrBuildDashboard(cacheKey, 30, async () => {
      const result = await payload.find({
        collection: 'refunds',
        where: filters.length ? { and: filters } : undefined,
        page,
        limit,
        sort: '-createdAt',
        depth: 0,
        select: {
          id: true,
          order: true,
          transaction: true,
          provider: true,
          payment_method: true,
          amount_minor: true,
          currency: true,
          reason_code: true,
          reason_note: true,
          status: true,
          provider_payment_id: true,
          provider_refund_id: true,
          provider_status: true,
          settlement_method: true,
          settlement_reference: true,
          attempt_count: true,
          last_attempt_at: true,
          completed_at: true,
          last_error_code: true,
          last_error: true,
          initiated_by: true,
          completed_by: true,
          createdAt: true,
          updatedAt: true,
        },
        overrideAccess: true,
      })
      const transactionIds = Array.from(new Set(
        (result.docs as Record<string, any>[])
          .map((refund) => relationId(refund.transaction))
          .filter((id): id is number => id !== null),
      ))
      const orderIds = Array.from(new Set(
        (result.docs as Record<string, any>[])
          .map((refund) => relationId(refund.order))
          .filter((id): id is number => id !== null),
      ))
      const [orderDocs, transactionDocs] = await Promise.all([
        orderIds.length
          ? payload.find({
              collection: 'orders',
              where: { id: { in: orderIds } },
              limit: orderIds.length,
              pagination: false,
              depth: 0,
              select: { id: true, status: true, total: true, placed_at: true, merchant: true },
              overrideAccess: true,
            })
          : Promise.resolve({ docs: [] }),
        transactionIds.length
          ? payload.find({
              collection: 'transactions',
              where: { id: { in: transactionIds } },
              limit: transactionIds.length,
              pagination: false,
              depth: 0,
              select: { id: true, status: true, amount: true, currency: true, payment_method: true },
              overrideAccess: true,
            })
          : Promise.resolve({ docs: [] }),
      ])
      const ordersById = new Map(
        (orderDocs.docs as Record<string, any>[]).map((order) => [Number(order.id), order]),
      )
      const transactionsById = new Map(
        (transactionDocs.docs as Record<string, any>[]).map((transaction) => [Number(transaction.id), transaction]),
      )
      return {
        docs: (result.docs as Record<string, any>[]).map((refund) => {
          const orderId = relationId(refund.order)
          const transactionId = relationId(refund.transaction)
          const order = orderId ? ordersById.get(orderId) : null
          const transaction = transactionId ? transactionsById.get(transactionId) : null
          return sanitizeRefund({
            ...refund,
            order: order ?? refund.order,
            transaction: transaction ?? refund.transaction,
          })
        }),
        pagination: {
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
          totalDocs: result.totalDocs,
          hasNextPage: result.hasNextPage,
          hasPrevPage: result.hasPrevPage,
        },
      }
    }, { bypassCache, awaitRedisWrite: false })
    responseData = cached.data
    return NextResponse.json(responseData, {
      headers: {
        'Cache-Control': 'private, no-store',
        'Server-Timing': `refunds;dur=${(performance.now() - startedAt).toFixed(1)}`,
        'X-Refunds-Cache': cached.status,
      },
    })
  } catch (error) {
    console.error('[admin/refunds] GET failed:', error)
    return NextResponse.json({ error: 'Failed to load refunds.' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = await getPayload({ config: configPromise })
    const admin = await authenticateAdmin(payload, request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    let body: Record<string, unknown>
    try {
      const parsed: unknown = await request.json()
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return NextResponse.json({ error: 'Request body must be a JSON object.' }, { status: 400 })
      }
      body = parsed as Record<string, unknown>
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
    }
    const transactionId = Number(body.transactionId)
    if (!Number.isSafeInteger(transactionId) || transactionId <= 0) {
      return NextResponse.json({ error: 'transactionId must be a positive integer.' }, { status: 400 })
    }
    const requestedKey = request.headers.get('idempotency-key')?.trim()
    const idempotencyKey = requestedKey || newRefundIdempotencyKey(transactionId)
    const req = await createLocalReq({
      user: admin as NonNullable<PayloadRequest['user']>,
    }, payload)
    if (body.provider === 'manual') {
      if (!Number.isSafeInteger(body.amountMinor) || Number(body.amountMinor) <= 0) {
        return NextResponse.json({ error: 'amountMinor must be a positive whole number of centavos.' }, { status: 400 })
      }
      if (typeof body.settlementMethod !== 'string') {
        return NextResponse.json({ error: 'settlementMethod is required for a manual refund.' }, { status: 400 })
      }
      if (body.settlementReference !== undefined && typeof body.settlementReference !== 'string') {
        return NextResponse.json({ error: 'settlementReference must be a string.' }, { status: 400 })
      }
      const manualResult = await createManualOrderRefund(req, {
        transactionId,
        amountMinor: Number(body.amountMinor),
        settlementMethod: body.settlementMethod,
        settlementReference: typeof body.settlementReference === 'string' ? body.settlementReference : null,
        reasonNote: typeof body.reasonNote === 'string' ? body.reasonNote : null,
        initiatedBy: Number(admin.id),
        idempotencyKey,
      })
      if (!manualResult.alreadyExists) await bustRefundsCache()
      return NextResponse.json({
        refund: toRefundResponse(manualResult.refund),
        alreadyExists: manualResult.alreadyExists,
      }, { status: manualResult.alreadyExists ? 200 : 201 })
    }

    const result = await createOrderRefund(req, {
      transactionId,
      reasonNote: typeof body.reasonNote === 'string' ? body.reasonNote : null,
      initiatedBy: Number(admin.id),
      idempotencyKey,
    })
    if (!result.alreadyExists) await bustRefundsCache()

    const responseStatus = result.alreadyExists
      ? result.refund.status === 'succeeded'
        ? 200
        : result.refund.status === 'failed'
          ? 502
          : 202
      : result.refund.status === 'succeeded'
        ? 201
        : result.refund.status === 'failed'
          ? (result.refund.last_error_code === 'paymongo_key_missing' ? 503 : 502)
          : 202
    return NextResponse.json({
      refund: toRefundResponse(result.refund),
      alreadyExists: result.alreadyExists,
    }, { status: responseStatus })
  } catch (error) {
    if (error instanceof RefundOperationError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.statusCode })
    }
    console.error('[admin/refunds] POST failed:', error)
    return NextResponse.json({ error: 'Failed to process the refund request.' }, { status: 500 })
  }
}
