/**
 * @file apps/cms/src/app/api/admin/orders/[id]/route.ts
 * @description BFF for single order (detail + status update) - admin-only safe boundary.
 * GET  /api/admin/orders/[id] -> sanitized order + aggregates
 * PATCH /api/admin/orders/[id] -> whitelist status/notes/delivery_status + auto audit trail
 */

import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { authenticateAdmin } from '@/utils/mediaLibrary'
import { withAdminRequestSlot } from '@/utils/adminRequestGate'
import { bustOrderItemsCache, bustOrdersCache, getOrBuildDashboard } from '@/utils/dashboardCache'
import { getOrderRealtimeChannelName } from '@/utils/supabaseNotifications'
import {
  ORDER_PAYMENT_STATUSES,
  OrderPaymentStatusError,
  setOrderPaymentStatus,
  type OrderPaymentStatus,
} from '@/services/orderPaymentStatus'
import { buildPriorityFeeHistory, type PriorityFeeTransaction } from '@/services/priorityFeeHistory'

function optionalString(v: unknown): string | null {
  return typeof v === 'string' ? v.trim() || null : null
}
function str(v: unknown, fb = ''): string {
  return typeof v === 'string' ? v : fb
}
function num(v: unknown, fb = 0): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string') {
    const n = Number(v)
    return Number.isFinite(n) ? n : fb
  }
  return fb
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
      vendor = { id: vid, businessName: str(v.businessName, ''), logo: sanitizeMediaRef(v.logo) }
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
        profilePicture: sanitizeMediaRef(u.profilePicture),
      }
    }
  } else if (rawUser != null) {
    const uid = Number(rawUser)
    if (!Number.isNaN(uid)) user = { id: uid, email: str(c.email, ''), firstName: '', lastName: '', phone: null }
  }
  return { id, email: str(c.email, user ? str((user as any).email, '') : ''), user }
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
    merchant: sanitizeMerchantBrief(raw.merchant),
    customer: sanitizeCustomerBrief(raw.customer),
    createdAt: String(raw.createdAt ?? ''),
    updatedAt: String(raw.updatedAt ?? ''),
  }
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
const FULFILLMENT_SET = new Set(['delivery', 'pickup'])

async function fetchAggregates(payload: any, orderId: number | string) {
  const [
    itemsRes,
    bookingRes,
    locationRes,
    transactionsRes,
    priorityFeeTransactionsRes,
    trackingRes,
    discountsRes,
    reviewsRes,
  ] =
    await Promise.all([
      payload.find({
        collection: 'order-items',
        where: { order: { equals: orderId } },
        depth: 1,
        limit: 500,
        pagination: false,
        overrideAccess: true,
      } as any).catch(() => ({ docs: [] } as any)),
      payload.find({
        collection: 'delivery-bookings',
        where: { order: { equals: orderId } },
        depth: 0,
        limit: 1,
        overrideAccess: true,
      } as any).catch(() => ({ docs: [] } as any)),
      payload.find({
        collection: 'delivery-locations',
        where: { order: { equals: orderId } },
        depth: 0,
        limit: 1,
        overrideAccess: true,
      } as any).catch(() => ({ docs: [] } as any)),
      payload.find({
        collection: 'transactions',
        where: { order: { equals: orderId } },
        depth: 0,
        limit: 50,
        pagination: false,
        overrideAccess: true,
      } as any).catch(() => ({ docs: [] } as any)),
      payload.find({
        collection: 'transactions',
        where: {
          and: [
            { order: { equals: orderId } },
            { transaction_type: { equals: 'priority_fee' } },
          ],
        },
        sort: '-id',
        depth: 0,
        limit: 500,
        pagination: false,
        overrideAccess: true,
        select: {
          id: true,
          amount: true,
          currency: true,
          payment_method: true,
          transaction_type: true,
          priority_fee_total: true,
          priority_fee_fulfillment_status: true,
          status: true,
          paid_at: true,
          createdAt: true,
        },
      } as any),
      payload.find({
        collection: 'order-tracking',
        where: { order: { equals: orderId } },
        sort: '-timestamp',
        limit: 20,
        depth: 0,
        overrideAccess: true,
      } as any).catch(() => ({ docs: [] } as any)),
      payload.find({
        collection: 'order-discounts',
        where: { order: { equals: orderId } },
        depth: 0,
        limit: 50,
        pagination: false,
        overrideAccess: true,
      } as any).catch(() => ({ docs: [] } as any)),
      payload.find({
        collection: 'reviews',
        where: { order: { equals: orderId } },
        depth: 0,
        limit: 5,
        overrideAccess: true,
      } as any).catch(() => ({ docs: [] } as any)),
    ])

  const items = ((itemsRes as any).docs as any[]).map((it: any) => ({
    id: it.id,
    product_name_snapshot: str(it.product_name_snapshot, ''),
    price_at_purchase: num(it.price_at_purchase, 0),
    quantity: num(it.quantity, 0),
    total_price: num(it.total_price, 0),
    options_snapshot: it.options_snapshot ?? null,
    merchant_product: it.merchant_product ?? null,
    product: it.product ?? null,
    createdAt: String(it.createdAt ?? ''),
    updatedAt: String(it.updatedAt ?? ''),
  }))

  const bookingRaw = ((bookingRes as any).docs as any[])[0] || null
  const booking = bookingRaw
    ? {
        id: bookingRaw.id,
        lalamove_order_id: optionalString(bookingRaw.lalamove_order_id),
        lalamove_quotation_id: optionalString(bookingRaw.lalamove_quotation_id),
        share_link: optionalString(bookingRaw.share_link),
        service_type: str(bookingRaw.service_type, 'MOTORCYCLE'),
        status: str(bookingRaw.status, 'pending'),
        lalamove_raw_status: optionalString(bookingRaw.lalamove_raw_status),
        delivery_fee: bookingRaw.delivery_fee != null ? num(bookingRaw.delivery_fee, 0) : null,
        currency: str(bookingRaw.currency, 'PHP'),
        driver_name: optionalString(bookingRaw.driver_name),
        driver_phone: optionalString(bookingRaw.driver_phone),
        driver_plate_number: optionalString(bookingRaw.driver_plate_number),
        driver_photo_url: optionalString(bookingRaw.driver_photo_url),
        pickup_address: optionalString(bookingRaw.pickup_address),
        dropoff_address: optionalString(bookingRaw.dropoff_address),
        distance_meters: bookingRaw.distance_meters != null ? num(bookingRaw.distance_meters, 0) : null,
        createdAt: String(bookingRaw.createdAt ?? ''),
        updatedAt: String(bookingRaw.updatedAt ?? ''),
      }
    : null

  const locationRaw = ((locationRes as any).docs as any[])[0] || null
  const location = locationRaw
    ? {
        id: locationRaw.id,
        formatted_address: str(locationRaw.formatted_address, ''),
        coordinates: locationRaw.coordinates ?? null,
        street: optionalString(locationRaw.street),
        floor_unit_room: optionalString(locationRaw.floor_unit_room),
        delivery_instructions: optionalString(locationRaw.delivery_instructions),
        notes: optionalString(locationRaw.notes),
        contact_name: optionalString(locationRaw.contact_name),
        contact_phone: optionalString(locationRaw.contact_phone),
        label: optionalString(locationRaw.label),
        merchant_formatted_address: optionalString(locationRaw.merchant_formatted_address),
        merchant_coordinates: locationRaw.merchant_coordinates ?? null,
      }
    : null

  const transactions = ((transactionsRes as any).docs as any[]).map((t: any) => ({
    id: t.id,
    payment_intent_id: optionalString(t.payment_intent_id),
    payment_method: optionalString(t.payment_method),
    amount: num(t.amount, 0),
    currency: str(t.currency, 'PHP'),
    status: str(t.status, 'pending'),
    paid_at: t.paid_at ? String(t.paid_at) : null,
    createdAt: String(t.createdAt ?? ''),
  }))
  const priorityFeeSummary = buildPriorityFeeHistory(
    (priorityFeeTransactionsRes as any).docs as PriorityFeeTransaction[],
  )
  const isPaid = transactions.some((t: any) => String(t.status).toLowerCase() === 'paid')

  const trackingHistory = ((trackingRes as any).docs as any[]).map((tr: any) => ({
    id: tr.id,
    status: str(tr.status, ''),
    timestamp: tr.timestamp ? String(tr.timestamp) : String(tr.createdAt ?? ''),
    actor: tr.actor ?? null,
    description: optionalString(tr.description),
    createdAt: String(tr.createdAt ?? ''),
  }))

  const discounts = ((discountsRes as any).docs as any[]).map((d: any) => ({
    id: d.id,
    code: str(d.code, ''),
    amount_off: num(d.amount_off, 0),
    type: str(d.type, 'fixed'),
    coupon: d.coupon ?? null,
    food_discount: num(d.food_discount, 0),
    delivery_discount: num(d.delivery_discount, 0),
    funded_by: str(d.funded_by, 'platform'),
    vendor_share_pct: num(d.vendor_share_pct, 0),
    platform_share: num(d.platform_share, 0),
    vendor_share: num(d.vendor_share, 0),
    source: str(d.source, 'coupon'),
  }))

  const reviewRaw = ((reviewsRes as any).docs as any[])[0] || null
  const review = reviewRaw
    ? {
        id: reviewRaw.id,
        merchant_rating: num(reviewRaw.merchant_rating, 0),
        driver_rating: reviewRaw.driver_rating != null ? num(reviewRaw.driver_rating, 0) : null,
        comment: optionalString(reviewRaw.comment),
        is_public: !!reviewRaw.is_public,
        createdAt: String(reviewRaw.createdAt ?? ''),
      }
    : null

  return {
    items,
    booking,
    location,
    transactions,
    ...priorityFeeSummary,
    isPaid,
    trackingHistory,
    discounts,
    review,
  }
}

function buildAggregatedDoc(orderRaw: Record<string, any>, agg: Awaited<ReturnType<typeof fetchAggregates>>) {
  const base = sanitizeOrderDoc(orderRaw)
  return {
    ...base,
    items: agg.items,
    booking: agg.booking,
    location: agg.location,
    priorityFeeHistory: agg.priorityFeeHistory,
    priorityFeeAddedTotal: agg.priorityFeeAddedTotal,
    payment: { isPaid: agg.isPaid, transactions: agg.transactions },
    trackingHistory: agg.trackingHistory,
    discounts: agg.discounts,
    review: agg.review,
  }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const payload = await getPayload({ config: configPromise })
    const admin = await authenticateAdmin(payload, request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized: admin authentication required' }, { status: 401 })

    const numericId = Number(id)
    const docId: number | string = Number.isFinite(numericId) ? numericId : id

    const cacheKey = `admin:orders:detail:v5:${String(docId)}`
    const { data, status } = await getOrBuildDashboard(
      cacheKey,
      20,
      () => withAdminRequestSlot(async () => {
        let doc: Record<string, any>
        try {
          doc = (await payload.findByID({
            collection: 'orders',
            id: docId as number,
            depth: 2,
            overrideAccess: true,
          })) as unknown as Record<string, any>
        } catch (e: any) {
          throw Object.assign(new Error('Order not found'), { status: 404, details: e?.message })
        }
        if (!doc) throw Object.assign(new Error('Order not found'), { status: 404 })

        const merchant = doc.merchant
        const vendorRef =
          merchant && typeof merchant === 'object'
            ? (merchant as Record<string, any>).vendor
            : null
        const vendorId = Number(
          vendorRef && typeof vendorRef === 'object'
            ? (vendorRef as Record<string, unknown>).id
            : vendorRef,
        )
        if (merchant && typeof merchant === 'object' && Number.isSafeInteger(vendorId) && vendorId > 0) {
          const vendors = await payload.find({
            collection: 'vendors',
            where: { id: { equals: vendorId } },
            limit: 1,
            depth: 1,
            overrideAccess: true,
            pagination: false,
            select: { businessName: true, logo: true },
          } as any)
          const vendor = vendors.docs[0]
          if (vendor) {
            doc = { ...doc, merchant: { ...merchant, vendor } }
          }
        }

        const customer = doc.customer && typeof doc.customer === 'object'
          ? doc.customer as Record<string, any>
          : null
        const userRef = customer?.user
        const userId =
          userRef && typeof userRef === 'object'
            ? (userRef as Record<string, unknown>).id
            : userRef
        const numericUserId = Number(userId)
        if (customer && Number.isSafeInteger(numericUserId) && numericUserId > 0) {
          const userProfile = await payload.findByID({
            collection: 'users',
            id: numericUserId,
            depth: 1,
            overrideAccess: true,
            select: { profilePicture: true },
          })
          const rawUser = userRef && typeof userRef === 'object'
            ? userRef as Record<string, any>
            : { id: numericUserId }
          doc = {
            ...doc,
            customer: {
              ...customer,
              user: { ...rawUser, profilePicture: userProfile.profilePicture },
            },
          }
        }
        const orderUpdateChannel =
          typeof userId === 'string' || typeof userId === 'number'
            ? getOrderRealtimeChannelName(userId)
            : null

        const agg = await fetchAggregates(payload, doc.id)
        return { doc: buildAggregatedDoc(doc, agg), orderUpdateChannel }
      }),
      { bypassCache: request.nextUrl.searchParams.get('refresh') === 'true' },
    )
    return NextResponse.json(data, { headers: { 'X-Orders-Cache': status } })
  } catch (err: any) {
    if (err instanceof Error && (err as unknown as { status?: number }).status === 404) {
      return NextResponse.json({ error: 'Order not found', details: (err as unknown as { details?: unknown }).details }, { status: 404 })
    }
    console.error('[admin/orders/[id]] GET error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load order' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const payload = await getPayload({ config: configPromise })
    const admin = await authenticateAdmin(payload, request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized: admin authentication required' }, { status: 401 })

    let body: Record<string, any>
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    const numericId = Number(id)
    const docId: number | string = Number.isFinite(numericId) ? numericId : id

    const patch: Record<string, any> = {}
    let paymentStatus: OrderPaymentStatus | undefined
    if (body.payment_status !== undefined) {
      const value = typeof body.payment_status === 'string'
        ? body.payment_status.trim().toLowerCase()
        : ''
      const matchedStatus = ORDER_PAYMENT_STATUSES.find((status) => status === value)
      if (!matchedStatus) {
        return NextResponse.json(
          { error: `payment_status must be one of ${ORDER_PAYMENT_STATUSES.join(', ')}` },
          { status: 400 },
        )
      }
      paymentStatus = matchedStatus
    }

    if (typeof body.status === 'string') {
      const v = body.status.trim().toLowerCase()
      if (!STATUS_SET.has(v)) {
        return NextResponse.json(
          { error: `status must be one of ${Array.from(STATUS_SET).join(', ')}` },
          { status: 400 },
        )
      }
      patch.status = v
    }
    if (body.fulfillment_type !== undefined && body.fulfillment_type !== null && body.fulfillment_type !== '') {
      if (typeof body.fulfillment_type !== 'string') {
        return NextResponse.json({ error: 'fulfillment_type must be a string' }, { status: 400 })
      }
      const v = body.fulfillment_type.trim().toLowerCase()
      if (!FULFILLMENT_SET.has(v)) {
        return NextResponse.json(
          { error: `fulfillment_type must be one of ${Array.from(FULFILLMENT_SET).join(', ')}` },
          { status: 400 },
        )
      }
      patch.fulfillment_type = v
    }
    if (body.delivery_status !== undefined && body.delivery_status !== null && body.delivery_status !== '') {
      if (typeof body.delivery_status === 'string') {
        const v = body.delivery_status.trim().toLowerCase()
        if (!DELIVERY_STATUS_SET.has(v)) {
          return NextResponse.json(
            { error: `delivery_status must be one of ${Array.from(DELIVERY_STATUS_SET).join(', ')}` },
            { status: 400 },
          )
        }
        patch.delivery_status = v
      }
    }
    if (body.notes !== undefined) {
      patch.notes = typeof body.notes === 'string' ? (body.notes.trim() || null) : null
    }
    if (body.customer !== undefined && body.customer !== null && body.customer !== '') {
      const cid = typeof body.customer === 'object' ? Number((body.customer as any).id) : Number(body.customer)
      if (!Number.isFinite(cid)) return NextResponse.json({ error: 'customer must be a valid ID' }, { status: 400 })
      patch.customer = cid
    }
    if (body.merchant !== undefined && body.merchant !== null && body.merchant !== '') {
      const mid = typeof body.merchant === 'object' ? Number((body.merchant as any).id) : Number(body.merchant)
      if (!Number.isFinite(mid)) return NextResponse.json({ error: 'merchant must be a valid ID' }, { status: 400 })
      patch.merchant = mid
    }
    const MONEY_KEYS = ['subtotal', 'delivery_fee', 'platform_fee', 'priority_fee', 'discount_total', 'total'] as const
    let touchesMoney = false
    for (const k of MONEY_KEYS) {
      if (body[k] !== undefined && body[k] !== null && body[k] !== '') {
        const n = Number(body[k])
        if (!Number.isFinite(n) || n < 0)
          return NextResponse.json({ error: `${k} must be a non-negative number` }, { status: 400 })
        patch[k] = n
        touchesMoney = true
      }
    }
    if (body.coupon_code !== undefined) {
      patch.coupon_code = typeof body.coupon_code === 'string' ? (body.coupon_code.trim() || null) : null
    }
    if (body.free_delivery_applied !== undefined) {
      patch.free_delivery_applied = !!body.free_delivery_applied
    }
    if (body.placed_at !== undefined && body.placed_at !== null && body.placed_at !== '') {
      const t = new Date(body.placed_at).getTime()
      if (Number.isNaN(t)) return NextResponse.json({ error: 'placed_at must be a valid date' }, { status: 400 })
      patch.placed_at = new Date(body.placed_at).toISOString()
    }
    if (body.delivery_service_type !== undefined) {
      patch.delivery_service_type =
        typeof body.delivery_service_type === 'string' && body.delivery_service_type.trim()
          ? body.delivery_service_type.trim()
          : 'MOTORCYCLE'
    }
    if (body.lalamove_order_id !== undefined) {
      patch.lalamove_order_id =
        typeof body.lalamove_order_id === 'string' ? (body.lalamove_order_id.trim() || null) : null
    }
    if (body.delivery_tracking_link !== undefined) {
      patch.delivery_tracking_link =
        typeof body.delivery_tracking_link === 'string' ? (body.delivery_tracking_link.trim() || null) : null
    }

    if (Object.keys(patch).length === 0 && paymentStatus === undefined) {
      return NextResponse.json({ error: 'Nothing to update. Provide order fields to change.' }, { status: 400 })
    }

    // Totals guard (mirrors collection beforeValidate invariant on create):
    // whenever money legs change, total must equal subtotal + fees - discounts.
    if (touchesMoney) {
      let current: Record<string, any> | null = null
      try {
        current = (await payload.findByID({
          collection: 'orders',
          id: docId as number,
          depth: 0,
          overrideAccess: true,
        })) as unknown as Record<string, any>
      } catch {
        return NextResponse.json({ error: 'Order not found' }, { status: 404 })
      }
      const leg = (k: string) => (patch[k] !== undefined ? Number(patch[k]) : Number(current?.[k] ?? 0) || 0)
      const expected = leg('subtotal') + leg('delivery_fee') + leg('platform_fee') + leg('priority_fee') - leg('discount_total')
      if (Math.abs(leg('total') - expected) > 0.01) {
        return NextResponse.json(
          { error: `Order total mismatch: expected ${expected.toFixed(2)} (subtotal + fees - discounts) but got ${leg('total').toFixed(2)}` },
          { status: 400 },
        )
      }
    }

    if (paymentStatus) {
      try {
        await setOrderPaymentStatus(payload, docId, paymentStatus)
      } catch (error) {
        if (error instanceof OrderPaymentStatusError) {
          return NextResponse.json({ error: error.message }, { status: error.status })
        }
        throw error
      }
    }

    let updated: Record<string, any>
    try {
      updated = Object.keys(patch).length
        ? (await payload.update({
            collection: 'orders',
            id: docId as number,
            data: patch as any,
            depth: 2,
            overrideAccess: true,
          })) as unknown as Record<string, any>
        : (await payload.findByID({
            collection: 'orders',
            id: docId as number,
            depth: 2,
            overrideAccess: true,
          })) as unknown as Record<string, any>
    } catch (e: any) {
      const msg = e?.message || 'Failed to update order'
      const lower = String(msg).toLowerCase()
      if (lower.includes('unique') || lower.includes('duplicate') || lower.includes('already exists')) {
        return NextResponse.json({ error: 'Duplicate value violates unique constraint', details: msg }, { status: 409 })
      }
      return NextResponse.json({ error: msg, details: e?.data || e?.errors }, { status: 400 })
    }

    // auto audit trail: create order-tracking entry if status changed
    if (patch.status) {
      try {
        await payload.create({
          collection: 'order-tracking',
          data: {
            order: updated.id,
            status: patch.status,
            timestamp: new Date().toISOString(),
            actor: admin.id,
            description:
              typeof body.description === 'string' && body.description.trim()
                ? body.description.trim()
                : `Admin changed status to ${patch.status}`,
          } as any,
          overrideAccess: true,
        })
      } catch {
        // ignore audit failures
      }
    }

    const agg = await fetchAggregates(payload, updated.id)
    const sanitized = buildAggregatedDoc(updated, agg)
    // Bust list cache so the update reflects immediately on /orders.
    // Order items embed order data, so bust that aggregate too.
    await bustOrdersCache()
    await bustOrderItemsCache()
    return NextResponse.json({ success: true, message: 'Order updated successfully', doc: sanitized })
  } catch (err: any) {
    console.error('[admin/orders/[id]] PATCH error:', err)
    return NextResponse.json({ error: err?.message || 'Update failed' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const payload = await getPayload({ config: configPromise })
    const admin = await authenticateAdmin(payload, request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized: admin authentication required' }, { status: 401 })

    const numericId = Number(id)
    const docId: number | string = Number.isFinite(numericId) ? numericId : id
    await payload.delete({
      collection: 'orders',
      id: docId as number,
      overrideAccess: true,
    })
    await Promise.all([bustOrdersCache(), bustOrderItemsCache()])

    return NextResponse.json({ success: true, message: 'Order deleted successfully', id: docId })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to delete order'
    console.error('[admin/orders/[id]] DELETE error:', error)
    const errorStatus =
      typeof error === 'object' && error !== null && 'status' in error &&
      typeof error.status === 'number' && error.status >= 400 && error.status <= 599
        ? error.status
        : 500
    const status = message.includes('paid or refunded transaction') || message.includes('refund history cannot be deleted')
      ? 409
      : errorStatus
    return NextResponse.json({ error: message }, { status })
  }
}
