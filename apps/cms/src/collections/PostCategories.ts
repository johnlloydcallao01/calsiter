import type { CollectionConfig } from 'payload'
import { adminOnly } from '../access'
import { bustPublicHomeContentCache } from '../utils/dashboardCache'

export const PostCategories: CollectionConfig = {
  slug: 'post-categories',
  labels: {
    singular: 'Category',
    plural: 'Categories',
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug'],
    group: 'Content',
    description: 'Shared categories for posts, services, portfolios, case studies, tools, and testimonials.',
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
      unique: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'media',
      type: 'group',
      fields: [
        {
          name: 'icon',
          type: 'upload',
          relationTo: 'media',
          admin: {
            description: 'Category icon (SVG preferred)',
          },
        },
      ],
      admin: {
        description: 'Visual elements for the category',
      },
    },
  ],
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
