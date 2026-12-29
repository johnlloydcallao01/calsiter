import type { CollectionConfig } from 'payload'
import { adminOnly } from '../access'

export const FreeAuditRequests: CollectionConfig = {
  slug: 'free-audit-requests',
  admin: {
    useAsTitle: 'name',
    defaultColumns: [
      'name',
      'email',
      'businessWebsite',
      'attachments',
      'auditFocus',
      'primaryGoal',
      'reviewStatus',
      'notificationStatus',
      'createdAt',
    ],
    group: 'Leads & Conversion',
    description: 'Requests for a complimentary, manually reviewed digital presence audit.',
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
      name: 'attachments',
      type: 'upload',
      relationTo: 'audit-attachments',
      hasMany: true,
      admin: {
        description: 'Optional PDF reports or image screenshots submitted with the audit request.',
      },
    },
    {
      name: 'auditFocus',
      type: 'select',
      required: true,
      options: [
        { label: 'SEO & search visibility', value: 'seo' },
        { label: 'Website experience & conversion', value: 'website_experience' },
        { label: 'Paid campaigns', value: 'paid_campaigns' },
        { label: 'Content & brand', value: 'content_brand' },
        { label: 'Analytics & tracking', value: 'analytics_tracking' },
        { label: 'Not sure yet', value: 'not_sure' },
      ],
    },
    {
      name: 'primaryGoal',
      type: 'select',
      required: true,
      defaultValue: 'not_sure',
      options: [
        { label: 'Get more qualified leads', value: 'more_qualified_leads' },
        { label: 'Increase sales', value: 'more_sales' },
        { label: 'Improve local visibility', value: 'improve_local_visibility' },
        { label: 'Improve website conversions', value: 'improve_website_conversions' },
        { label: 'Improve campaign performance', value: 'improve_campaign_performance' },
        { label: 'Understand measurement and tracking', value: 'improve_measurement' },
        { label: 'Not sure yet', value: 'not_sure' },
      ],
    },
    {
      name: 'targetArea',
      type: 'text',
      maxLength: 255,
    },
    {
      name: 'competitorUrls',
      type: 'textarea',
      maxLength: 800,
    },
    {
      name: 'paidPlatform',
      type: 'select',
      options: [
        { label: 'Google Ads', value: 'google_ads' },
        { label: 'Meta Ads', value: 'meta_ads' },
        { label: 'TikTok Ads', value: 'tiktok_ads' },
        { label: 'LinkedIn Ads', value: 'linkedin_ads' },
        { label: 'Other', value: 'other' },
      ],
    },
    {
      name: 'priorityPageUrl',
      type: 'text',
      maxLength: 255,
    },
    {
      name: 'conversionGoal',
      type: 'select',
      options: [
        { label: 'Lead form submissions', value: 'lead_form' },
        { label: 'Phone calls', value: 'phone_calls' },
        { label: 'Online sales', value: 'online_sales' },
        { label: 'Bookings or appointments', value: 'bookings' },
        { label: 'Other', value: 'other' },
        { label: 'Not sure yet', value: 'not_sure' },
      ],
    },
    {
      name: 'analyticsTools',
      type: 'text',
      maxLength: 255,
    },
    {
      name: 'targetAudience',
      type: 'text',
      maxLength: 255,
    },
    {
      name: 'message',
      type: 'textarea',
      maxLength: 5000,
    },
    {
      name: 'consent',
      type: 'checkbox',
      required: true,
      defaultValue: false,
      admin: {
        description: 'The requester agreed to be contacted about this audit request.',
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
      defaultValue: 'free-audit',
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'reviewStatus',
      type: 'select',
      required: true,
      defaultValue: 'new',
      options: [
        { label: 'New', value: 'new' },
        { label: 'In review', value: 'in_review' },
        { label: 'Completed', value: 'completed' },
        { label: 'Not a fit', value: 'not_a_fit' },
      ],
      admin: {
        position: 'sidebar',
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
