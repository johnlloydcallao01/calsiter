import { describe, expect, it, vi } from 'vitest'
import {
  getProductTagCount,
  getProductTagCounts,
  getProductTags,
  validateProductTagIds,
} from '../../src/services/productTags'

function makePayload(options: {
  product?: Record<string, any>
  tags?: Array<Record<string, any>>
  tagCounts?: Array<{ tag_id: unknown; product_count: unknown }>
} = {}) {
  const product = options.product || { id: 12, tags: [] }
  const tags = options.tags || []
  const find = vi.fn(async ({ collection }: { collection: string }) => ({
    docs: collection === 'prod-tags' ? tags : [],
  }))
  const findByID = vi.fn(async () => product)
  const execute = vi.fn(async () => ({ rows: options.tagCounts || [] }))
  return { find, findByID, db: { drizzle: { execute } } }
}

describe('product tag assignments', () => {
  it('returns unique sanitized tags from the product relationship', async () => {
    const payload = makePayload({
      product: {
        id: 12,
        tags: [
          { id: 4, name: 'Spicy', slug: 'spicy', tag_type: 'spice_level', is_active: true },
          { id: 4, name: 'Spicy', slug: 'spicy', tag_type: 'spice_level', is_active: true },
        ],
      },
    })

    await expect(getProductTags(payload as never, 12)).resolves.toEqual([
      { id: 4, name: 'Spicy', slug: 'spicy', tag_type: 'spice_level', color: null, is_active: true },
    ])
  })

  it('accepts existing assignments and validates new active tag IDs', async () => {
    const payload = makePayload({
      product: { id: 12, tags: [4] },
      tags: [{ id: 6, is_active: true }],
    })

    await expect(validateProductTagIds(payload as never, 12, [4, '6', 6]))
      .resolves.toEqual([4, 6])
  })

  it('reads product counts from the relationship table query', async () => {
    const payload = makePayload({
      tagCounts: [
        { tag_id: 4, product_count: '3' },
        { tag_id: 6, product_count: 1 },
      ],
    })

    await expect(getProductTagCounts(payload as never)).resolves.toEqual(new Map([[4, 3], [6, 1]]))
  })

  it('reads a single tag product count', async () => {
    const payload = makePayload({
      tagCounts: [{ tag_id: 4, product_count: '3' }],
    })

    await expect(getProductTagCount(payload as never, 4)).resolves.toBe(3)
  })

  it('rejects new inactive or unknown tags before product changes', async () => {
    const payload = makePayload({ tags: [] })

    await expect(validateProductTagIds(payload as never, 12, [999]))
      .rejects.toThrow('One or more selected tags are unavailable.')
  })
})
