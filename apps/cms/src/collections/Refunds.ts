import { APIError, type CollectionConfig } from 'payload'
import { bustRefundsCache } from '../utils/dashboardCache'

function relationId(value: unknown): string | null {
  const raw = value && typeof value === 'object' && 'id' in value
    ? (value as { id?: unknown }).id
    : value
  return raw == null ? null : String(raw)
}

const immutableFields = [
  'order',
  'transaction',
  'provider',
  'amount_minor',
  'currency',
  'payment_method',
  'reason_code',
  'reason_note',
  'idempotency_key',
  'initiated_by',
  'settlement_method',
  'settlement_reference',
] as const

const transitions: Record<string, string[]> = {
  processing: ['processing', 'unknown', 'succeeded', 'failed'],
  unknown: ['processing', 'unknown', 'succeeded', 'failed'],
  failed: ['processing', 'succeeded', 'failed'],
  succeeded: ['succeeded'],
}

export const Refunds: CollectionConfig = {
  slug: 'refunds',
  admin: {
    useAsTitle: 'idempotency_key',
    defaultColumns: ['order', 'transaction', 'amount_minor', 'provider', 'status', 'createdAt'],
    group: 'Ordering System',
    description: 'Auditable customer refunds for cancelled, paid orders',
  },
  access: {
    read: ({ req: { user } }) => user?.role === 'admin' || user?.role === 'service',
    create: ({ req: { user } }) => user?.role === 'service',
    update: ({ req: { user } }) => user?.role === 'service',
    delete: () => false,
  },
  hooks: {
    afterChange: [
      ({ doc }) => {
        void bustRefundsCache().catch((error) =>
          console.error('[refunds] cache invalidation failed:', error),
        )
        return doc
      },
    ],
    afterDelete: [
      ({ doc }) => {
        void bustRefundsCache().catch((error) =>
          console.error('[refunds] cache invalidation after delete failed:', error),
        )
        return doc
      },
    ],
    beforeChange: [
      ({ data, operation, originalDoc }) => {
        if (operation === 'create') {
          if (!['processing', 'succeeded'].includes(String(data.status || ''))) {
            throw new APIError('A refund must begin in processing or succeeded state.', 400)
          }
          const amountMinor = Number(data.amount_minor)
          if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
            throw new APIError('Refund amounts must be positive whole centavos.', 400)
          }
          if (
            (data.provider === 'wallet' && data.status !== 'succeeded')
            || (data.provider === 'paymongo' && data.status !== 'processing')
            || (data.provider === 'manual' && data.status !== 'processing')
          ) {
            throw new APIError('The initial refund status does not match its payment provider.', 400)
          }
          if (data.provider === 'manual' && !String(data.settlement_method || '').trim()) {
            throw new APIError('A settlement method is required for manual refunds.', 400)
          }
          return data
        }

        for (const field of immutableFields) {
          if (!Object.prototype.hasOwnProperty.call(data, field)) continue
          const next = field === 'order' || field === 'transaction' || field === 'initiated_by'
            ? relationId(data[field])
            : String(data[field] ?? '')
          const previous = field === 'order' || field === 'transaction' || field === 'initiated_by'
            ? relationId(originalDoc?.[field])
            : String(originalDoc?.[field] ?? '')
          if (next !== previous) {
            throw new APIError(`Refund field "${field}" cannot be changed after creation.`, 409)
          }
        }

        const currentStatus = String(originalDoc?.status || '')
        const nextStatus = String(data.status ?? currentStatus)
        if (!transitions[currentStatus]?.includes(nextStatus)) {
          throw new APIError(`Refund cannot transition from "${currentStatus}" to "${nextStatus}".`, 409)
        }
        const provider = String(originalDoc?.provider || '')
        const completedBy = data.completed_by ?? originalDoc?.completed_by
        if (provider === 'manual' && nextStatus === 'succeeded' && !completedBy) {
          throw new APIError('A manual refund must record the admin who confirmed settlement.', 400)
        }
        const previousCompletedBy = relationId(originalDoc?.completed_by)
        const nextCompletedBy = Object.prototype.hasOwnProperty.call(data, 'completed_by')
          ? relationId(data.completed_by)
          : previousCompletedBy
        if (previousCompletedBy && nextCompletedBy !== previousCompletedBy) {
          throw new APIError('The admin who confirmed a refund cannot be changed.', 409)
        }

        const priorRefundId = String(originalDoc?.provider_refund_id || '')
        const nextRefundId = String(data.provider_refund_id ?? priorRefundId)
        if (priorRefundId && nextRefundId !== priorRefundId) {
          throw new APIError('A provider refund ID cannot be replaced.', 409)
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'order',
      type: 'relationship',
      relationTo: 'orders',
      required: true,
    },
    {
      name: 'transaction',
      type: 'relationship',
      relationTo: 'transactions',
      required: true,
    },
    {
      name: 'provider',
      type: 'select',
      required: true,
      options: [
        { label: 'PayMongo', value: 'paymongo' },
        { label: 'Customer wallet', value: 'wallet' },
        { label: 'Manual / outside Calsiter', value: 'manual' },
      ],
    },
    {
      name: 'payment_method',
      type: 'text',
      required: true,
    },
    {
      name: 'amount_minor',
      type: 'number',
      required: true,
      min: 1,
      admin: { description: 'Refund amount in whole centavos; manual refunds may be partial.' },
    },
    {
      name: 'currency',
      type: 'text',
      required: true,
      defaultValue: 'PHP',
    },
    {
      name: 'reason_code',
      type: 'select',
      required: true,
      options: [{ label: 'Cancelled order', value: 'cancelled_order' }],
    },
    {
      name: 'reason_note',
      type: 'textarea',
      maxLength: 1000,
    },
    {
      name: 'settlement_method',
      type: 'text',
      maxLength: 100,
      admin: {
        description: 'How an off-platform manual refund was sent, such as bank transfer.',
        condition: (data) => data?.provider === 'manual',
      },
    },
    {
      name: 'settlement_reference',
      type: 'text',
      maxLength: 200,
      admin: {
        description: 'External transfer or receipt reference, if available.',
        condition: (data) => data?.provider === 'manual',
      },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      options: [
        { label: 'Processing', value: 'processing' },
        { label: 'Unknown outcome', value: 'unknown' },
        { label: 'Succeeded', value: 'succeeded' },
        { label: 'Failed', value: 'failed' },
      ],
    },
    {
      name: 'idempotency_key',
      type: 'text',
      required: true,
      unique: true,
    },
    {
      name: 'provider_payment_id',
      type: 'text',
    },
    {
      name: 'provider_refund_id',
      type: 'text',
      unique: true,
    },
    {
      name: 'provider_status',
      type: 'text',
    },
    {
      name: 'attempt_count',
      type: 'number',
      required: true,
      defaultValue: 0,
      min: 0,
    },
    {
      name: 'last_attempt_at',
      type: 'date',
    },
    {
      name: 'completed_at',
      type: 'date',
    },
    {
      name: 'last_error_code',
      type: 'text',
    },
    {
      name: 'last_error',
      type: 'textarea',
      maxLength: 2000,
    },
    {
      name: 'initiated_by',
      type: 'relationship',
      relationTo: 'users',
      required: true,
    },
    {
      name: 'completed_by',
      type: 'relationship',
      relationTo: 'users',
      admin: {
        description: 'Admin who confirmed the manual refund was paid.',
        condition: (data) => data?.provider === 'manual',
      },
    },
  ],
  indexes: [
    { fields: ['transaction', 'status'] },
    { fields: ['order', 'createdAt'] },
    { fields: ['status', 'createdAt'] },
  ],
}
