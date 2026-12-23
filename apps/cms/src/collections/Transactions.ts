import { APIError, type CollectionConfig } from 'payload'
import { createAdminNotificationFanout, createMerchantNotificationFanout } from '../utils/notificationFanout'
import { bustCustomerOrdersForOrder, bustOrdersCache, bustRefundsCache } from '../utils/dashboardCache'

function relationKey(value: unknown): string | null {
  const raw = value && typeof value === 'object' && 'id' in value
    ? (value as { id?: unknown }).id
    : value
  return raw == null ? null : String(raw)
}

export const Transactions: CollectionConfig = {
  slug: 'transactions',
  admin: {
    useAsTitle: 'payment_intent_id',
    defaultColumns: ['order', 'payment_intent_id', 'amount', 'status', 'paid_at'],
    group: 'Ordering System',
    description: 'Records the financial exchange',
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
      name: 'order',
      type: 'relationship',
      relationTo: 'orders',
      required: true,
      admin: {
        description: 'Link to order',
      },
    },
    {
      name: 'payment_intent_id',
      type: 'text',
      admin: {
        description: 'External ID (e.g., PayMongo pi_...)',
      },
    },
    {
      name: 'payment_id',
      type: 'text',
      admin: {
        description: 'PayMongo payment ID used for refunds',
      },
    },
    {
      name: 'refund_id',
      type: 'text',
      admin: {
        description: 'PayMongo refund ID, when a payment is refunded',
      },
    },
    {
      name: 'payment_method',
      type: 'text',
      admin: {
        description: 'e.g., card, gcash, grab_pay',
      },
    },
    {
      name: 'transaction_type',
      type: 'text',
      defaultValue: 'order',
      admin: {
        description: 'Payment purpose: original order or a post-checkout priority fee',
      },
    },
    {
      name: 'priority_fee_total',
      type: 'number',
      admin: {
        description: 'Final Lalamove priority fee after this payment is applied',
        condition: (data) => data?.transaction_type === 'priority_fee',
      },
    },
    {
      name: 'priority_fee_fulfillment_status',
      type: 'text',
      defaultValue: 'not_applicable',
      admin: {
        description: 'Lalamove application state for a priority-fee payment',
        condition: (data) => data?.transaction_type === 'priority_fee',
      },
    },
    {
      name: 'amount',
      type: 'number',
      required: true,
      admin: {
        description: 'Amount charged',
      },
    },
    {
      name: 'currency',
      type: 'text',
      defaultValue: 'PHP',
      admin: {
        description: 'Default PHP',
      },
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Paid', value: 'paid' },
        { label: 'Failed', value: 'failed' },
        { label: 'Refunded', value: 'refunded' },
      ],
      required: true,
      defaultValue: 'pending',
    },
    {
      name: 'paid_at',
      type: 'date',
      admin: {
        description: 'Timestamp of successful payment',
      },
    },
    {
      name: 'paymongo_reconcile_attempt_count',
      type: 'number',
      defaultValue: 0,
      min: 0,
      admin: { description: 'Background PayMongo intent verification attempts' },
    },
    {
      name: 'paymongo_reconcile_next_check_at',
      type: 'date',
      admin: { description: 'Next bounded background PayMongo intent verification time' },
    },
    {
      name: 'paymongo_reconcile_last_checked_at',
      type: 'date',
      admin: { description: 'Last background PayMongo intent verification time' },
    },
    {
      name: 'paymongo_reconcile_last_status',
      type: 'text',
      admin: { description: 'Latest PayMongo status or reconciliation outcome' },
    },
    {
      name: 'paymongo_reconcile_last_error',
      type: 'textarea',
      admin: { description: 'Latest PayMongo reconciliation error or verification mismatch' },
    },
    {
      name: 'paymongo_reconcile_alerted_at',
      type: 'date',
      admin: { description: 'When an admin was alerted about stale unresolved payment' },
    },
    {
      name: 'paymongo_reconcile_stopped',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Whether automated PayMongo checks stopped for terminal data mismatch' },
    },
  ],
  indexes: [
    { fields: ['status', 'paymongo_reconcile_next_check_at'] },
    { fields: ['payment_intent_id'] },
  ],
  hooks: {
    beforeDelete: [
      async ({ id, req }) => {
        const refunds = await req.payload.find({
          collection: 'refunds',
          where: { transaction: { equals: id } },
          limit: 1,
          depth: 0,
          overrideAccess: true,
          req,
        })
        if (refunds.docs.length) {
          throw new APIError('A payment transaction with refund history cannot be deleted.', 409)
        }
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, operation, req }) => {
        const orderId = typeof doc.order === 'object' ? doc.order?.id : doc.order
        const isNewPaidOrder =
          orderId != null &&
          doc.status === 'paid' &&
          doc.transaction_type === 'order' &&
          (operation === 'create' || previousDoc?.status !== 'paid')
        if (orderId != null) {
          void bustCustomerOrdersForOrder(req.payload, orderId).catch((error) =>
            console.error('[transactions] customer orders cache invalidation failed:', error),
          )
        }
        if (
          operation === 'create' ||
          doc.status !== previousDoc?.status ||
          relationKey(doc.order) !== relationKey(previousDoc?.order) ||
          doc.transaction_type !== previousDoc?.transaction_type ||
          doc.amount !== previousDoc?.amount ||
          doc.currency !== previousDoc?.currency ||
          doc.payment_method !== previousDoc?.payment_method ||
          doc.payment_id !== previousDoc?.payment_id ||
          doc.payment_intent_id !== previousDoc?.payment_intent_id
        ) {
          await Promise.all([
            bustOrdersCache().catch((error) =>
              console.error('[transactions] orders cache invalidation failed:', error),
            ),
            bustRefundsCache().catch((error) =>
              console.error('[transactions] refund eligibility cache invalidation failed:', error),
            ),
          ])
        }
        if (operation === 'create' || (operation === 'update' && previousDoc?.status !== doc.status)) {
          const status = doc.status || 'pending'
          const orderId = typeof doc.order === 'object' ? doc.order.id : doc.order
          void createAdminNotificationFanout(req.payload, {
            typeKey: `payment.${status}`,
            domain: 'order',
            title: `Payment ${status}`,
            body: `A payment for order #${orderId} is ${status}.`,
            sourceEntityType: 'transaction',
            sourceEntityId: doc.id,
            priority: status === 'failed' ? 'critical' : status === 'refunded' ? 'warning' : 'info',
            metadata: {
              transactionId: doc.id,
              orderId,
              status,
              transactionType: doc.transaction_type,
              amount: doc.amount,
              currency: doc.currency,
            },
          }).catch((error) => console.error('[transactions] admin notification fanout error:', error))

          void req.payload.findByID({
            collection: 'orders',
            id: orderId,
            depth: 0,
            overrideAccess: true,
          }).then((order) => {
            const merchantId = typeof order.merchant === 'object' ? order.merchant.id : order.merchant
            const notifications: Promise<unknown>[] = [createMerchantNotificationFanout(req.payload, merchantId, {
              typeKey: `payment.${status}`,
              domain: 'order',
              title: `Payment ${status}`,
              body: `A payment for order #${orderId} is ${status}.`,
              sourceEntityType: 'transaction',
              sourceEntityId: doc.id,
              priority: status === 'failed' ? 'critical' : status === 'refunded' ? 'warning' : 'info',
              metadata: {
                transactionId: doc.id,
                orderId,
                status,
                transactionType: doc.transaction_type,
                amount: doc.amount,
                currency: doc.currency,
              },
            })]
            if (isNewPaidOrder) {
              notifications.push(createAdminNotificationFanout(req.payload, {
                typeKey: 'order.paid',
                domain: 'order',
                title: 'New paid order received',
                body: `Order #${orderId} has been paid by a customer.`,
                sourceEntityType: 'order',
                sourceEntityId: orderId,
                idempotencyKey: `order.paid:${orderId}`,
                metadata: {
                  orderId,
                  paymentStatus: 'paid',
                  transactionId: doc.id,
                  transactionType: doc.transaction_type,
                  orderStatus: order.status,
                  deliveryStatus: order.delivery_status,
                  merchantId,
                  customerId: relationKey(order.customer),
                },
              }))
            }
            return Promise.all(notifications)
          }).catch((error) => console.error('[transactions] payment notification fanout error:', error))
        }
        return doc
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        const orderId = typeof doc.order === 'object' ? doc.order?.id : doc.order
        void bustOrdersCache().catch((error) =>
          console.error('[transactions] orders cache invalidation failed:', error),
        )
        void bustRefundsCache().catch((error) =>
          console.error('[transactions] refund eligibility cache invalidation failed:', error),
        )
        if (orderId != null) {
          void bustCustomerOrdersForOrder(req.payload, orderId).catch((error) =>
            console.error('[transactions] customer orders cache invalidation failed:', error),
          )
        }
        return doc
      },
    ],
  },
}
