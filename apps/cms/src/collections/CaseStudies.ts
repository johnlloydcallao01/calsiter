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
    description: 'Required cover image displayed with this case study.',
  },
}

export const CaseStudies: CollectionConfig = {
  slug: 'case-studies',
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
      name: 'executiveSummary',
      type: 'textarea',
      required: true,
      admin: {
        description: 'A concise overview of the client, work, and outcome.',
      },
    },
    featuredImage,
    {
      name: 'clientName',
      type: 'text',
      admin: {
        description: 'Use only a client-approved name; leave blank when the client must remain confidential.',
      },
    },
    {
      name: 'industry',
      type: 'text',
      required: true,
      admin: {
        description: 'Client industry or market.',
      },
    },
    {
      name: 'engagementType',
      type: 'text',
      admin: {
        description: 'Briefly describe the project or engagement.',
      },
    },
    {
      name: 'projectDuration',
      type: 'text',
      admin: {
        description: 'Optional duration, such as “3 months” or “Ongoing”.',
      },
    },
    {
      name: 'relatedServices',
      type: 'relationship',
      relationTo: 'services',
      hasMany: true,
      admin: {
        description: 'Services delivered as part of this engagement.',
      },
    },
    ...contentTaxonomyFields,
    {
      name: 'challenge',
      type: 'richText',
      editor: htmlLexicalEditor(),
      required: true,
      admin: {
        description: 'Explain the client’s context, problem, and why it mattered.',
      },
    },
    {
      name: 'objectives',
      type: 'array',
      minRows: 1,
      admin: {
        description: 'List the agreed goals or success criteria.',
      },
      fields: [
        {
          name: 'objective',
          type: 'text',
          required: true,
        },
      ],
    },
    {
      name: 'approach',
      type: 'richText',
      editor: htmlLexicalEditor(),
      required: true,
      admin: {
        description: 'Describe the strategy and reasoning behind the work.',
      },
    },
    {
      name: 'execution',
      type: 'richText',
      editor: htmlLexicalEditor(),
      required: true,
      admin: {
        description: 'Explain what was delivered and how the work was carried out.',
      },
    },
    {
      name: 'results',
      type: 'array',
      minRows: 1,
      admin: {
        description: 'Use verified measurements where available; qualitative outcomes are also supported.',
      },
      fields: [
        {
          name: 'metric',
          type: 'text',
          required: true,
          admin: {
            description: 'Outcome or metric, such as “Qualified inquiries” or “Conversion rate”.',
          },
        },
        {
          name: 'value',
          type: 'text',
          required: true,
          admin: {
            description: 'Verified value or concise qualitative result.',
          },
        },
        {
          name: 'context',
          type: 'textarea',
          admin: {
            description: 'Optional measurement period, baseline, or supporting context.',
          },
        },
      ],
    },
    {
      name: 'gallery',
      type: 'relationship',
      relationTo: 'media',
      hasMany: true,
      admin: {
        description: 'Optional supporting project images.',
      },
    },
    {
      name: 'testimonial',
      type: 'group',
      fields: [
        {
          name: 'quote',
          type: 'textarea',
        },
        {
          name: 'attributionName',
          type: 'text',
        },
        {
          name: 'attributionRole',
          type: 'text',
        },
      ],
    },
    statusField,
    publishedAtField,
    {
      name: 'displayOrder',
      type: 'number',
      defaultValue: 0,
      min: 0,
      admin: {
        position: 'sidebar',
        description: 'Controls the order case studies appear in listings.',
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
