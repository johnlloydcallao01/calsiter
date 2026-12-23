import type { Payload } from 'payload'
import { buildOrderPaymentSummary } from './orderPaymentRecovery'

export async function buildCustomerOrderDetail(
  payload: Payload,
  userId: number,
  orderId: number,
) {
  const { docs } = await payload.find({
    collection: 'orders',
    where: {
      and: [
        { id: { equals: orderId } },
        { 'customer.user': { equals: userId } },
      ],
    },
    limit: 1,
    pagination: false,
    depth: 2,
    overrideAccess: true,
    context: { skipStoreHours: true },
    select: {
      id: true,
      status: true,
      fulfillment_type: true,
      total: true,
      subtotal: true,
      platform_fee: true,
      discount_total: true,
      placed_at: true,
      notes: true,
      customer: true,
      merchant: true,
    },
  })
  const order = docs[0] as Record<string, any> | undefined
  if (!order) return null

  const merchantId = order.merchant && typeof order.merchant === 'object'
    ? order.merchant.id
    : order.merchant
  const [merchantResult, itemsResult, transactionsResult] = await Promise.all([
    merchantId
      ? payload.find({
          collection: 'merchants',
          where: { id: { equals: merchantId } },
          depth: 2,
          limit: 1,
          pagination: false,
          overrideAccess: true,
          context: { skipStoreHours: true },
          select: {
            id: true,
            outletName: true,
            vendor: true,
            contactInfo: true,
          },
        })
      : Promise.resolve({ docs: [] }),
    payload.find({
      collection: 'order-items',
      where: { order: { equals: orderId } },
      depth: 1,
      limit: 500,
      pagination: false,
      overrideAccess: true,
      select: {
        id: true,
        product: true,
        product_name_snapshot: true,
        price_at_purchase: true,
        quantity: true,
        options_snapshot: true,
        total_price: true,
      },
    }),
    payload.find({
      collection: 'transactions',
      where: { order: { equals: orderId } },
      sort: '-id',
      depth: 0,
      limit: 500,
      pagination: false,
      overrideAccess: true,
      select: {
        id: true,
        order: true,
        amount: true,
        currency: true,
        status: true,
        payment_method: true,
        transaction_type: true,
        paid_at: true,
        createdAt: true,
      },
    }),
  ])

  const merchant = merchantResult.docs[0] as Record<string, any> | undefined
  const vendor = merchant?.vendor && typeof merchant.vendor === 'object' ? merchant.vendor : null
  const items = (itemsResult.docs as Array<Record<string, any>>).map((item) => {
    const product = item.product && typeof item.product === 'object' ? item.product : null
    return {
      id: item.id,
      name: item.product_name_snapshot || product?.name || product?.productName || 'Item',
      quantity: item.quantity || 1,
      price: item.price_at_purchase || 0,
      total: item.total_price || 0,
      image:
        product?.media?.primaryImage?.cloudinaryURL ||
        product?.media?.primaryImage?.url ||
        product?.image?.cloudinaryURL ||
        product?.image?.url ||
        null,
    }
  })
  const transactions = transactionsResult.docs
  const paymentSummary = buildOrderPaymentSummary(order.status, transactions)

  return {
    id: order.id,
    orderNumber: `#${String(order.id).padStart(5, '0')}`,
    status: order.status || 'pending',
    fulfillmentType: order.fulfillment_type,
    total: order.total || 0,
    subtotal: order.subtotal || 0,
    platformFee: order.platform_fee || 0,
    discountTotal: order.discount_total || 0,
    placedAt: order.placed_at || null,
    notes: order.notes || null,
    ...paymentSummary,
    merchant: merchant
      ? {
          id: merchant.id,
          name: merchant.outletName || merchant.name || vendor?.businessName || 'Restaurant',
          phone: merchant.contactInfo?.phone || null,
          logo: vendor?.logo?.cloudinaryURL || vendor?.logo?.url || vendor?.logo?.thumbnailURL || null,
        }
      : null,
    customer:
      order.customer && typeof order.customer === 'object'
        ? {
            id: order.customer.id,
            email: order.customer.email || null,
            user:
              order.customer.user && typeof order.customer.user === 'object'
                ? {
                    id: order.customer.user.id,
                    firstName: order.customer.user.firstName || null,
                    lastName: order.customer.user.lastName || null,
                    phone: order.customer.user.phone || null,
                    email: order.customer.user.email || null,
                  }
                : null,
          }
        : null,
    items,
  }
}
