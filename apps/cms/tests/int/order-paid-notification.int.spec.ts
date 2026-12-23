import { beforeEach, describe, expect, it, vi } from 'vitest'

const { broadcastUserNotification, broadcastUserOrderUpdate } = vi.hoisted(() => ({
  broadcastUserNotification: vi.fn(async () => undefined),
  broadcastUserOrderUpdate: vi.fn(async () => undefined),
}))

vi.mock('../../src/utils/dashboardCache', () => ({
  bustCustomerOrdersForOrder: vi.fn(async () => undefined),
  bustOrdersCache: vi.fn(async () => undefined),
  bustRefundsCache: vi.fn(async () => undefined),
}))

vi.mock('../../src/utils/supabaseNotifications', () => ({
  broadcastUserNotification,
  broadcastUserOrderUpdate,
}))

import { Transactions } from '../../src/collections/Transactions'

describe('admin paid-order notifications', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('creates a new-order alert for a paid order even while fulfillment is pending', async () => {
    const { payload, created } = createPayload()

    await runTransactionAfterChange(payload, {
      status: 'paid',
      transaction_type: 'order',
    })

    await vi.waitFor(() => {
      expect(findCreatedEvent(created, 'order.paid')).toMatchObject({
        typeKey: 'order.paid',
        metadata: {
          paymentStatus: 'paid',
          orderStatus: 'pending',
          deliveryStatus: 'pending',
        },
      })
    })
  })

  it('does not create a new-order alert for an unpaid order', async () => {
    const { payload, created } = createPayload()

    await runTransactionAfterChange(payload, {
      status: 'pending',
      transaction_type: 'order',
    })
    await settleNotifications()

    expect(findCreatedEvent(created, 'order.paid')).toBeUndefined()
  })

  it('does not treat a paid post-checkout priority fee as a new order', async () => {
    const { payload, created } = createPayload()

    await runTransactionAfterChange(payload, {
      status: 'paid',
      transaction_type: 'priority_fee',
    })
    await settleNotifications()

    expect(findCreatedEvent(created, 'order.paid')).toBeUndefined()
  })
})

function createPayload() {
  const created: Array<{ collection: string; data: Record<string, unknown> }> = []
  const payload = {
    find: vi.fn(async ({ collection }: { collection: string }) =>
      collection === 'users' ? { docs: [{ id: 1 }] } : { docs: [] }),
    findByID: vi.fn(async ({ collection }: { collection: string }) => {
      if (collection === 'orders') {
        return { id: 17, merchant: 8, customer: 4, status: 'pending', delivery_status: 'pending' }
      }
      if (collection === 'merchants') return { user: 2 }
      throw new Error(`Unexpected collection: ${collection}`)
    }),
    create: vi.fn(async ({ collection, data }: { collection: string; data: Record<string, unknown> }) => {
      const result = { id: created.length + 1, ...data }
      created.push({ collection, data })
      return result
    }),
  }
  return { payload: payload as never, created }
}

async function runTransactionAfterChange(
  payload: never,
  transaction: { status: string; transaction_type: string },
) {
  const afterChange = Transactions.hooks?.afterChange?.[0]
  if (!afterChange) throw new Error('Transaction afterChange hook is not configured')

  await afterChange({
    doc: { id: 25, order: 17, amount: 100, currency: 'PHP', ...transaction },
    previousDoc: { status: 'pending' },
    operation: 'update',
    req: { payload },
  } as never)
}

function findCreatedEvent(
  created: Array<{ collection: string; data: Record<string, unknown> }>,
  typeKey: string,
) {
  return created.find((item) =>
    item.collection === 'notification-events' && item.data.typeKey === typeKey,
  )?.data
}

async function settleNotifications() {
  await new Promise((resolve) => setTimeout(resolve, 20))
}
