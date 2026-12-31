import type { CollectionConfig, Field } from 'payload'
import { adminOnly } from '../access'
import { bustPublicHomeContentCache } from '../utils/dashboardCache'
import {
  contentField,
  htmlLexicalEditor,
  publishedAtField,
  seoFields,
  slugField,
  contentTaxonomyFields,
  statusField,
} from '../fields'

const absoluteUrl: Field = {
  name: 'websiteUrl',
  type: 'text',
  required: true,
  validate: (value: unknown) => {
    if (typeof value !== 'string' || value.length === 0) return 'Website URL is required.'
    try {
      const url = new URL(value)
      return ['http:', 'https:'].includes(url.protocol) ? true : 'Website URL must use http or https.'
    } catch {
      return 'Enter a valid absolute URL.'
    }
  },
  admin: {
    description: 'Primary public URL for the tool.',
  },
}

export const Tools: CollectionConfig = {
  slug: 'tools',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'websiteUrl', 'status', 'featured', 'displayOrder', 'updatedAt'],
    group: 'Content',
  },
  access: {
    read: () => true,
    create: adminOnly,
    update: adminOnly,
    delete: adminOnly,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      admin: {
        description: 'The tool’s public name.',
      },
    },
    slugField,
    {
      name: 'vendorName',
      type: 'text',
      admin: {
        description: 'Optional company or vendor name.',
      },
    },
    {
      name: 'tagline',
      type: 'text',
      required: true,
      admin: {
        description: 'Short, one-line description used in directory cards.',
      },
    },
    {
      name: 'summary',
      type: 'textarea',
      required: true,
      admin: {
        description: 'Concise overview used in directory listings.',
      },
    },
    contentField,
    {
      name: 'description',
      type: 'richText',
      editor: htmlLexicalEditor(),
      admin: {
        description: 'Detailed tool description.',
      },
    },
    absoluteUrl,
    {
      name: 'documentationUrl',
      type: 'text',
      validate: (value: unknown) => {
        if (!value) return true
        if (typeof value !== 'string') return 'Enter a valid URL.'
        try {
          const url = new URL(value)
          return ['http:', 'https:'].includes(url.protocol) ? true : 'URL must use http or https.'
        } catch {
          return 'Enter a valid absolute URL.'
        }
      },
    },
    {
      name: 'pricingUrl',
      type: 'text',
      validate: (value: unknown) => {
        if (!value) return true
        if (typeof value !== 'string') return 'Enter a valid URL.'
        try {
          const url = new URL(value)
          return ['http:', 'https:'].includes(url.protocol) ? true : 'URL must use http or https.'
        } catch {
          return 'Enter a valid absolute URL.'
        }
      },
    },
    {
      name: 'logo',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: 'Square or near-square tool logo.',
      },
    },
    {
      name: 'screenshots',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      admin: {
        description: 'Optional screenshots or product imagery.',
      },
    },
    {
      name: 'platforms',
      type: 'select',
      hasMany: true,
      options: [
        { label: 'Web', value: 'web' },
        { label: 'macOS', value: 'macos' },
        { label: 'Windows', value: 'windows' },
        { label: 'Linux', value: 'linux' },
        { label: 'iOS', value: 'ios' },
        { label: 'Android', value: 'android' },
        { label: 'Browser Extension', value: 'browser-extension' },
        { label: 'API', value: 'api' },
      ],
    },
    {
      name: 'pricingModels',
      type: 'select',
      hasMany: true,
      options: [
        { label: 'Free', value: 'free' },
        { label: 'Freemium', value: 'freemium' },
        { label: 'Paid', value: 'paid' },
        { label: 'Subscription', value: 'subscription' },
        { label: 'One-time', value: 'one-time' },
        { label: 'Usage-based', value: 'usage-based' },
        { label: 'Enterprise', value: 'enterprise' },
        { label: 'Contact for pricing', value: 'contact' },
      ],
    },
    {
      name: 'hasFreeTier',
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'pricingNote',
      type: 'textarea',
      admin: {
        description: 'Optional concise pricing summary.',
      },
    },
    {
      name: 'features',
      type: 'array',
      admin: {
        description: 'Key capabilities shown on the tool detail page.',
      },
      fields: [
        {
          name: 'feature',
          type: 'text',
          required: true,
        },
      ],
    },
    {
      name: 'useCases',
      type: 'array',
      fields: [
        {
          name: 'useCase',
          type: 'text',
          required: true,
        },
      ],
    },
    ...contentTaxonomyFields,
    statusField,
    publishedAtField,
    {
      name: 'featured',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'editorPick',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'displayOrder',
      type: 'number',
      defaultValue: 0,
      min: 0,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'verificationStatus',
      type: 'select',
      defaultValue: 'unverified',
      options: [
        { label: 'Unverified', value: 'unverified' },
        { label: 'Checking', value: 'checking' },
        { label: 'Verified', value: 'verified' },
        { label: 'Outdated', value: 'outdated' },
      ],
    },
    {
      name: 'lastVerifiedAt',
      type: 'date',
    },
    {
      name: 'sponsored',
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'affiliateDisclosure',
      type: 'textarea',
      admin: {
        description: 'Optional disclosure shown when affiliate or sponsored relationships apply.',
      },
    },
    seoFields,
  ],
  versions: {
    drafts: true,
  },
  hooks: {
    beforeChange: [
      ({ data }) => {
        if (!data.slug && data.name) {
          data.slug = data.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
        }
        return data
      },
    ],
    afterChange: [async () => { await bustPublicHomeContentCache() }],
    afterDelete: [async () => { await bustPublicHomeContentCache() }],
  },
}
