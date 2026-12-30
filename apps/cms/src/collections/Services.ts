import type { CollectionConfig } from 'payload'
import { adminOnly } from '../access'
import { bustPublicHomeContentCache } from '../utils/dashboardCache'
import {
  htmlLexicalEditor,
  publishedAtField,
  seoFields,
  contentTaxonomyFields,
  serviceContentFields,
  statusField,
} from '../fields'

export const Services: CollectionConfig = {
  slug: 'services',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'status', 'displayOrder', 'updatedAt'],
    group: 'Content',
  },
  access: {
    read: () => true,
    create: adminOnly,
    update: adminOnly,
    delete: adminOnly,
  },
  fields: [
    ...serviceContentFields.map((field) =>
      field && 'type' in field && field.type === 'richText'
        ? { ...field, editor: htmlLexicalEditor() }
        : field,
    ),
    ...contentTaxonomyFields,
    statusField,
    publishedAtField,
    {
      name: 'displayOrder',
      type: 'number',
      defaultValue: 0,
      min: 0,
      admin: {
        position: 'sidebar',
        description: 'Controls the order services appear in listings.',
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
