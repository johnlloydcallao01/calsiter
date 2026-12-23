import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'
import { createAdminNotificationFanout, createMerchantNotificationFanout, createNotificationFanout, getOrderStatusLabel } from '../utils/notificationFanout'
import { bustCustomerOrdersForCustomer, bustOrdersCache, bustRefundsCache } from '../utils/dashboardCache'
import { extractRelationshipId } from '../services/modifierUtils'
import { getMerchantOrderUnavailableMessage } from '../utils/vacationMode'
import { broadcastCustomerOrderUpdate } from '../utils/notificationFanout'

function resolveId(value: unknown): string | null {
  if (value == null) return null
  if (typeof value === 'string' || typeof value === 'number') return String(value)
  if (typeof value === 'object' && value !== null && 'id' in (value as any)) {
    return String((value as any).id)
  }
  return null
}

export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['id', 'status', 'total', 'placed_at'],
    group: 'Ordering System',
    description: 'Central entity for all transactions',
  },
  hooks: {
    beforeDelete: [
      async ({ id, req }) => {
        const payments = await req.payload.find({
          collection: 'transactions',
          where: {
            and: [
              { order: { equals: id } },
              { status: { in: ['paid', 'refunded'] } },
            ],
          },
          depth: 0,
          limit: 1,
          overrideAccess: true,
          req,
        })

        if (payments.docs.length > 0) {
          throw new Error(
            `Order #${id} has a paid or refunded transaction and cannot be permanently deleted.`,
          )
        }

        await req.payload.update({
          collection: 'cart-items',
          where: { order_id: { equals: id } },
          data: {
            order_id: null,
            ordered_at: null,
            status: 'removed',
            deleted_at: new Date().toISOString(),
          },
          overrideAccess: true,
          req,
        })

        const dependentCollections = [
          'order-items',
          'transactions',
          'delivery-bookings',
          'delivery-location-history',
          'delivery-locations',
          'order-tracking',
          'driver-assignments',
          'order-discounts',
          'reviews',
          'coupon-redemptions',
        ] as const

        for (const collection of dependentCollections) {
          await req.payload.delete({
            collection,
            where: { order: { equals: id } },
            overrideAccess: true,
            req,
          })
        }

        await req.payload.delete({
          collection: 'app-ratings',
          where: { order: { equals: id } },
          overrideAccess: true,
          req,
        })
        await req.payload.delete({
          collection: 'app-rating-history',
          where: { order: { equals: id } },
          overrideAccess: true,
          req,
        })
      },
    ],
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (!data || typeof data !== 'object') return data
        const d = data as Record<string, any>
        if (operation === 'create') {
          const merchantId = extractRelationshipId(d.merchant as never)
          const merchant = merchantId
            ? await req.payload.findByID({
                collection: 'merchants',
                id: merchantId,
                depth: 0,
                overrideAccess: true,
                req,
              })
            : null
          const unavailableMessage = getMerchantOrderUnavailableMessage(merchant)
          if (unavailableMessage) {
            throw new APIError(unavailableMessage, 409, undefined, true)
          }
        }
        // Guard the totals invariant on full writes (create, or updates that set every leg).
        // Partial PATCH updates (e.g. delivery book/cancel re-totals) skip this check.
        if (
          operation === 'create' &&
          d.total !== undefined &&
          d.subtotal !== undefined
        ) {
          const subtotal = Number(d.subtotal) || 0
          const deliveryFee = Number(d.delivery_fee ?? 0) || 0
          const platformFee = Number(d.platform_fee ?? 0) || 0
          const priorityFee = Number(d.priority_fee ?? 0) || 0
          const discountTotal = Number(d.discount_total ?? 0) || 0
          const expected = subtotal + deliveryFee + platformFee + priorityFee - discountTotal
          if (Math.abs(Number(d.total) - expected) > 0.01) {
            throw new Error(
              `Order total mismatch: expected ${expected.toFixed(2)} (subtotal + fees - discounts) but got ${Number(d.total).toFixed(2)}`,
            )
          }
        }
        return d
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, operation, req }) => {
        try {
          const affectedCustomers = new Set(
            [resolveId(doc?.customer), resolveId(previousDoc?.customer)].filter(
              (id): id is string => id !== null,
            ),
          )
          for (const customerId of affectedCustomers) {
            void bustCustomerOrdersForCustomer(req.payload, customerId, doc?.id).catch((error) =>
              console.error('[orders] customer orders cache invalidation failed:', error),
            )
          }

          const orderId = resolveId(doc?.id) || String(doc?.id ?? '')
          const merchantId = resolveId(doc?.merchant)
          const status = doc?.status ?? null
          const previousStatus = previousDoc?.status ?? null
          const deliveryStatus = doc?.delivery_status ?? null
          const previousDeliveryStatus = previousDoc?.delivery_status ?? null

          if (
            operation === 'create' ||
            status !== previousStatus ||
            doc?.total !== previousDoc?.total ||
            doc?.placed_at !== previousDoc?.placed_at ||
            resolveId(doc?.merchant) !== resolveId(previousDoc?.merchant)
          ) {
            void bustRefundsCache().catch((error) =>
              console.error('[orders] refund eligibility cache invalidation failed:', error),
            )
          }

          if (
            operation === 'create' ||
            status !== previousStatus ||
            deliveryStatus !== previousDeliveryStatus
          ) {
            await bustOrdersCache().catch((error) =>
              console.error('[orders] admin orders cache invalidation failed:', error),
            )
            void broadcastCustomerOrderUpdate(req.payload, orderId).catch((error) =>
              console.error('[orders] customer Realtime update failed:', error),
            )
          }

          if (operation === 'create') {
            void createMerchantNotificationFanout(req.payload, merchantId, {
              typeKey: 'order.created',
              domain: 'order',
              priority: 'info',
              title: 'New order received',
              body: `Order #${orderId} has been placed at your outlet.`,
              sourceEntityType: 'order',
              sourceEntityId: orderId,
              metadata: { orderId, status, merchantId, customerId: resolveId(doc?.customer) },
            }).catch((error) => console.error('[orders] merchant notification fanout error:', error))
          } else if (operation === 'update' && previousStatus && status && previousStatus !== status) {
            const label = getOrderStatusLabel(status, doc?.delivery_status)
            void createAdminNotificationFanout(req.payload, {
              typeKey: 'order.status_changed',
              domain: 'order',
              priority: status === 'cancelled' ? 'warning' : 'info',
              title: `Order ${label}`,
              body: `Order #${orderId} is now ${label.toLowerCase()}.`,
              sourceEntityType: 'order',
              sourceEntityId: orderId,
              metadata: {
                orderId,
                status,
                previousStatus,
                merchantId,
                customerId: resolveId(doc?.customer),
              },
            }).catch((error) => console.error('[orders] status admin notification fanout error:', error))
            void createMerchantNotificationFanout(req.payload, merchantId, {
              typeKey: 'order.status_changed',
              domain: 'order',
              priority: status === 'cancelled' ? 'warning' : 'info',
              title: `Order ${label}`,
              body: `Order #${orderId} is now ${label.toLowerCase()}.`,
              sourceEntityType: 'order',
              sourceEntityId: orderId,
              metadata: { orderId, status, previousStatus, merchantId, customerId: resolveId(doc?.customer) },
            }).catch((error) => console.error('[orders] status merchant notification fanout error:', error))
          }

          const customerId = resolveId(doc?.customer)
          const shouldNotifyCustomer =
            operation === 'create' ||
            (operation === 'update' && previousStatus && status && previousStatus !== status)
          if (!customerId || !shouldNotifyCustomer) return doc

          void (async () => {
            const customer = await req.payload.findByID({
              collection: 'customers',
              id: customerId,
              depth: 0,
              overrideAccess: true,
            })
            const userId = resolveId(customer?.user)
            if (!userId) return

            if (operation === 'create') {
              await createNotificationFanout({
                payload: req.payload,
                userId,
                typeKey: 'order.created',
                domain: 'order',
                priority: 'info',
                title: 'New order placed',
                body: `Your order #${orderId} has been placed. We'll let you know as soon as it's confirmed.`,
                sourceEntityType: 'order',
                sourceEntityId: orderId,
                metadata: {
                  orderId,
                  status,
                  merchantId,
                },
              })
              return
            }

            const label = getOrderStatusLabel(status, doc?.delivery_status)
            await createNotificationFanout({
              payload: req.payload,
              userId,
              typeKey: 'order.status_changed',
              domain: 'order',
              priority: status === 'cancelled' ? 'warning' : 'info',
              title: `Order ${label}`,
              body: `Your order #${orderId} is now ${label.toLowerCase()}.`,
              sourceEntityType: 'order',
              sourceEntityId: orderId,
              metadata: {
                orderId,
                status,
                previousStatus,
                merchantId,
              },
            })
          })().catch((error) =>
            console.error(
              operation === 'create'
                ? '[orders] customer notification fanout error:'
                : '[orders] customer status notification fanout error:',
              error,
            ),
          )
        } catch (error) {
          console.error('[orders] afterChange notification error:', error)
        }
        return doc
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        const customerId = resolveId(doc?.customer)
        void bustRefundsCache().catch((error) =>
          console.error('[orders] refund eligibility cache invalidation failed:', error),
        )
        if (customerId) {
          void bustCustomerOrdersForCustomer(req.payload, customerId, doc?.id).catch((error) =>
            console.error('[orders] customer orders cache invalidation failed:', error),
          )
        }
        return doc
      },
    ],
  },
  access: {
    read: ({ req: { user } }) => {
      if (user) {
        if (user.role === 'service' || user.role === 'admin') {
          return true
        }
      }
      return false
    },
    create: ({ req: { user } }) => {
      return user?.role === 'service' || user?.role === 'admin' || false
    },
    update: ({ req: { user } }) => {
      return user?.role === 'service' || user?.role === 'admin' || false
    },
    delete: ({ req: { user } }) => {
      return user?.role === 'service' || user?.role === 'admin' || false
    },
  },
  fields: [
    {
      name: 'customer',
      type: 'relationship',
      relationTo: 'customers',
      required: true,
      admin: {
        description: 'The customer placing the order',
      },
    },
    {
      name: 'merchant',
      type: 'relationship',
      relationTo: 'merchants',
      required: true,
      admin: {
        description: 'The merchant fulfilling the order',
      },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Accepted', value: 'accepted' },
        { label: 'Preparing', value: 'preparing' },
        { label: 'Ready for Pickup', value: 'ready_for_pickup' },
        { label: 'On Delivery', value: 'on_delivery' },
        { label: 'Delivered', value: 'delivered' },
        { label: 'Cancelled', value: 'cancelled' },
      ],
      defaultValue: 'pending',
    },
    {
      name: 'fulfillment_type',
      type: 'select',
      required: true,
      options: [
        { label: 'Delivery', value: 'delivery' },
        { label: 'Pickup', value: 'pickup' },
      ],
      admin: {
        description: 'Critical for logistics logic',
      },
    },
    {
      name: 'total',
      type: 'number',
      required: true,
      admin: {
        description: 'Grand total (Subtotal + Fees - Discounts)',
      },
    },
    {
      name: 'subtotal',
      type: 'number',
      required: true,
      admin: {
        description: 'Sum of item prices',
      },
    },
    {
      name: 'delivery_fee',
      type: 'number',
      required: true,
      defaultValue: 0,
      admin: {
        description: 'Calculated delivery fee (0 for Pickup)',
      },
    },
    {
      name: 'platform_fee',
      type: 'number',
      required: true,
      defaultValue: 0,
      admin: {
        description: 'Service charge/App fee',
      },
    },
    {
      name: 'priority_fee',
      type: 'number',
      required: true,
      defaultValue: 0,
      admin: {
        description: 'Lalamove priority fee to speed up rider matching (set at delivery booking)',
      },
    },
    {
      name: 'discount_total',
      type: 'number',
      required: true,
      defaultValue: 0,
      admin: {
        description: 'Total coupon or campaign discount applied (food + delivery and priority legs)',
      },
    },
    {
      name: 'coupon_code',
      type: 'text',
      admin: {
        description: 'Coupon code applied to this order (denormalized for ops search)',
      },
    },
    {
      name: 'free_delivery_applied',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description: 'A free-delivery promotion waived customer delivery and priority charges',
      },
    },
    {
      name: 'notes',
      type: 'textarea',
      admin: {
        description: 'Special instructions for the merchant',
      },
    },
    {
      name: 'placed_at',
      type: 'date',
      required: true,
      defaultValue: () => new Date().toISOString(),
      admin: {
        description: 'Timestamp when order was confirmed',
      },
    },
    {
      name: 'checkout_idempotency_key',
      type: 'text',
      admin: { hidden: true },
    },
    {
      name: 'checkout_address_id',
      type: 'text',
      admin: { hidden: true },
    },
    {
      name: 'checkout_context_hash',
      type: 'text',
      admin: { hidden: true },
    },

    // ─── Lalamove delivery fields ─────────────────────────────────────────────
    {
      name: 'lalamove_order_id',
      type: 'text',
      admin: {
        description: 'Lalamove delivery order ID (denormalized for quick lookups)',
        position: 'sidebar',
      },
    },
    {
      name: 'delivery_service_type',
      type: 'text',
      defaultValue: 'MOTORCYCLE',
      admin: {
        description: 'Lalamove vehicle type for this delivery',
        position: 'sidebar',
      },
    },
    {
      name: 'delivery_status',
      type: 'select',
      options: [
        { label: 'No Delivery', value: 'none' },
        { label: 'Pending', value: 'pending' },
        { label: 'Assigning Driver', value: 'assigning_driver' },
        { label: 'Driver Assigned', value: 'driver_assigned' },
        { label: 'Picked Up', value: 'picked_up' },
        { label: 'Delivered', value: 'completed' },
        { label: 'Canceled', value: 'canceled' },
        { label: 'Expired', value: 'expired' },
      ],
      defaultValue: 'none',
      admin: {
        description: 'Denormalized delivery status from Lalamove',
        position: 'sidebar',
      },
    },
    {
      name: 'delivery_tracking_link',
      type: 'text',
      admin: {
        description: 'Lalamove public share link for tracking',
        position: 'sidebar',
      },
    },
  ],
}
