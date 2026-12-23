import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { buildOrderPaymentSummary } from '../../../../services/orderPaymentRecovery'
import { buildCustomerOrdersOverview } from '../../../../services/customerOrdersOverview'
import { buildCustomerOrderDetail } from '../../../../services/customerOrderDetail'
import { getOrBuildDashboard } from '../../../../utils/dashboardCache'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const orderId = searchParams.get('orderId')
    const isListView = searchParams.get('view') === 'list' && !orderId

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 })
    }

    const payload = await getPayload({ config: configPromise })

    if (isListView) {
      const startedAt = Date.now()
      const normalizedUserId = Number(userId)
      if (!Number.isSafeInteger(normalizedUserId) || normalizedUserId <= 0) {
        return NextResponse.json({ error: 'userId must be a valid positive integer' }, { status: 400 })
      }
      const bypassCache = searchParams.get('refresh') === 'true'
      const cacheKey = `customer:orders-overview:v1:${normalizedUserId}`
      const { data, status } = await getOrBuildDashboard(
        cacheKey,
        30,
        () => buildCustomerOrdersOverview(payload, normalizedUserId),
        { bypassCache, awaitRedisWrite: false },
      )
      console.info('[orders/aggregate] customer list timing', {
        cacheStatus: status,
        orderCount: data.docs.length,
        durationMs: Date.now() - startedAt,
      })
      return NextResponse.json(data, {
        headers: {
          'Cache-Control': 'private, no-store',
          'X-Customer-Orders-Cache': status,
        },
      })
    }

    // The list query already scopes through customer.user, so it needs no
    // separate customer lookup. Keep the existing detail path unchanged.
    if (!isListView && !orderId) {
      const { docs: customers } = await payload.find({
        collection: 'customers',
        where: { user: { equals: Number(userId) } },
        limit: 1,
        pagination: false,
        overrideAccess: true,
      })
      if (!customers[0]?.id) {
        return NextResponse.json({ docs: [] })
      }
    }

    if (orderId) {
      const normalizedUserId = Number(userId)
      const normalizedOrderId = Number(orderId)
      if (
        !Number.isSafeInteger(normalizedUserId) ||
        normalizedUserId <= 0 ||
        !Number.isSafeInteger(normalizedOrderId) ||
        normalizedOrderId <= 0
      ) {
        return NextResponse.json({ error: 'userId and orderId must be valid positive integers' }, { status: 400 })
      }

      const { docs: ownedOrders } = await payload.find({
        collection: 'orders',
        where: {
          and: [
            { id: { equals: normalizedOrderId } },
            { 'customer.user': { equals: normalizedUserId } },
          ],
        },
        select: { status: true },
        depth: 0,
        limit: 1,
        pagination: false,
        overrideAccess: true,
      })
      if (ownedOrders.length === 0) return NextResponse.json(null)

      const startedAt = Date.now()
      const bypassCache = searchParams.get('refresh') === 'true'
      const cacheKey = `customer:order-detail:v1:${normalizedUserId}:${normalizedOrderId}`
      const { data, status } = await getOrBuildDashboard(
        cacheKey,
        20,
        () => buildCustomerOrderDetail(payload, normalizedUserId, normalizedOrderId),
        { bypassCache, awaitRedisWrite: false },
      )
      console.info('[orders/aggregate] customer detail timing', {
        cacheStatus: status,
        orderId: normalizedOrderId,
        durationMs: Date.now() - startedAt,
      })
      return NextResponse.json(data, {
        headers: {
          'Cache-Control': 'private, no-store',
          'X-Customer-Order-Cache': status,
        },
      })
    }

    // 2. Fetch orders
    const orderWhere: Record<string, any> = { 'customer.user': { equals: Number(userId) } }
    if (orderId) {
      orderWhere.id = { equals: Number(orderId) }
    }
    const { docs: orders } = await payload.find({
      collection: 'orders',
      where: orderWhere,
      sort: '-placed_at',
      depth: isListView ? 3 : 2,
      limit: orderId ? 1 : 100,
      pagination: false,
      ...(isListView ? {
        select: {
          status: true,
          fulfillment_type: true,
          total: true,
          placed_at: true,
          merchant: true,
        },
      } : {}),
      overrideAccess: true,
    })

    if (orders.length === 0) {
      return NextResponse.json(orderId ? null : { docs: [] })
    }

    // 3. Collect order IDs for batch queries
    const orderIds = orders.map((o: any) => o.id) as number[]

    // 4. Batch fetch related collections
    const [itemsRes, txRes] = await Promise.all([
      payload.find({
        collection: 'order-items',
        where: { order: { in: orderIds as number[] } },
        depth: isListView ? 0 : 1,
        limit: 500,
        pagination: false,
        ...(isListView ? {
          select: {
            order: true,
            product_name_snapshot: true,
            quantity: true,
          },
        } : {}),
        overrideAccess: true,
      }),
      payload.find({
        collection: 'transactions',
        where: { order: { in: orderIds as number[] } },
        sort: '-id',
        depth: 0,
        limit: 500,
        pagination: false,
        ...(isListView ? {
          select: {
            order: true,
            status: true,
            payment_method: true,
          },
        } : {}),
        overrideAccess: true,
      }),
    ])

    const itemsByOrder = new Map<number, any[]>()
    for (const item of itemsRes.docs as any[]) {
      const orderValue = typeof item.order === 'object' ? item.order.id : item.order
      const normalizedOrderId = Number(orderValue)
      const groupedItems = itemsByOrder.get(normalizedOrderId) || []
      groupedItems.push(item)
      itemsByOrder.set(normalizedOrderId, groupedItems)
    }

    const transactionsByOrder = new Map<number, any[]>()
    for (const transaction of txRes.docs as any[]) {
      const oid = typeof transaction.order === 'object' ? transaction.order.id : transaction.order
      const normalizedOrderId = Number(oid)
      const groupedTransactions = transactionsByOrder.get(normalizedOrderId) || []
      groupedTransactions.push(transaction)
      transactionsByOrder.set(normalizedOrderId, groupedTransactions)
    }

    // 5. Build frontend-ready response
    const mapped = orders.map((order: any) => {
      const merchant = order.merchant && typeof order.merchant === 'object' ? order.merchant : null
      const vendor = merchant?.vendor && typeof merchant.vendor === 'object' ? merchant.vendor : null

      const items = (itemsByOrder.get(Number(order.id)) || []).map((item: any) => {
          const product = item.product && typeof item.product === 'object' ? item.product : null
          const mappedItem = {
            id: item.id,
            name: item.product_name_snapshot || product?.name || product?.productName || 'Item',
            quantity: item.quantity || 1,
          }
          return isListView ? mappedItem : {
            ...mappedItem,
            price: item.price_at_purchase || 0,
            total: item.total_price || 0,
            image: product?.media?.primaryImage?.cloudinaryURL
              || product?.media?.primaryImage?.url
              || product?.image?.cloudinaryURL
              || product?.image?.url
              || null,
          }
        })

      const paymentSummary = buildOrderPaymentSummary(
        order.status,
        transactionsByOrder.get(Number(order.id)) || [],
      )

      if (isListView) {
        return {
          id: order.id,
          orderNumber: `#${String(order.id).padStart(5, '0')}`,
          status: order.status || 'pending',
          fulfillmentType: order.fulfillment_type,
          total: order.total || 0,
          placedAt: order.placed_at || null,
          ...paymentSummary,
          merchant: merchant ? {
            id: merchant.id,
            name: merchant.outletName || merchant.name || vendor?.businessName || 'Restaurant',
            logo: vendor?.logo?.cloudinaryURL || vendor?.logo?.url || null,
          } : null,
          items,
        }
      }

      return {
        id: order.id,
        orderNumber: `#${String(order.id).padStart(5, '0')}`,
        status: order.status || 'pending',
        fulfillmentType: order.fulfillment_type,
        total: order.total || 0,
        subtotal: order.subtotal || 0,
        platformFee: order.platform_fee || 0,
        placedAt: order.placed_at || null,
        notes: order.notes || null,

        // Payment
        ...paymentSummary,

        // Merchant
        merchant: merchant ? {
          id: merchant.id,
          name: merchant.outletName || merchant.name || vendor?.businessName || 'Restaurant',
          phone: merchant.contactInfo?.phone || null,
          logo: vendor?.logo?.cloudinaryURL || vendor?.logo?.url || null,
        } : null,

        // Customer
        customer: order.customer && typeof order.customer === 'object' ? {
          id: order.customer.id,
          email: order.customer.email || null,
          user: order.customer.user && typeof order.customer.user === 'object' ? {
            id: order.customer.user.id,
            firstName: order.customer.user.firstName || null,
            lastName: order.customer.user.lastName || null,
            phone: order.customer.user.phone || null,
            email: order.customer.user.email || null,
          } : null,
        } : null,

        // Items
        items,

      }
    })

    if (orderId) {
      return NextResponse.json(mapped[0] || null)
    }
    return NextResponse.json({ docs: mapped })
  } catch (err: any) {
    console.error('[orders/aggregate] Error:', err)
    return NextResponse.json({ error: err?.message || 'Internal Server Error' }, { status: 500 })
  }
}
