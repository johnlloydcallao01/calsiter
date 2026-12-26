import type { CollectionConfig } from 'payload'
import { adminOnly } from '../access'

export const PublicNotifications: CollectionConfig = {
  slug: 'public-notifications',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'status', 'priority', 'publishedAt', 'expiresAt', 'updatedAt'],
    group: 'Notifications',
  },
  access: {
    read: ({ req: { user } }) => {
      if (user?.role === 'admin') return true
      return { status: { equals: 'published' } }
    },
    create: adminOnly,
    update: ({ req: { user } }) =>
      user?.role === 'admin' || user?.role === 'service',
    delete: adminOnly,
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'body',
      type: 'textarea',
      required: true,
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'published',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Published', value: 'published' },
      ],
    },
    {
      name: 'priority',
      type: 'select',
      required: true,
      defaultValue: 'info',
      options: [
        { label: 'Info', value: 'info' },
        { label: 'Warning', value: 'warning' },
        { label: 'Critical', value: 'critical' },
      ],
    },
    {
      name: 'publishedAt',
      type: 'date',
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Notifications before this time will not appear publicly.',
      },
    },
    {
      name: 'expiresAt',
      type: 'date',
      admin: {
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Optional. Leave blank to keep the notification visible.',
      },
    },
    {
      name: 'actionUrl',
      type: 'text',
      admin: {
        description: 'Optional internal path or absolute URL opened by the notification.',
      },
    },
    {
      name: 'actionLabel',
      type: 'text',
      admin: {
        description: 'Optional call-to-action label, such as “View update”.',
      },
    },
    {
      name: 'readAt',
      type: 'date',
      admin: {
        description: 'Per-notification global read state.',
        position: 'sidebar',
      },
    },
    {
      name: 'seenAt',
      type: 'date',
      admin: {
        description: 'Global bell-recognition state: opening the bell sets this across visible notifications.',
        position: 'sidebar',
      },
    },
    {
      name: 'dismissedAt',
      type: 'date',
      admin: {
        description: 'Globally dismisses this public notification for all visitors.',
        position: 'sidebar',
      },
    },
  ],
}
