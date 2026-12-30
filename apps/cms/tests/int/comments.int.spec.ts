import { describe, expect, it } from 'vitest'
import {
  canCreateComment,
  isCommentContentType,
  normalizeCommentContentId,
} from '../../src/collections/Comments'
import { publicCommentsHandler } from '../../src/endpoints/publicComments'
import type { PayloadRequest } from 'payload'

describe('general comment validation', () => {
  it('allows only active member accounts to create comments', () => {
    expect(canCreateComment({ role: 'member', isActive: true })).toBe(true)
    expect(canCreateComment({ role: 'member', isActive: false })).toBe(false)
    expect(canCreateComment({ role: 'customer', isActive: true })).toBe(false)
    expect(canCreateComment(null)).toBe(false)
  })

  it('accepts only configured public content types', () => {
    expect(isCommentContentType('posts')).toBe(true)
    expect(isCommentContentType('portfolios')).toBe(true)
    expect(isCommentContentType('case-studies')).toBe(true)
    expect(isCommentContentType('tools')).toBe(true)
    expect(isCommentContentType('services')).toBe(true)
    expect(isCommentContentType('users')).toBe(false)
  })

  it('normalizes positive safe content IDs and rejects invalid IDs', () => {
    expect(normalizeCommentContentId(12)).toBe(12)
    expect(normalizeCommentContentId('12')).toBe(12)
    expect(normalizeCommentContentId('0')).toBeNull()
    expect(normalizeCommentContentId('1.5')).toBeNull()
    expect(normalizeCommentContentId(Number.MAX_SAFE_INTEGER + 1)).toBeNull()
  })

  it('returns comments only after confirming the target is published', async () => {
    const queries: Record<string, unknown>[] = []
    const find = async (query: Record<string, unknown>) => {
      queries.push(query)
      if (query.collection === 'portfolios') {
        return { docs: [{ id: 8, status: 'published' }] }
      }
      return {
        docs: [
          {
            id: 21,
            content: 'Useful work.',
            authorName: 'Member',
            createdAt: '2026-12-30T12:00:00.000Z',
            author: 4,
          },
        ],
      }
    }
    const req = {
      query: { contentType: 'portfolios', contentId: '8' },
      payload: { find },
    } as unknown as PayloadRequest

    const response = await publicCommentsHandler(req)

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      docs: [
        {
          id: 21,
          content: 'Useful work.',
          authorName: 'Member',
          createdAt: '2026-12-30T12:00:00.000Z',
        },
      ],
    })
    expect(queries[0]).toMatchObject({ collection: 'portfolios' })
    expect(queries[1]).toMatchObject({
      collection: 'comments',
      where: {
        and: [
          { contentType: { equals: 'portfolios' } },
          { contentId: { equals: 8 } },
        ],
      },
    })
  })

  it('rejects invalid targets without querying content', async () => {
    const find = async () => ({ docs: [] })
    const req = {
      query: { contentType: 'users', contentId: '8' },
      payload: { find },
    } as unknown as PayloadRequest

    const response = await publicCommentsHandler(req)

    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ error: expect.any(String) })
  })

  it('does not expose comments for an unpublished target', async () => {
    const find = async () => ({ docs: [] })
    const req = {
      query: { contentType: 'portfolios', contentId: '8' },
      payload: { find },
    } as unknown as PayloadRequest

    const response = await publicCommentsHandler(req)

    expect(response.status).toBe(404)
  })
})
