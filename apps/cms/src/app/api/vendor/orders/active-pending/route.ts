import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { resolveVendorOrderScope, VendorOrderError } from '../_lib'

export const dynamic = 'force-dynamic'

function relationId(value: unknown): number | null {
  const id = value && typeof value === 'object' && 'id' in value
    ? (value as { id?: unknown }).id
    : value
  const parsed = typeof id === 'number' ? id : typeof id === 'string' ? Number(id) : NaN
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
}

export async function GET(request: NextRequest) {
  try {
    const payload = await getPayload({ config: configPromise })
    const { merchantIds } = await resolveVendorOrderScope(payload, request)
    if (!merchantIds.length) {
      return NextResponse.json({ orderIds: [] }, { headers: { 'Cache-Control': 'private, no-store' } })
    }

    const orders = await payload.find({
      collection: 'orders',
      where: {
        and: [
          { merchant: { in: merchantIds } },
          { status: { equals: 'pending' } },
        ],
      } as any,
      limit: 5000,
      depth: 0,
      overrideAccess: true,
      pagination: false,
    } as any)
    const pendingOrderIds = (orders.docs as unknown as Record<string, unknown>[])
      .map((order) => relationId(order.id))
      .filter((id): id is number => id !== null)
    if (!pendingOrderIds.length) {
      return NextResponse.json({ orderIds: [] }, { headers: { 'Cache-Control': 'private, no-store' } })
    }

    const transactions = await payload.find({
      collection: 'transactions',
      where: {
        and: [
          { order: { in: pendingOrderIds } },
          { status: { equals: 'paid' } },
        ],
      } as any,
      limit: 5000,
      depth: 0,
      overrideAccess: true,
      pagination: false,
    } as any)
    const paidPendingOrderIds = new Set<string>()
    const pendingIds = new Set(pendingOrderIds.map(String))
    for (const transaction of transactions.docs as unknown as Record<string, unknown>[]) {
      if (String(transaction.transaction_type || 'order') === 'priority_fee') continue
      const orderId = relationId(transaction.order)
      if (orderId !== null && pendingIds.has(String(orderId))) paidPendingOrderIds.add(String(orderId))
    }

    return NextResponse.json({
      orderIds: [...paidPendingOrderIds].sort((a, b) => Number(a) - Number(b)),
    }, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    if (error instanceof VendorOrderError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }
    console.error('[vendor/orders/active-pending] GET error:', error)
    return NextResponse.json({ error: 'Failed to load paid pending orders' }, { status: 500 })
  }
}
