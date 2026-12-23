import { NextRequest, NextResponse } from 'next/server'
import { createLocalReq, getPayload, type PayloadRequest } from 'payload'
import configPromise from '@payload-config'
import { authenticateAdmin } from '@/utils/mediaLibrary'
import { deleteOrderRefund, RefundOperationError, toRefundResponse } from '@/services/orderRefunds'
import { bustRefundsCache } from '@/utils/dashboardCache'

function relationId(value: unknown): number | null {
  const raw = value && typeof value === 'object' && 'id' in value
    ? (value as { id?: unknown }).id
    : value
  const id = Number(raw)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const payload = await getPayload({ config: configPromise })
    const admin = await authenticateAdmin(payload, request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = await params
    if (!/^\d+$/.test(id)) return NextResponse.json({ error: 'Invalid refund ID.' }, { status: 400 })
    const refundId = Number(id)
    if (!Number.isSafeInteger(refundId) || refundId <= 0) {
      return NextResponse.json({ error: 'Invalid refund ID.' }, { status: 400 })
    }
    const result = await payload.find({
      collection: 'refunds',
      where: { id: { equals: refundId } },
      limit: 1,
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
    const refund = result.docs[0]
    if (!refund) return NextResponse.json({ error: 'Refund not found.' }, { status: 404 })
    const orderId = relationId(refund.order)
    const transactionId = relationId(refund.transaction)
    const [orderResult, transactionResult] = await Promise.all([
      orderId
        ? payload.find({
            collection: 'orders',
            where: { id: { equals: orderId } },
            limit: 1,
            pagination: false,
            depth: 0,
            select: { id: true, status: true, total: true, placed_at: true, createdAt: true },
            overrideAccess: true,
          })
        : Promise.resolve({ docs: [] }),
      transactionId
        ? payload.find({
            collection: 'transactions',
            where: { id: { equals: transactionId } },
            limit: 1,
            pagination: false,
            depth: 0,
            select: {
              id: true,
              status: true,
              transaction_type: true,
              amount: true,
              currency: true,
              payment_method: true,
            },
            overrideAccess: true,
          })
        : Promise.resolve({ docs: [] }),
    ])
    const order = orderResult.docs[0]
    const transaction = transactionResult.docs[0]
    return NextResponse.json(
      {
        refund: toRefundResponse(refund as never),
        orderDetails: order ? {
          id: Number(order.id),
          status: order.status,
          total: Number(order.total),
          placed_at: order.placed_at || order.createdAt,
        } : null,
        transactionDetails: transaction ? {
          id: Number(transaction.id),
          status: transaction.status,
          transaction_type: transaction.transaction_type || 'order',
          amount: Number(transaction.amount),
          currency: transaction.currency,
          payment_method: transaction.payment_method,
        } : null,
      },
      { headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch (error) {
    console.error('[admin/refunds/[id]] GET failed:', error)
    return NextResponse.json({ error: 'Failed to load refund.' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const payload = await getPayload({ config: configPromise })
    const admin = await authenticateAdmin(payload, request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = await params
    if (!/^\d+$/.test(id)) return NextResponse.json({ error: 'Invalid refund ID.' }, { status: 400 })
    const refundId = Number(id)
    if (!Number.isSafeInteger(refundId) || refundId <= 0) {
      return NextResponse.json({ error: 'Invalid refund ID.' }, { status: 400 })
    }

    let body: unknown
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Confirmation text is required.' }, { status: 400 })
    }
    if (
      !body
      || typeof body !== 'object'
      || Array.isArray(body)
      || (body as Record<string, unknown>).confirmation !== 'DELETE'
    ) {
      return NextResponse.json({ error: 'Type DELETE to confirm removing this refund record.' }, { status: 400 })
    }

    const req = await createLocalReq({
      user: admin as NonNullable<PayloadRequest['user']>,
    }, payload)
    const deleted = await deleteOrderRefund(req, refundId)
    await bustRefundsCache()
    console.warn('[admin/refunds] refund record deleted after typed confirmation', {
      refundId,
      adminId: admin.id,
      provider: deleted.provider,
      status: deleted.status,
      paymentRestored: deleted.paymentRestored,
    })

    return NextResponse.json(
      { deleted: true, refundId, paymentRestored: deleted.paymentRestored },
      { headers: { 'Cache-Control': 'private, no-store' } },
    )
  } catch (error) {
    if (error instanceof RefundOperationError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.statusCode })
    }
    console.error('[admin/refunds/[id]] DELETE failed:', error)
    return NextResponse.json({ error: 'Failed to delete refund.' }, { status: 500 })
  }
}
