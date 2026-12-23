import type { Payload } from 'payload'
import { sql } from 'drizzle-orm'

export type ProductTag = {
  id: number
  name: string
  slug: string
  tag_type: string
  color: string | null
  is_active: boolean
}

function relationId(value: unknown): number | null {
  if (typeof value === 'number' && Number.isSafeInteger(value)) return value
  if (typeof value === 'string' && /^\d+$/.test(value)) return Number(value)
  if (value && typeof value === 'object' && 'id' in value) {
    return relationId((value as { id?: unknown }).id)
  }
  return null
}

function sanitizeTag(value: unknown): ProductTag | null {
  if (!value || typeof value !== 'object') return null
  const tag = value as Record<string, unknown>
  const id = relationId(tag.id)
  if (id === null || typeof tag.name !== 'string') return null
  return {
    id,
    name: tag.name,
    slug: typeof tag.slug === 'string' ? tag.slug : '',
    tag_type: typeof tag.tag_type === 'string' ? tag.tag_type : 'general',
    color: typeof tag.color === 'string' ? tag.color : null,
    is_active: tag.is_active !== false,
  }
}

export async function getProductTags(payload: Payload, productId: number): Promise<ProductTag[]> {
  const product = await payload.findByID({
    collection: 'products',
    id: productId,
    depth: 1,
    overrideAccess: true,
  })

  const tags = new Map<number, ProductTag>()
  for (const value of (product as unknown as { tags?: unknown[] }).tags ?? []) {
    const tag = sanitizeTag(value)
    if (tag) tags.set(tag.id, tag)
  }
  return Array.from(tags.values())
}

export async function getProductTagCounts(payload: Payload): Promise<Map<number, number>> {
  const result = await payload.db.drizzle.execute(sql`
    SELECT prod_tags_id AS tag_id, COUNT(DISTINCT parent_id)::int AS product_count
    FROM products_rels
    WHERE path = 'tags' AND prod_tags_id IS NOT NULL
    GROUP BY prod_tags_id
  ` as never) as unknown as { rows?: Array<{ tag_id: unknown; product_count: unknown }> }

  if (!Array.isArray(result.rows)) {
    throw new Error('Failed to read product tag counts.')
  }

  const counts = new Map<number, number>()
  for (const row of result.rows) {
    const tagId = Number(row.tag_id)
    const count = Number(row.product_count)
    if (!Number.isSafeInteger(tagId) || !Number.isSafeInteger(count)) {
      throw new Error('Product tag count query returned invalid data.')
    }
    counts.set(tagId, count)
  }
  return counts
}

export async function getProductTagCount(payload: Payload, tagId: number): Promise<number> {
  const result = await payload.db.drizzle.execute(sql`
    SELECT COUNT(DISTINCT parent_id)::int AS product_count
    FROM products_rels
    WHERE path = 'tags' AND prod_tags_id = ${tagId}
  ` as never) as unknown as { rows?: Array<{ product_count: unknown }> }

  if (!Array.isArray(result.rows) || result.rows.length !== 1) {
    throw new Error('Failed to read product tag count.')
  }
  const count = Number(result.rows[0].product_count)
  if (!Number.isSafeInteger(count)) {
    throw new Error('Product tag count query returned invalid data.')
  }
  return count
}

export async function validateProductTagIds(
  payload: Payload,
  productId: number,
  rawTagIds: unknown,
): Promise<number[]> {
  if (!Array.isArray(rawTagIds) || rawTagIds.some((id) =>
    !(typeof id === 'number' && Number.isSafeInteger(id) && id > 0)
    && !(typeof id === 'string' && /^\d+$/.test(id) && Number(id) > 0)
  )) {
    throw new Error('Tags must be a list of valid tag IDs.')
  }

  const selectedIds = Array.from(new Set(rawTagIds.map(Number)))
  const product = await payload.findByID({
    collection: 'products',
    id: productId,
    depth: 0,
    overrideAccess: true,
  })
  const existingIds = new Set(
    ((product as unknown as { tags?: unknown[] }).tags ?? [])
      .map(relationId)
      .filter((id): id is number => id !== null),
  )
  const newIds = selectedIds.filter((id) => !existingIds.has(id))

  if (newIds.length) {
    const validTags = await payload.find({
      collection: 'prod-tags',
      where: {
        and: [
          { id: { in: newIds } },
          { is_active: { equals: true } },
        ],
      },
      limit: newIds.length,
      pagination: false,
      depth: 0,
      overrideAccess: true,
    } as any)
    if (validTags.docs.length !== newIds.length) {
      throw new Error('One or more selected tags are unavailable.')
    }
  }
  return selectedIds
}
