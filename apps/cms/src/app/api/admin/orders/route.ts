/**
 * @file apps/cms/src/app/api/admin/orders/route.ts
 * @description BFF aggregation endpoint for web-admin orders page (enterprise-grade).
 * Follows docs/BFF-pattern.md: backend owns context resolution, joins, filtering, pagination,
 * and sanitization with overrideAccess:true. Frontend is thin consumer.
 *
 * GET /api/admin/orders?page=1&limit=10&search=&status=pending,delivered&payment_status=paid,unpaid&fulfillment_type=delivery&delivery_status=completed&sort=-placed_at
 *     -> { docs, pagination, stats, meta }
 * Access: admin-only via authenticateAdmin (JWT Bearer/JWT or payload-token cookie)
 */

import { NextRequest, NextResponse } from 'next/server'
import { getPayload, type Payload } from 'payload'
import configPromise from '@payload-config'
import { authenticateAdmin } from '@/utils/mediaLibrary'
import { withAdminRequestSlot } from '@/utils/adminRequestGate'
import { bustOrderItemsCache, bustOrdersCache, getOrBuildDashboard } from '@/utils/dashboardCache'
import { sql, type SQL } from 'drizzle-orm'

function optionalString(v: unknown): string | null {
  return typeof v === 'string' ? v.trim() || null : null
}
function str(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback
}
function num(v: unknown, fallback = 0): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string') {
    const n = Number(v)
    return Number.isFinite(n) ? n : fallback
  }
  return fallback
}
function relationshipId(value: unknown): number | null {
  const rawId = value && typeof value === 'object' ? (value as Record<string, unknown>).id : value
  const id = Number(rawId)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}
function sanitizeMediaRef(value: unknown): { id: number; url: string | null; filename: string | null } | null {
  if (!value || typeof value !== 'object') return null
  const src = value as Record<string, unknown>
  const id = Number(src.id)
  if (Number.isNaN(id)) return null
  const url =
    typeof src.cloudinaryURL === 'string' ? src.cloudinaryURL : typeof src.url === 'string' ? src.url : null
  return { id, url, filename: typeof src.filename === 'string' ? src.filename : null }
}

function sanitizeMerchantBrief(value: unknown): Record<string, any> | null {
  if (value == null) return null
  if (typeof value !== 'object') {
    const id = Number(value)
    if (Number.isNaN(id)) return null
    return { id, outletName: `Outlet #${id}`, outletCode: '', isActive: null, vendor: null }
  }
  const m = value as Record<string, any>
  const id = Number(m.id)
  if (Number.isNaN(id)) return null
  const rawVendor = m.vendor
  let vendor: Record<string, any> | null = null
  if (rawVendor && typeof rawVendor === 'object') {
    const v = rawVendor as Record<string, any>
    const vid = Number(v.id)
    if (!Number.isNaN(vid)) {
      vendor = {
        id: vid,
        businessName: str(v.businessName, ''),
        logo: sanitizeMediaRef(v.logo),
      }
    }
  } else if (rawVendor != null) {
    const vid = Number(rawVendor)
    if (!Number.isNaN(vid)) vendor = { id: vid, businessName: '', logo: null }
  }
  return {
    id,
    outletName: str(m.outletName, `Outlet #${id}`),
    outletCode: str(m.outletCode, ''),
    isActive: typeof m.isActive === 'boolean' ? m.isActive : null,
    vendor,
  }
}

function sanitizeCustomerBrief(value: unknown): Record<string, any> | null {
  if (value == null) return null
  if (typeof value !== 'object') {
    const id = Number(value)
    if (Number.isNaN(id)) return null
    return { id, email: '', user: null }
  }
  const c = value as Record<string, any>
  const id = Number(c.id)
  if (Number.isNaN(id)) return null
  const rawUser = c.user
  let user: Record<string, any> | null = null
  if (rawUser && typeof rawUser === 'object') {
    const u = rawUser as Record<string, any>
    const uid = Number(u.id)
    if (!Number.isNaN(uid)) {
      user = {
        id: uid,
        email: str(u.email, str(c.email, '')),
        firstName: str(u.firstName, ''),
        lastName: str(u.lastName, ''),
        phone: optionalString(u.phone),
      }
    }
  } else if (rawUser != null) {
    const uid = Number(rawUser)
    if (!Number.isNaN(uid)) user = { id: uid, email: str(c.email, ''), firstName: '', lastName: '', phone: null }
  }
  return {
    id,
    email: str(c.email, user ? str((user as any).email, '') : ''),
    user,
  }
}

function sanitizeOrderDoc(raw: Record<string, any>): Record<string, any> {
  const id = raw.id
  const orderNumber = `#${String(id).padStart(5, '0')}`
  return {
    id,
    orderNumber,
    status: str(raw.status, 'pending'),
    fulfillment_type: str(raw.fulfillment_type, 'delivery'),
    total: num(raw.total, 0),
    subtotal: num(raw.subtotal, 0),
    delivery_fee: num(raw.delivery_fee, 0),
    platform_fee: num(raw.platform_fee, 0),
    priority_fee: num(raw.priority_fee, 0),
    discount_total: num(raw.discount_total, 0),
    coupon_code: optionalString(raw.coupon_code),
    free_delivery_applied: !!raw.free_delivery_applied,
    placed_at: raw.placed_at ? String(raw.placed_at) : null,
    notes: optionalString(raw.notes),
    lalamove: {
      orderId: optionalString(raw.lalamove_order_id),
      serviceType: optionalString(raw.delivery_service_type) || 'MOTORCYCLE',
      status: str(raw.delivery_status, 'none'),
      trackingLink: optionalString(raw.delivery_tracking_link),
    },
    payment_method: optionalString(raw.payment_method),
    payment_status: optionalString(raw.payment_status)?.toLowerCase() || 'unpaid',
    merchant: sanitizeMerchantBrief(raw.merchant),
    customer: sanitizeCustomerBrief(raw.customer),
    createdAt: String(raw.createdAt ?? ''),
    updatedAt: String(raw.updatedAt ?? ''),
  }
}

function parseCsv(value: string | null): string[] {
  if (!value) return []
  return value
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
}

const STATUS_SET = new Set([
  'pending',
  'accepted',
  'preparing',
  'ready_for_pickup',
  'on_delivery',
  'delivered',
  'cancelled',
])
const PAYMENT_STATUS_SET = new Set(['unpaid', 'pending', 'paid', 'failed', 'refunded'])
const FULFILLMENT_SET = new Set(['delivery', 'pickup'])
const DELIVERY_STATUS_SET = new Set([
  'none',
  'pending',
  'assigning_driver',
  'driver_assigned',
  'picked_up',
  'completed',
  'canceled',
  'expired',
])
const ALLOWED_SORT = new Set([
  '-placed_at',
  'placed_at',
  '-total',
  'total',
  '-createdAt',
  'createdAt',
  'status',
  '-status',
  'fulfillment_type',
  '-fulfillment_type',
  'delivery_status',
  '-delivery_status',
])

export async function GET(request: NextRequest) {
  try {
    const payload = await getPayload({ config: configPromise })
    const admin = await authenticateAdmin(payload, request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized: admin authentication required' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const cacheQuery = Array.from(searchParams.entries())
      .filter(([key]) => key !== '_t')
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
      .join('&') || 'page=1&limit=20'
    const cacheKey = `admin:orders:v4:${cacheQuery}`
    const { data, status } = await getOrBuildDashboard(cacheKey, 60, () =>
      withAdminRequestSlot(() => buildOrdersList(payload, searchParams)),
    )
    return NextResponse.json(data, { headers: { 'X-Orders-Cache': status } })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load orders'
    console.error('[admin/orders] GET error:', err)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

type Rows = { rows: Array<Record<string, unknown>> }

async function oRows(payload: Payload, query: string | SQL): Promise<Array<Record<string, unknown>>> {
  const result = (await payload.db.drizzle.execute(query as never)) as unknown as Rows
  return Array.isArray(result?.rows) ? result.rows : []
}

type OrdersStats = {
  totalAll: number
  paidOrderCount: number
  statusBreakdown: Record<string, number>
  fulfillmentBreakdown: Record<string, number>
  deliveryStatusBreakdown: Record<string, number>
  totalRevenue: number
}

/**
 * Global stats rollup — unfiltered platform totals shared by every orders qs.
 * Cached 300s under its own key so per-qs list MISSes don't recount 5 stats;
 * Orders writes bust via bustOrdersCache (prefix admin:orders:). One
 * GROUPING SETS scan returns total + all three dimension breaks; revenue
 * (transactions table) is the second query. See performance.md §12 + §17c.
 */
async function getOrdersStats(payload: Payload): Promise<OrdersStats> {
  const { data } = await getOrBuildDashboard<OrdersStats>(
    'admin:orders:stats:v2',
    300,
    async () => {
      const [aggRows, revRows] = await Promise.all([
        oRows(
          payload,
          sql`SELECT COALESCE(status::text,'pending') AS s, COALESCE(fulfillment_type::text,'delivery') AS f, COALESCE(delivery_status::text,'none') AS d, COUNT(*)::int AS c, GROUPING(status::text)::int AS g_s, GROUPING(fulfillment_type::text)::int AS g_f, GROUPING(delivery_status::text)::int AS g_d FROM orders GROUP BY GROUPING SETS ((status::text),(fulfillment_type::text),(delivery_status::text),()) ORDER BY g_s, g_f, g_d`,
        ),
        // Revenue counts verified transactions; the average denominator counts their distinct orders.
        oRows(payload, sql`SELECT COALESCE(SUM(amount::numeric),0) AS revenue, COUNT(DISTINCT order_id)::int AS paid_order_count FROM transactions WHERE status='paid'`),
      ])
      const statusBreakdown: Record<string, number> = {}
      for (const s of STATUS_SET) statusBreakdown[s] = 0
      const fulfillmentBreakdown: Record<string, number> = {}
      for (const f of FULFILLMENT_SET) fulfillmentBreakdown[f] = 0
      const deliveryStatusBreakdown: Record<string, number> = {}
      for (const d of DELIVERY_STATUS_SET) deliveryStatusBreakdown[d] = 0
      let totalAll = 0
      for (const r of aggRows) {
        const gS = Number(r.g_s ?? 0)
        const gF = Number(r.g_f ?? 0)
        const gD = Number(r.g_d ?? 0)
        if (gS === 0 && gF === 1 && gD === 1) {
          const st = String(r.s || 'pending')
          statusBreakdown[st] = (statusBreakdown[st] || 0) + Number(r.c ?? 0)
        } else if (gS === 1 && gF === 0 && gD === 1) {
          const ft = String(r.f || 'delivery')
          fulfillmentBreakdown[ft] = (fulfillmentBreakdown[ft] || 0) + Number(r.c ?? 0)
        } else if (gS === 1 && gF === 1 && gD === 0) {
          const ds = String(r.d || 'none')
          deliveryStatusBreakdown[ds] = (deliveryStatusBreakdown[ds] || 0) + Number(r.c ?? 0)
        } else if (gS === 1 && gF === 1 && gD === 1) {
          totalAll = Number(r.c ?? 0)
        }
      }
      return {
        totalAll,
        paidOrderCount: Number(revRows[0]?.paid_order_count ?? 0),
        statusBreakdown,
        fulfillmentBreakdown,
        deliveryStatusBreakdown,
        totalRevenue: Number(revRows[0]?.revenue ?? 0),
      }
    },
  )
  return data
}

async function buildOrdersList(payload: Payload, searchParams: URLSearchParams) {
  try {

    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1)
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '10', 10) || 10))
    const search = searchParams.get('search')?.trim() || ''
    let sort = searchParams.get('sort') || '-placed_at'
    if (!ALLOWED_SORT.has(sort)) sort = '-placed_at'

    const statusCsv = parseCsv(searchParams.get('status'))
    const paymentStatusCsv = parseCsv(searchParams.get('payment_status'))
    const fulfillmentCsv = parseCsv(searchParams.get('fulfillment_type'))
    const deliveryStatusCsv = parseCsv(searchParams.get('delivery_status'))

    const where: Record<string, any> = {}
    const and: any[] = []

    if (search) {
      const isNumeric = /^\d+$/.test(search)
      if (isNumeric) {
        const numericId = Number(search)
        and.push({
          or: [
            { id: { equals: numericId } },
            { lalamove_order_id: { contains: search } },
            { notes: { contains: search } },
          ],
        })
      } else {
        and.push({
          or: [
            { lalamove_order_id: { contains: search } },
            { notes: { contains: search } },
            { coupon_code: { contains: search } },
          ],
        })
      }
    }

    if (statusCsv.length) {
      const filtered = statusCsv.filter((v) => STATUS_SET.has(v))
      if (filtered.length) where.status = { in: filtered }
    }
    const hasDiscount = (searchParams.get('has_discount') || '').trim().toLowerCase()
    if (hasDiscount === 'true') where.discount_total = { greater_than: 0 }
    else if (hasDiscount === 'false') where.discount_total = { equals: 0 }
    if (fulfillmentCsv.length) {
      const filtered = fulfillmentCsv.filter((v) => FULFILLMENT_SET.has(v))
      if (filtered.length) where.fulfillment_type = { in: filtered }
    }
    if (deliveryStatusCsv.length) {
      const filtered = deliveryStatusCsv.filter((v) => DELIVERY_STATUS_SET.has(v))
      if (filtered.length) where.delivery_status = { in: filtered }
    }
    const filteredPaymentStatuses = paymentStatusCsv.filter((value) => PAYMENT_STATUS_SET.has(value))
    if (filteredPaymentStatuses.length) {
      const matchingOrders = await oRows(
        payload,
        sql`SELECT o.id
          FROM orders o
          LEFT JOIN (
            SELECT order_id,
              CASE
                WHEN BOOL_OR(status::text = 'paid') THEN 'paid'
                ELSE (ARRAY_AGG(LOWER(status::text) ORDER BY created_at DESC, id DESC))[1]
              END AS payment_status
            FROM transactions
            WHERE COALESCE(transaction_type::text, 'order') <> 'priority_fee'
            GROUP BY order_id
          ) payment ON payment.order_id = o.id
          WHERE COALESCE(payment.payment_status, 'unpaid') IN (${sql.join(
            filteredPaymentStatuses.map((status) => sql`${status}`),
            sql`, `,
          )})`,
      )
      const matchingIds = matchingOrders
        .map((row) => Number(row.id))
        .filter((id) => Number.isSafeInteger(id) && id > 0)
      where.id = { in: matchingIds.length ? matchingIds : [-1] }
    }

    const finalWhere = and.length ? { and: [...and, where] } : where
    const hasFilters = and.length > 0 || Object.keys(where).length > 0
    const queryWhere = hasFilters ? finalWhere : undefined

    // Paginated display (correct, bounded ≤100, relations at depth 2) + global
    // stats as one cached rollup (single GROUPING SETS scan, no 2000-doc
    // hydration). Stats stay global (unfiltered) per existing contract.
    // skipStoreHours guards the afterRead store-hours loop on every populated
    // merchant — the table renders only outletName + vendor name/logo.
    // See performance.md §12.
    const [paginated, stats] = await Promise.all([
      payload.find({
        collection: 'orders',
        where: queryWhere as any,
        page,
        limit,
        sort,
        depth: 2,
        overrideAccess: true,
        context: { skipStoreHours: true },
      }),
      getOrdersStats(payload),
    ])

    const orderDocs = paginated.docs as unknown as Record<string, any>[]
    const vendorIds = Array.from(new Set(
      orderDocs
        .map((order) => {
          const merchant = order.merchant
          return merchant && typeof merchant === 'object'
            ? relationshipId((merchant as Record<string, unknown>).vendor)
            : null
        })
        .filter((id): id is number => id !== null),
    ))
    const orderIds = Array.from(new Set(
      orderDocs
        .map((order) => relationshipId(order.id))
        .filter((id): id is number => id !== null),
    ))
    const [vendorRes, paymentRows] = await Promise.all([
      vendorIds.length
        ? payload.find({
            collection: 'vendors',
            where: { id: { in: vendorIds } },
            limit: vendorIds.length,
            depth: 1,
            overrideAccess: true,
            pagination: false,
            select: { businessName: true, logo: true },
          } as any)
        : Promise.resolve({ docs: [] }),
      orderIds.length
        ? oRows(
            payload,
            sql`SELECT order_id,
                  CASE
                    WHEN BOOL_OR(status::text = 'paid') THEN 'paid'
                    ELSE (ARRAY_AGG(LOWER(status::text) ORDER BY created_at DESC, id DESC))[1]
                  END AS payment_status,
                  (ARRAY_AGG(
                    NULLIF(TRIM(payment_method), '')
                    ORDER BY
                      CASE WHEN status::text = 'paid' THEN 0 WHEN status::text = 'refunded' THEN 1 ELSE 2 END,
                      paid_at DESC NULLS LAST, created_at DESC, id DESC
                  ))[1] AS payment_method
                FROM transactions
                WHERE order_id IN (${sql.join(orderIds.map((id) => sql`${id}`), sql`, `)})
                  AND COALESCE(transaction_type::text, 'order') <> 'priority_fee'
                GROUP BY order_id`,
          )
        : Promise.resolve([]),
    ])
    const vendorMap = new Map<string, Record<string, any>>()
    for (const vendor of (vendorRes.docs as Record<string, any>[]) || []) {
      vendorMap.set(String(vendor.id), vendor)
    }
    const paymentMethodByOrder = new Map<string, string>()
    const paymentStatusByOrder = new Map<string, string>()
    for (const row of paymentRows) {
      if (typeof row.payment_status === 'string') {
        paymentStatusByOrder.set(String(row.order_id), row.payment_status)
      }
      if (typeof row.payment_method === 'string') {
        paymentMethodByOrder.set(String(row.order_id), row.payment_method)
      }
    }

    const docs = orderDocs.map((order) => {
      const merchant = order.merchant
      const vendorId = merchant && typeof merchant === 'object'
        ? relationshipId((merchant as Record<string, unknown>).vendor)
        : null
      const vendor = vendorId !== null ? vendorMap.get(String(vendorId)) : null
      const enrichedOrder =
        vendor && merchant && typeof merchant === 'object'
          ? { ...order, merchant: { ...merchant, vendor } }
          : order
      return sanitizeOrderDoc({
        ...enrichedOrder,
        payment_method: paymentMethodByOrder.get(String(order.id)) ?? null,
        payment_status: paymentStatusByOrder.get(String(order.id)) ?? 'unpaid',
      })
    })

    const { totalAll, paidOrderCount, statusBreakdown, fulfillmentBreakdown, deliveryStatusBreakdown, totalRevenue } = stats
    const avgOrderValue = paidOrderCount > 0 ? totalRevenue / paidOrderCount : 0
    const filteredTotal = typeof paginated.totalDocs === 'number' ? paginated.totalDocs : docs.length

    const responseBody = {
      docs,
      pagination: {
        page: paginated.page,
        limit: paginated.limit,
        totalDocs: paginated.totalDocs,
        totalPages: paginated.totalPages,
        hasNextPage: paginated.hasNextPage,
        hasPrevPage: paginated.hasPrevPage,
      },
      stats: {
        totalAll,
        filteredTotal,
        statusBreakdown,
        fulfillmentBreakdown,
        deliveryStatusBreakdown,
        totalRevenue,
        avgOrderValue,
      },
      meta: { generatedAt: new Date().toISOString(), sort, search },
    }
    return responseBody
  } catch (err: unknown) {
    console.error('[admin/orders] list build error:', err)
    throw err
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = await getPayload({ config: configPromise })
    const admin = await authenticateAdmin(payload, request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized: admin authentication required' }, { status: 401 })

    let body: Record<string, any>
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
    }

    const customer = body.customer ?? body.customer_id ?? null
    const merchant = body.merchant ?? body.merchant_id ?? null
    if (customer == null || customer === '') return NextResponse.json({ error: 'customer is required' }, { status: 400 })
    if (merchant == null || merchant === '') return NextResponse.json({ error: 'merchant is required' }, { status: 400 })

    const status = str(body.status, 'pending').toLowerCase()
    if (!STATUS_SET.has(status)) return NextResponse.json({ error: `Invalid status: ${body.status}` }, { status: 400 })

    const fulfillmentType = str(body.fulfillment_type || body.fulfillmentType, '')
    if (!FULFILLMENT_SET.has(fulfillmentType))
      return NextResponse.json({ error: 'fulfillment_type is required (delivery|pickup)' }, { status: 400 })

    const deliveryStatus = str(body.delivery_status, 'none').toLowerCase()
    if (!DELIVERY_STATUS_SET.has(deliveryStatus))
      return NextResponse.json({ error: `Invalid delivery_status: ${body.delivery_status}` }, { status: 400 })

    const data: Record<string, any> = {
      customer: typeof customer === 'object' ? customer : Number(customer),
      merchant: typeof merchant === 'object' ? merchant : Number(merchant),
      status,
      fulfillment_type: fulfillmentType,
      subtotal: num(body.subtotal, 0),
      delivery_fee: num(body.delivery_fee, 0),
      platform_fee: num(body.platform_fee, 0),
      priority_fee: num(body.priority_fee, 0),
      discount_total: num(body.discount_total, 0),
      total: num(body.total, 0),
      coupon_code: optionalString(body.coupon_code),
      free_delivery_applied: !!body.free_delivery_applied,
      notes: optionalString(body.notes),
      placed_at: optionalString(body.placed_at) || new Date().toISOString(),
      lalamove_order_id: optionalString(body.lalamove_order_id),
      delivery_service_type: optionalString(body.delivery_service_type) || 'MOTORCYCLE',
      delivery_status: deliveryStatus,
      delivery_tracking_link: optionalString(body.delivery_tracking_link),
    }
    if (Number.isNaN(data.customer) || Number.isNaN(data.merchant))
      return NextResponse.json({ error: 'customer and merchant must be valid IDs' }, { status: 400 })

    const created = await payload.create({
      collection: 'orders',
      data: data as any,
      depth: 2,
      overrideAccess: true,
    })
    // Bust list cache (all admins / query variants) so the new order shows immediately.
    // Order items embed order data, so bust that aggregate too.
    await bustOrdersCache()
    await bustOrderItemsCache()
    return NextResponse.json(
      { success: true, message: 'Order created successfully', doc: sanitizeOrderDoc(created as Record<string, any>) },
      { status: 201 },
    )
  } catch (err: any) {
    console.error('[admin/orders] POST error:', err)
    const message = err?.message || 'Failed to create order'
    // Collection beforeValidate invariant (total mismatch) surfaces here
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
