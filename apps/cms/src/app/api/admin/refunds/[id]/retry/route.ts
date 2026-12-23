import { NextRequest, NextResponse } from 'next/server'
import { createLocalReq, getPayload, type PayloadRequest } from 'payload'
import configPromise from '@payload-config'
import { authenticateAdmin } from '@/utils/mediaLibrary'
import { bustRefundsCache } from '@/utils/dashboardCache'
import { RefundOperationError, retryOrderRefund, toRefundResponse } from '@/services/orderRefunds'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const payload = await getPayload({ config: configPromise })
    const admin = await authenticateAdmin(payload, request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { id } = await params
    const refundId = Number(id)
    if (!Number.isSafeInteger(refundId) || refundId <= 0) {
      return NextResponse.json({ error: 'Invalid refund ID.' }, { status: 400 })
    }
    const req = await createLocalReq({
      user: admin as NonNullable<PayloadRequest['user']>,
    }, payload)
    const refund = await retryOrderRefund(req, refundId)
    await bustRefundsCache()
    const status = refund.status === 'succeeded'
      ? 200
      : refund.status === 'failed'
        ? (refund.last_error_code === 'paymongo_key_missing' ? 503 : 502)
        : 202
    return NextResponse.json({ refund: toRefundResponse(refund) }, { status })
  } catch (error) {
    if (error instanceof RefundOperationError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.statusCode })
    }
    console.error('[admin/refunds/[id]/retry] POST failed:', error)
    return NextResponse.json({ error: 'Failed to retry refund reconciliation.' }, { status: 500 })
  }
}
