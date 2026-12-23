import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { getCached, setCached } from '@calsiter/cache'

function getNum(val: unknown, fallback = 0): number {
  if (typeof val === 'number') return val
  if (typeof val === 'string') return parseFloat(val) || fallback
  return fallback
}

function getStr(val: unknown, fallback = ''): string {
  if (typeof val === 'string') return val
  if (typeof val === 'number') return String(val)
  if (val && typeof val === 'object') {
    const obj = val as Record<string, unknown>
    if ('outletName' in obj) return String(obj.outletName ?? fallback)
    if ('businessName' in obj) return String(obj.businessName ?? fallback)
    if ('email' in obj) return String(obj.email ?? fallback)
  }
  return fallback
}

function resolveId(val: unknown): string {
  if (val == null) return ''
  if (typeof val === 'string' || typeof val === 'number') return String(val)
  if (typeof val === 'object' && val !== null && 'id' in (val as Record<string, unknown>))
    return String((val as Record<string, unknown>).id)
  return ''
}

const EMPTY_BODY = {
  activeDeliveries: [],
  pendingOrders: [],
  recentOrders: [],
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 })
    }

    const cacheKey = `merchant:dashboard:tables:${userId}`
    const cached = await getCached<Record<string, unknown>>(cacheKey)
    if (cached) return NextResponse.json(cached, { headers: { 'X-MerchantDashboard-Cache': 'HIT' } })

    const payload = await getPayload({ config: configPromise })

    const vendorsRes = await payload.find({
      collection: 'vendors',
      where: { user: { equals: userId } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const vendor = vendorsRes.docs[0] as unknown as Record<string, unknown> | undefined
    if (!vendor) {
      return NextResponse.json({ error: 'Vendor not found' }, { status: 404 })
    }
    const vendorId = String(vendor.id)

    const merchantsRes = await payload.find({
      collection: 'merchants',
      where: { vendor: { equals: vendorId } },
      limit: 1000,
      depth: 0,
      overrideAccess: true,
    })
    const merchantsDocs = merchantsRes.docs as unknown as Record<string, unknown>[]
    const merchantIds = Array.from(new Set(merchantsDocs.map((m) => String(m.id))))
    const outletNameById = new Map<string, string>()
    merchantsDocs.forEach((m) => outletNameById.set(String(m.id), getStr(m.outletName, `Outlet #${m.id}`)))

    if (merchantIds.length === 0) {
      await setCached(cacheKey, EMPTY_BODY, 20)
      return NextResponse.json(EMPTY_BODY, { headers: { 'X-MerchantDashboard-Cache': 'MISS' } })
    }

    // Targeted small queries instead of hydrating 1000 depth:1 orders.
    // Display names resolve via the merchants map; customerEmail keeps the
    // monolith's `Customer #id` fallback byte-identical (depth:1 never
    // populated customer.user, so user.email never resolved there either).
    const [pendingRes, recentRes] = await Promise.all([
      payload.find({
        collection: 'orders',
        where: { and: [{ merchant: { in: merchantIds } }, { status: { equals: 'pending' } }] },
        limit: 10,
        sort: '-createdAt',
        depth: 0,
        overrideAccess: true,
      } as any),
      payload.find({
        collection: 'orders',
        where: { merchant: { in: merchantIds } },
        limit: 10,
        sort: '-createdAt',
        depth: 0,
        overrideAccess: true,
      }),
    ])
    const pendingDocs = pendingRes.docs as unknown as Record<string, unknown>[]
    const recentDocs = recentRes.docs as unknown as Record<string, unknown>[]
    const pendingIds = pendingDocs.map((o) => String(o.id))
    const [orderItemsRes] = await Promise.all([
      pendingIds.length
        ? payload.find({
            collection: 'order-items',
            where: { order: { in: pendingIds } },
            limit: 500,
            depth: 0,
            overrideAccess: true,
          })
        : Promise.resolve({ docs: [] } as unknown as Awaited<ReturnType<typeof payload.find>>),
    ])
    const orderItemsDocs = orderItemsRes.docs as unknown as Record<string, unknown>[]

    const itemCountByOrder = new Map<string, number>()
    orderItemsDocs.forEach((item) => {
      const oid = resolveId(item.order)
      if (!oid) return
      itemCountByOrder.set(oid, (itemCountByOrder.get(oid) || 0) + 1)
    })

    const outletNameOf = (o: Record<string, unknown>, fallback: string): string => {
      const mId = resolveId(o.merchant)
      if (mId && outletNameById.has(mId)) return outletNameById.get(mId) as string
      return fallback
    }
    const customerEmailOf = (o: Record<string, unknown>): string => {
      const customerRaw = o.customer
      const customerObj =
        customerRaw && typeof customerRaw === 'object' ? (customerRaw as Record<string, unknown>) : null
      return customerObj ? `Customer #${customerObj.id}` : 'N/A'
    }

    const pendingOrders = pendingDocs.map((o) => ({
      id: String(o.id),
      outletName: outletNameOf(o, 'N/A'),
      customerEmail: customerEmailOf(o),
      total: getNum(o.total),
      itemCount: itemCountByOrder.get(String(o.id)) || 0,
      placedAt: String(o.placed_at ?? o.createdAt ?? ''),
      fulfillmentType: getStr(o.fulfillment_type, 'pickup'),
    }))

    const recentOrders = recentDocs.map((o) => ({
      id: String(o.id),
      merchantName: outletNameOf(o, 'N/A'),
      customerEmail: customerEmailOf(o),
      total: getNum(o.total),
      status: getStr(o.status, 'unknown'),
      createdAt: String(o.createdAt ?? ''),
    }))

    const responseBody = { pendingOrders, recentOrders }
    await setCached(cacheKey, responseBody, 30)
    return NextResponse.json(responseBody, { headers: { 'X-MerchantDashboard-Cache': 'MISS' } })
  } catch (error) {
    console.error('Merchant dashboard tables aggregation error:', error)
    return NextResponse.json({ error: 'Failed to load dashboard data' }, { status: 500 })
  }
}
