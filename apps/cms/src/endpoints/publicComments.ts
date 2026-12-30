import type { PayloadRequest } from 'payload'
import {
  isPublishedCommentTarget,
  isCommentContentType,
  normalizeCommentContentId,
} from '../collections/Comments'

export async function publicCommentsHandler(req: PayloadRequest): Promise<Response> {
  const query = req.query as
    | { contentType?: unknown; contentId?: unknown }
    | undefined
  const contentType = query?.contentType
  const contentId = normalizeCommentContentId(query?.contentId)
  if (!isCommentContentType(contentType) || contentId === null) {
    return Response.json(
      { error: 'A valid contentType and contentId are required.' },
      { status: 400 },
    )
  }

  try {
    if (!(await isPublishedCommentTarget(req.payload, contentType, contentId))) {
      return Response.json(
        { error: 'Published content not found.', code: 'PUBLISHED_CONTENT_NOT_FOUND' },
        { status: 404 },
      )
    }

    const comments = await req.payload.find({
      collection: 'comments',
      where: {
        and: [
          { contentType: { equals: contentType } },
          { contentId: { equals: contentId } },
        ],
      },
      limit: 100,
      sort: '-createdAt',
      depth: 0,
      overrideAccess: true,
    })

    return Response.json({
      docs: comments.docs.map(({ id, content, authorName, createdAt }) => ({
        id,
        content,
        authorName,
        createdAt,
      })),
    })
  } catch (error: unknown) {
    console.error('[public-comments] Failed to load comments:', error)
    return Response.json({ error: 'Comments could not be loaded.' }, { status: 500 })
  }
}
