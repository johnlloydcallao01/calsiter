import type { CollectionConfig } from 'payload'
import { adminOnly } from '../access'

export const AuditAttachments: CollectionConfig = {
  slug: 'audit-attachments',
  admin: {
    useAsTitle: 'filename',
    defaultColumns: ['filename', 'mimeType', 'filesize', 'createdAt'],
    group: 'Leads & Conversion',
    description: 'Private supporting files submitted with free audit requests.',
  },
  access: {
    create: () => false,
    read: adminOnly,
    update: adminOnly,
    delete: adminOnly,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      admin: {
        readOnly: true,
      },
    },
  ],
  upload: {
    mimeTypes: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
  },
}
