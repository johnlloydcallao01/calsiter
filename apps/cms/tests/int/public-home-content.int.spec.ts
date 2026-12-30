import { describe, expect, it, vi } from 'vitest'
import type { PayloadRequest } from 'payload'
import { buildPublicHomeContent } from '../../src/endpoints/publicHomeContent'

describe('public homepage content', () => {
  it('loads all homepage collections in parallel with card-only field selections', async () => {
    const queries: Record<string, unknown>[] = []
    const find = vi.fn(async (query: Record<string, unknown>) => {
      queries.push(query)
      return { docs: [], hasNextPage: false, nextPage: null }
    })
    const req = { payload: { find } } as unknown as PayloadRequest

    const content = await buildPublicHomeContent(req)

    expect(find).toHaveBeenCalledTimes(8)
    expect(content).toEqual({
      categories: [],
      tags: [],
      posts: [],
      services: [],
      portfolios: [],
      caseStudies: [],
      tools: [],
      testimonials: [],
    })
    expect(queries.map((query) => query.collection).sort()).toEqual([
      'case-studies',
      'portfolios',
      'post-categories',
      'post-tags',
      'posts',
      'services',
      'testimonials',
      'tools',
    ])
    for (const query of queries) {
      expect(query).toHaveProperty('select')
      expect(query).toHaveProperty('limit', 100)
    }
  })

  it('loads additional pages when a collection has more than 100 records', async () => {
    const requests: Record<string, unknown>[] = []
    const find = vi.fn(async (query: Record<string, unknown>) => {
      requests.push(query)
      if (query.collection === 'posts' && query.page === 1) {
        return {
          docs: [{ id: 1 }],
          hasNextPage: true,
          nextPage: 2,
        }
      }
      return { docs: [], hasNextPage: false, nextPage: null }
    })
    const req = { payload: { find } } as unknown as PayloadRequest

    await buildPublicHomeContent(req)

    expect(
      requests.filter((query) => query.collection === 'posts').map((query) => query.page),
    ).toEqual([1, 2])
  })
})
