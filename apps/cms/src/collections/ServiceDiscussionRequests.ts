import type { CollectionConfig } from 'payload'
import { adminOnly } from '../access'

export const ServiceDiscussionRequests: CollectionConfig = {
  slug: 'service-discussion-requests',
  admin: {
    useAsTitle: 'name',
    defaultColumns: [
      'name',
      'email',
      'service',
      'timeframe',
      'notificationStatus',
      'createdAt',
    ],
    group: 'Leads & Conversion',
    description: 'Discussion requests submitted from published service pages.',
  },
  access: {
    create: () => false,
    read: adminOnly,
    update: adminOnly,
    delete: adminOnly,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      maxLength: 100,
    },
    {
      name: 'email',
      type: 'email',
      required: true,
    },
    {
      name: 'company',
      type: 'text',
      maxLength: 120,
    },
    {
      name: 'phone',
      type: 'text',
      maxLength: 32,
    },
    {
      name: 'businessWebsite',
      type: 'text',
      maxLength: 255,
    },
    {
      name: 'service',
      type: 'relationship',
      relationTo: 'services',
      required: true,
      admin: {
        description: 'The published service page where the visitor opened this form.',
      },
    },
    {
      name: 'timeframe',
      type: 'select',
      required: true,
      defaultValue: 'no_fixed_timeline',
      options: [
        { label: 'No fixed timeline', value: 'no_fixed_timeline' },
        { label: 'Within a month', value: 'within_1_month' },
        { label: 'In 1–3 months', value: 'within_1_to_3_months' },
        { label: 'Later', value: 'later' },
      ],
    },
    {
      name: 'message',
      type: 'textarea',
      required: true,
      maxLength: 5000,
    },
    {
      name: 'consent',
      type: 'checkbox',
      required: true,
      defaultValue: false,
      admin: {
        description: 'The requester agreed to be contacted about this service discussion.',
      },
    },
    {
      name: 'consentedAt',
      type: 'date',
      required: true,
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'source',
      type: 'text',
      required: true,
      defaultValue: 'service-page',
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'notificationStatus',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Sent', value: 'sent' },
        { label: 'Failed', value: 'failed' },
        { label: 'Not configured', value: 'not_configured' },
      ],
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
  ],
}
