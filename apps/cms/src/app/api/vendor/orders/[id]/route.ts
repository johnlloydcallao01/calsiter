import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { bustOrderItemsCache, bustOrdersCache } from '@/utils/dashboardCache'
import {
  ORDER_PAYMENT_STATUSES,
  OrderPaymentStatusError,
  setOrderPaymentStatus,
  type OrderPaymentStatus,
} from '@/services/orderPaymentStatus'
import {
  buildVendorOrderData,
  findVendorOrder,
  isVendorCustomer,
  parseVendorOrderId,
  resolveVendorOrderScope,
  sanitizeVendorOrderDoc,
  VendorOrderError,
} from '../_lib'

export const dynamic = 'force-dynamic'

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function optionalString(value: unknown): string | null {
  return typeof value === 'string' ? value.trim() || null : null
}

function num(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return fallback
}

async function buildVendorOrderDetail(
  payload: Awaited<ReturnType<typeof getPayload>>,
  order: Record<string, any>,
) {
  const orderId = Number(order.id)
  const [itemsRes, transactionsRes, trackingRes, discountsRes] = await Promise.all([
    payload.find({
      collection: 'order-items',
      where: { order: { equals: orderId } },
      depth: 0,
      limit: 500,
      pagination: false,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'transactions',
      where: { order: { equals: orderId } },
      sort: '-createdAt',
      depth: 0,
      limit: 50,
      pagination: false,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'order-tracking',
      where: { order: { equals: orderId } },
      sort: '-timestamp',
      limit: 20,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'order-discounts',
      where: { order: { equals: orderId } },
      depth: 0,
      limit: 50,
      pagination: false,
      overrideAccess: true,
    }),
  ])

  const items = (itemsRes.docs as Record<string, any>[]).map((item) => ({
    id: item.id,
    product_name_snapshot: str(item.product_name_snapshot, 'Item'),
    price_at_purchase: num(item.price_at_purchase),
    quantity: num(item.quantity),
    total_price: num(item.total_price),
    options_snapshot: item.options_snapshot ?? null,
  }))
  const transactions = (transactionsRes.docs as Record<string, any>[]).map((transaction) => ({
    id: transaction.id,
    transaction_type: str(transaction.transaction_type, 'order'),
    payment_method: optionalString(transaction.payment_method),
    amount: num(transaction.amount),
    currency: str(transaction.currency, 'PHP'),
    status: str(transaction.status, 'pending'),
    paid_at: transaction.paid_at ? String(transaction.paid_at) : null,
    createdAt: String(transaction.createdAt ?? ''),
  }))
  const orderTransactions = transactions.filter((transaction) => transaction.transaction_type !== 'priority_fee')
  const paymentStatus = orderTransactions.some((transaction) => transaction.status.toLowerCase() === 'paid')
    ? 'paid'
    : orderTransactions[0]?.status.toLowerCase() || 'unpaid'
  const trackingHistory = (trackingRes.docs as Record<string, any>[]).map((entry) => ({
    id: entry.id,
    status: str(entry.status),
    timestamp: entry.timestamp ? String(entry.timestamp) : String(entry.createdAt ?? ''),
    description: optionalString(entry.description),
  }))
  const discounts = (discountsRes.docs as Record<string, any>[]).map((discount) => ({
    id: discount.id,
    code: optionalString(discount.code),
    amount_off: num(discount.amount_off),
    funded_by: optionalString(discount.funded_by),
  }))

  const base = sanitizeVendorOrderDoc(order)
  const customer = base.customer as Record<string, unknown> | null
  const customerUser =
    order.customer && typeof order.customer === 'object' && order.customer.user && typeof order.customer.user === 'object'
      ? order.customer.user as Record<string, unknown>
      : null

  return {
    ...base,
    payment_status: paymentStatus,
    customer: customer ? { ...customer, phone: optionalString(customerUser?.phone) } : null,
    items,
    payment: {
      isPaid: transactions.some((transaction) => transaction.status.toLowerCase() === 'paid'),
      transactions,
    },
    trackingHistory,
    discounts,
  }
}

function errorResponse(error: unknown) {
  if (error instanceof VendorOrderError) {
    return NextResponse.json({ error: error.message }, { status: error.status })
  }
  return null
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const [{ id }, payload] = await Promise.all([params, getPayload({ config: configPromise })])
    const { merchantIds } = await resolveVendorOrderScope(payload, request)
    const orderId = parseVendorOrderId(id)
    const order = await findVendorOrder(payload, orderId, merchantIds)
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })

    return NextResponse.json({ doc: await buildVendorOrderDetail(payload, order) })
  } catch (error) {
    const response = errorResponse(error)
    if (response) return response
    console.error('[vendor/orders/[id]] GET error:', error)
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed to load order' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const [{ id }, payload] = await Promise.all([params, getPayload({ config: configPromise })])
    const { authUser, merchantIds } = await resolveVendorOrderScope(payload, request)
    const orderId = parseVendorOrderId(id)
    const current = await findVendorOrder(payload, orderId, merchantIds)
    if (!current) return NextResponse.json({ error: 'Order not found' }, { status: 404 })

    let input: unknown
    try {
      input = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    let orderInput = input
    let paymentStatus: OrderPaymentStatus | undefined
    if (input && typeof input === 'object' && !Array.isArray(input)) {
      const requestBody = input as Record<string, unknown>
      if (Object.prototype.hasOwnProperty.call(requestBody, 'payment_status')) {
        const value = typeof requestBody.payment_status === 'string'
          ? requestBody.payment_status.trim().toLowerCase()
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
      const orderFields = { ...requestBody }
      delete orderFields.payment_status
      orderInput = orderFields
    }

    const { data, description } = buildVendorOrderData(orderInput, current)
    if (Object.keys(data).length === 0 && paymentStatus === undefined) {
      return NextResponse.json({ error: 'Nothing to update. Provide order fields to change.' }, { status: 400 })
    }
    if (data.merchant !== undefined && !merchantIds.includes(Number(data.merchant))) {
      return NextResponse.json({ error: 'Forbidden: outlet does not belong to vendor' }, { status: 403 })
    }
    if (current.status === 'cancelled' && data.status !== undefined && data.status !== 'cancelled') {
      return NextResponse.json({ error: 'Cancelled orders cannot be reopened.' }, { status: 409 })
    }
    if (current.status === 'delivered' && data.status === 'cancelled') {
      return NextResponse.json({ error: 'Delivered orders cannot be cancelled.' }, { status: 409 })
    }
    if (data.customer !== undefined && !(await isVendorCustomer(payload, Number(data.customer), merchantIds))) {
      return NextResponse.json({ error: 'Forbidden: customer has no order at this vendor’s outlets' }, { status: 403 })
    }

    if (paymentStatus) {
      try {
        await setOrderPaymentStatus(payload, orderId, paymentStatus)
      } catch (error) {
        if (error instanceof OrderPaymentStatusError) {
          return NextResponse.json({ error: error.message }, { status: error.status })
        }
        throw error
      }
    }

    const updateData: Record<string, unknown> = { ...data }

    const updated = Object.keys(updateData).length
      ? (await payload.update({
          collection: 'orders',
          id: orderId,
          data: updateData as any,
          depth: 2,
          overrideAccess: true,
        })) as Record<string, any>
      : current

    let warning: string | undefined
    if (data.status !== undefined && data.status !== current.status) {
      try {
        await payload.create({
          collection: 'order-tracking',
          data: {
            order: updated.id,
            status: data.status,
            timestamp: new Date().toISOString(),
            actor: authUser.id,
            description: description || `Vendor changed status to ${String(data.status)}`,
          } as any,
          overrideAccess: true,
        })
      } catch (error) {
        console.error('[vendor/orders/[id]] status tracking creation failed:', error)
        warning = 'Order updated, but its status history could not be saved.'
      }
    }

    await bustOrdersCache()
    await bustOrderItemsCache()
    const doc = await buildVendorOrderDetail(payload, updated)
    return NextResponse.json({ success: true, message: 'Order updated successfully', doc, warning })
  } catch (error: any) {
    const response = errorResponse(error)
    if (response) return response
    console.error('[vendor/orders/[id]] PATCH error:', error)
    const status = error?.status === 409 ? 409 : 400
    return NextResponse.json({ error: error?.message || 'Failed to update order' }, { status })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const [{ id }, payload] = await Promise.all([params, getPayload({ config: configPromise })])
    const { merchantIds } = await resolveVendorOrderScope(payload, request)
    const orderId = parseVendorOrderId(id)
    const order = await findVendorOrder(payload, orderId, merchantIds)
    if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })

    try {
      await payload.delete({
        collection: 'orders',
        id: orderId,
        overrideAccess: true,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete order'
      if (message.includes('paid or refunded transaction')) {
        return NextResponse.json({ error: message }, { status: 409 })
      }
      throw error
    }

    await bustOrdersCache()
    await bustOrderItemsCache()
    return NextResponse.json({ success: true, message: 'Order deleted successfully', id: orderId })
  } catch (error: any) {
    const response = errorResponse(error)
    if (response) return response
    console.error('[vendor/orders/[id]] DELETE error:', error)
    return NextResponse.json({ error: error?.message || 'Failed to delete order' }, { status: error?.status || 500 })
  }
}
