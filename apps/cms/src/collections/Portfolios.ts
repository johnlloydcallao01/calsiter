import type { CollectionConfig, Field } from 'payload'
import { adminOnly } from '../access'
import { bustPublicHomeContentCache } from '../utils/dashboardCache'
import {
  htmlLexicalEditor,
  publishedAtField,
  seoFields,
  slugField,
  contentTaxonomyFields,
  statusField,
  titleField,
} from '../fields'

const featuredImage: Field = {
  name: 'featuredImage',
  type: 'relationship',
  relationTo: 'media',
  required: true,
  admin: {
    description: 'Primary cover image displayed in portfolio listings.',
  },
}

export const Portfolios: CollectionConfig = {
  slug: 'portfolios',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'clientName', 'industry', 'status', 'displayOrder', 'updatedAt'],
    group: 'Content',
  },
  access: {
    read: () => true,
    create: adminOnly,
    update: adminOnly,
    delete: adminOnly,
  },
  fields: [
    titleField,
    slugField,
    {
      name: 'summary',
      type: 'textarea',
      required: true,
      admin: {
        description: 'Concise project overview used in portfolio cards and detail headers.',
      },
    },
    {
      name: 'description',
      type: 'richText',
      editor: htmlLexicalEditor(),
      admin: {
        description: 'Optional detailed description of the project.',
      },
    },
    featuredImage,
    {
      name: 'gallery',
      type: 'relationship',
      relationTo: 'media',
      hasMany: true,
      admin: {
        description: 'Supporting project images.',
      },
    },
    {
      name: 'clientName',
      type: 'text',
      admin: {
        description: 'Optional client or project name.',
      },
    },
    {
      name: 'industry',
      type: 'text',
      admin: {
        description: 'Client industry or project market.',
      },
    },
    {
      name: 'disciplines',
      type: 'array',
      admin: {
        description: 'Services, capabilities, or disciplines represented by the project.',
      },
      fields: [
        {
          name: 'discipline',
          type: 'text',
          required: true,
        },
      ],
    },
    ...contentTaxonomyFields,
    {
      name: 'relatedServices',
      type: 'relationship',
      relationTo: 'services',
      hasMany: true,
    },
    {
      name: 'relatedCaseStudy',
      type: 'relationship',
      relationTo: 'case-studies',
      admin: {
        description: 'Optional detailed case study associated with this portfolio item.',
      },
    },
    {
      name: 'projectUrl',
      type: 'text',
      admin: {
        description: 'Optional live-project or external portfolio URL.',
      },
    },
    {
      name: 'completionDate',
      type: 'date',
      admin: {
        date: {
          pickerAppearance: 'dayOnly',
        },
      },
    },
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
      name: 'displayOrder',
      type: 'number',
      defaultValue: 0,
      min: 0,
      admin: {
        position: 'sidebar',
        description: 'Controls the order portfolio items appear in listings.',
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
        if (!data.slug && data.title) {
          data.slug = data.title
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
