import type { Access, CollectionConfig, FieldAccess, Where } from 'payload'
import { adminOnly } from '../access'
import { contentTaxonomyFields, publishedAtField, statusField } from '../fields'
import { bustPublicHomeContentCache } from '../utils/dashboardCache'

const publicTestimonialWhere: Where = {
  and: [
    { status: { equals: 'published' } },
    {
      or: [
        { permissionToPublish: { equals: true } },
        { isIllustrativeSample: { equals: true } },
      ],
    },
  ],
}

const approvedTestimonialWhere: Where = {
  and: [
    { status: { equals: 'published' } },
    { permissionToPublish: { equals: true } },
  ],
}

const publicRead: Access = ({ req: { user } }) => {
  if (user?.role === 'admin') return true
  return process.env.NODE_ENV === 'development'
    ? publicTestimonialWhere
    : approvedTestimonialWhere
}

const adminFieldOnly: FieldAccess = ({ req: { user } }) => user?.role === 'admin'

export const Testimonials: CollectionConfig = {
  slug: 'testimonials',
  admin: {
    useAsTitle: 'attributionName',
    defaultColumns: ['attributionName', 'organization', 'status', 'displayOrder', 'updatedAt'],
    group: 'Content',
  },
  access: {
    read: publicRead,
    create: adminOnly,
    update: adminOnly,
    delete: adminOnly,
  },
  fields: [
    {
      name: 'quote',
      type: 'textarea',
      required: true,
      admin: {
        description: 'The exact client-approved testimonial quote.',
      },
    },
    {
      name: 'attributionName',
      type: 'text',
      required: true,
      admin: {
        description: 'Name approved for publication.',
      },
    },
    {
      name: 'attributionRole',
      type: 'text',
      admin: {
        description: 'Client-approved job title or role.',
      },
    },
    {
      name: 'organization',
      type: 'text',
      admin: {
        description: 'Client-approved organization name.',
      },
    },
    {
      name: 'organizationWebsite',
      type: 'text',
      admin: {
        description: 'Optional public URL for the organization.',
      },
    },
    {
      name: 'portrait',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: 'Optional portrait approved for publication.',
      },
    },
    {
      name: 'organizationLogo',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: 'Optional organization logo approved for publication.',
      },
    },
    {
      name: 'relatedServices',
      type: 'relationship',
      relationTo: 'services',
      hasMany: true,
      admin: {
        description: 'Services referenced by this testimonial.',
      },
    },
    {
      name: 'caseStudy',
      type: 'relationship',
      relationTo: 'case-studies',
      admin: {
        description: 'Optional related case study.',
      },
    },
    ...contentTaxonomyFields,
    {
      name: 'permissionToPublish',
      type: 'checkbox',
      required: true,
      defaultValue: false,
      admin: {
        description: 'Confirm the client explicitly approved publishing the quote and attribution.',
      },
    },
    {
      name: 'isIllustrativeSample',
      type: 'checkbox',
      required: true,
      defaultValue: false,
      admin: {
        description:
          'Use only for clearly labeled fictional examples. Does not represent client approval or a real endorsement.',
      },
    },
    {
      name: 'permissionDetails',
      type: 'textarea',
      access: {
        read: adminFieldOnly,
        update: adminFieldOnly,
      },
      admin: {
        description: 'Internal consent reference only; do not enter sensitive personal information.',
      },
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
        description: 'Controls the order testimonials appear in listings.',
      },
    },
  ],
  versions: {
    drafts: true,
  },
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        const status = data.status ?? originalDoc?.status
        const permissionToPublish = data.permissionToPublish ?? originalDoc?.permissionToPublish
        const isIllustrativeSample =
          data.isIllustrativeSample ?? originalDoc?.isIllustrativeSample

        if (
          status === 'published' &&
          permissionToPublish !== true &&
          isIllustrativeSample !== true
        ) {
          throw new Error(
            'Confirm permission to publish the testimonial or mark it as an illustrative sample.',
          )
        }

        return data
      },
    ],
    afterChange: [async () => { await bustPublicHomeContentCache() }],
    afterDelete: [async () => { await bustPublicHomeContentCache() }],
  },
}
