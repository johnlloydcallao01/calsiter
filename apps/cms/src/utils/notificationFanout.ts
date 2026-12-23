import type { Payload } from 'payload'
import {
  broadcastUserNotification,
  broadcastUserOrderUpdate,
} from './supabaseNotifications'

// ============================================================================
// Notification Fanout for the ordering system
//
// Creates the durable notification records (notification-events +
// user-notifications) and then pushes the realtime broadcast so the customer's
// bell updates instantly.
// ============================================================================

type NotificationFanoutArgs = {
  payload: Payload
  /** Payload `users` collection id of the recipient. */
  userId: string | number
  typeKey: string
  domain: 'order' | 'account' | 'system' | 'marketing' | 'custom'
  title: string
  body: string
  sourceEntityType?: string
  sourceEntityId?: string | number
  idempotencyKey?: string
  metadata?: Record<string, unknown>
  priority?: 'info' | 'warning' | 'critical'
}

type NotificationFanoutInput = Omit<NotificationFanoutArgs, 'payload' | 'userId'>

const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready_for_pickup: 'Ready for pickup',
  on_delivery: 'On the way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

const CALSITER_LALAMOVE_STATUS_LABELS: Record<string, string> = {
  assigning_driver: 'Assigning Driver',
  driver_assigned: 'On Going',
  picked_up: 'Picked Up',
  completed: 'Completed',
  canceled: 'Cancelled',
  rejected: 'Rejected',
  expired: 'Expired',
}

export function getOrderStatusLabel(
  status?: string | null,
  deliveryStatus?: string | null,
): string {
  // Prefer Lalamove delivery status label when available
  if (deliveryStatus && CALSITER_LALAMOVE_STATUS_LABELS[deliveryStatus]) {
    return CALSITER_LALAMOVE_STATUS_LABELS[deliveryStatus]
  }
  if (!status) return 'updated'
  return ORDER_STATUS_LABELS[status] || status
}

export async function createNotificationFanout({
  payload,
  userId,
  typeKey,
  domain,
  title,
  body,
  sourceEntityType,
  sourceEntityId,
  idempotencyKey,
  metadata,
  priority = 'info',
}: NotificationFanoutArgs) {
  if (!userId) return null

  const deliveredAt = new Date().toISOString()
  const numericUserId = typeof userId === 'number' ? userId : Number(userId)
  if (!Number.isFinite(numericUserId)) return null

  // Try to attach a template for admin-configured messages (optional).
  let template: number | undefined
  try {
    const templateResult = await payload.find({
      collection: 'notification-templates',
      where: { typeKey: { equals: typeKey } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const templateId = templateResult.docs[0]?.id
    if (typeof templateId === 'number') {
      template = templateId
    } else if (typeof templateId === 'string' && /^\d+$/.test(templateId)) {
      template = Number(templateId)
    }
  } catch {
    // Templates are optional - never fail the fanout over a template lookup.
  }

  const existingEvents = idempotencyKey
    ? await payload.find({
        collection: 'notification-events',
        where: { idempotency_key: { equals: idempotencyKey } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
    : null
  const notificationEvent = existingEvents?.docs[0] ?? await payload.create({
    collection: 'notification-events',
    data: {
      ...(template ? { template } : {}),
      typeKey,
      domain,
      title,
      body,
      metadata,
      origin: 'automatic',
      priority,
      ...(sourceEntityType ? { sourceEntityType } : {}),
      ...(sourceEntityId != null ? { sourceEntityId: String(sourceEntityId) } : {}),
      ...(idempotencyKey ? { idempotency_key: idempotencyKey } : {}),
    },
    depth: 0,
    overrideAccess: true,
  })

  const existingNotifications = idempotencyKey
    ? await payload.find({
        collection: 'user-notifications',
        where: {
          and: [
            { user: { equals: numericUserId } },
            { notificationEvent: { equals: notificationEvent.id } },
          ],
        },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
    : null
  const userNotification = existingNotifications?.docs[0] ?? await payload.create({
    collection: 'user-notifications',
    data: {
      user: numericUserId,
      notificationEvent: notificationEvent.id,
      channel: 'in_app',
      status: 'unread',
      deliveredAt,
    },
    depth: 0,
    overrideAccess: true,
  })

  await broadcastUserNotification(userId, {
    id: userNotification.id,
    title,
    body,
    domain,
    typeKey,
    status: 'unread',
    channel: 'in_app',
    priority,
    deliveredAt,
    metadata,
  })

  return { notificationEvent, userNotification }
}

export async function createCustomerDeliveryBookingNotification(
  payload: Payload,
  orderId: number,
) {
  const order = await payload.findByID({
    collection: 'orders',
    id: orderId,
    depth: 0,
    overrideAccess: true,
  })
  const customerId = resolveRelationId(order.customer)
  if (!customerId) return null

  const customer = await payload.findByID({
    collection: 'customers',
    id: customerId,
    depth: 0,
    overrideAccess: true,
  })
  const userId = resolveRelationId(customer.user)
  if (!userId) return null

  return createNotificationFanout({
    payload,
    userId,
    typeKey: 'delivery.booking_created',
    domain: 'order',
    title: 'Lalamove booking created',
    body: 'Your delivery booking is confirmed. A rider is being assigned.',
    sourceEntityType: 'order',
    sourceEntityId: orderId,
    idempotencyKey: `delivery.booking_created:${orderId}`,
  })
}

export async function broadcastCustomerOrderUpdate(
  payload: Payload,
  orderId: string | number,
) {
  const order = await payload.findByID({
    collection: 'orders',
    id: Number(orderId),
    depth: 0,
    overrideAccess: true,
  })
  const customerId = resolveRelationId(order.customer)
  if (!customerId) return

  const customer = await payload.findByID({
    collection: 'customers',
    id: customerId,
    depth: 0,
    overrideAccess: true,
  })
  const userId = resolveRelationId(customer.user)
  if (!userId) return

  await broadcastUserOrderUpdate(userId, orderId)
}

function resolveRelationId(value: unknown): string | number | null {
  if (typeof value === 'string' || typeof value === 'number') return value
  if (value && typeof value === 'object' && 'id' in value) {
    const id = (value as { id?: unknown }).id
    return typeof id === 'string' || typeof id === 'number' ? id : null
  }
  return null
}

export async function createMerchantNotificationFanout(
  payload: Payload,
  merchantId: string | number | null | undefined,
  args: NotificationFanoutInput,
) {
  if (merchantId == null) return null

  const merchant = await payload.findByID({
    collection: 'merchants',
    id: merchantId,
    depth: 0,
    overrideAccess: true,
  })

  const vendorId = typeof merchant.vendor === 'object' && merchant.vendor !== null
    ? merchant.vendor.id
    : merchant.vendor
  if (vendorId == null) return null

  const vendor = await payload.findByID({
    collection: 'vendors',
    id: vendorId,
    depth: 0,
    overrideAccess: true,
  })
  const userId = typeof vendor.user === 'object' && vendor.user !== null ? vendor.user.id : vendor.user
  if (userId == null) return null

  return createNotificationFanout({ payload, userId, ...args })
}

export async function createAdminNotificationFanout(
  payload: Payload,
  args: NotificationFanoutInput,
) {
  const admins = await payload.find({
    collection: 'users',
    where: { role: { equals: 'admin' } },
    limit: 1000,
    depth: 0,
    overrideAccess: true,
  })

  await Promise.all(admins.docs.map((admin) => createNotificationFanout({
    userId: admin.id,
    ...args,
    payload,
  })))
}