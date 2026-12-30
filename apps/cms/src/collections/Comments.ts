import { APIError, type CollectionConfig, type Payload } from 'payload'
import type { User } from '../payload-types'
import { adminOnly } from '../access'

export const COMMENTABLE_CONTENT_TYPES = [
  'posts',
  'portfolios',
  'case-studies',
  'tools',
  'services',
] as const

export type CommentContentType = (typeof COMMENTABLE_CONTENT_TYPES)[number]

export function isCommentContentType(value: unknown): value is CommentContentType {
  return (
    typeof value === 'string' &&
    (COMMENTABLE_CONTENT_TYPES as readonly string[]).includes(value)
  )
}

export function normalizeCommentContentId(value: unknown): number | null {
  const id =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
        ? Number(value)
        : Number.NaN

  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export async function isPublishedCommentTarget(
  payload: Payload,
  contentType: CommentContentType,
  contentId: number,
): Promise<boolean> {
  const content = await payload.find({
    collection: contentType,
    where: {
      and: [
        { id: { equals: contentId } },
        { status: { equals: 'published' } },
      ],
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return content.docs.length > 0
}

export function canCreateComment(
  user: Pick<User, 'role' | 'isActive'> | null | undefined,
): boolean {
  return user?.role === 'member' && user.isActive === true
}

export const Comments: CollectionConfig = {
  slug: 'comments',
  admin: {
    useAsTitle: 'authorName',
    defaultColumns: ['authorName', 'contentType', 'contentId', 'createdAt'],
    group: 'Content',
  },
  access: {
    read: adminOnly,
    create: ({ req }) => canCreateComment(req.user),
    update: adminOnly,
    delete: adminOnly,
  },
  fields: [
    {
      name: 'contentType',
      type: 'select',
      required: true,
      options: [
        { label: 'Article', value: 'posts' },
        { label: 'Portfolio', value: 'portfolios' },
        { label: 'Case Study', value: 'case-studies' },
        { label: 'Business Tool', value: 'tools' },
        { label: 'Service', value: 'services' },
      ],
      admin: {
        position: 'sidebar',
        description: 'The published content item this comment belongs to.',
      },
    },
    {
      name: 'contentId',
      type: 'number',
      min: 1,
      admin: {
        position: 'sidebar',
        description: 'The ID of the selected content item.',
      },
    },
    {
      name: 'author',
      type: 'relationship',
      relationTo: 'users',
      maxDepth: 0,
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'authorName',
      type: 'text',
      required: true,
      admin: { readOnly: true },
    },
    {
      name: 'content',
      type: 'textarea',
      required: true,
      maxLength: 2000,
    },
  ],
  indexes: [{ fields: ['contentType', 'contentId', 'createdAt'] }],
  hooks: {
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (operation !== 'create') return data

        const user = req.user
        if (!user || !canCreateComment(user)) {
          throw new APIError('An active member account is required to comment.', 403)
        }
        if (!data) {
          throw new APIError('A comment body is required.', 400)
        }

        const contentType = data.contentType
        const contentId = normalizeCommentContentId(data.contentId)
        if (!isCommentContentType(contentType) || contentId === null) {
          throw new APIError('A valid content type and ID are required.', 400)
        }

        if (!(await isPublishedCommentTarget(req.payload, contentType, contentId))) {
          throw new APIError('Comments are only allowed on published content.', 400)
        }

        const authorName = [user.firstName, user.lastName]
          .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
          .join(' ')

        return {
          ...data,
          contentType,
          contentId,
          author: user.id,
          authorName: authorName || user.email,
        }
      },
    ],
  },
}
