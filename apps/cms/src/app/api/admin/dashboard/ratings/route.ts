import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import { sql, type SQL } from 'drizzle-orm'
import configPromise from '@payload-config'
import { authenticateAdmin } from '@/utils/mediaLibrary'
import { withAdminRequestSlot } from '@/utils/adminRequestGate'
import { getOrBuildDashboard } from '@/utils/dashboardCache'

type RatingListRow = {
  docs: Array<Record<string, unknown>>
  filtered_total: number | string
  total_ratings: number | string
  average_rating: number | string
  distribution: Array<{ rating: number | string; count: number | string }> | null
}

function number(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return fallback
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

export async function GET(request: NextRequest) {
  try {
    const payload = await getPayload({ config: configPromise })
    const admin = await authenticateAdmin(payload, request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized: admin authentication required' }, { status: 401 })

    const { searchParams } = new URL(request.url)
    const page = Math.min(10000, Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20', 10) || 20))
    const search = searchParams.get('search')?.trim().slice(0, 100) || ''
    const requestedRating = parseInt(searchParams.get('rating') || '0', 10)
    const rating = [1, 2, 3, 4, 5].includes(requestedRating) ? requestedRating : 0
    const requestedSort = searchParams.get('sort') || '-createdAt'
    const sort = /^-?(createdAt|updatedAt|rating)$/.test(requestedSort) ? requestedSort : '-createdAt'
    const bypassCache = searchParams.get('refresh') === 'true'

    const cacheParams = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      sort,
    })
    if (search) cacheParams.set('search', search)
    if (rating) cacheParams.set('rating', String(rating))
    const cacheKey = `admin:dashboard:ratings:v1:${cacheParams.toString()}`

    const { data, status } = await getOrBuildDashboard(
      cacheKey,
      60,
      () => withAdminRequestSlot(async () => {
        const conditions: SQL[] = []
        if (rating) conditions.push(sql`ar.rating = ${rating}`)
        if (search) {
          const escapedSearch = search.replace(/[\\%_]/g, '\\$&')
          const pattern = `%${escapedSearch}%`
          conditions.push(sql`(
            ar.comment ILIKE ${pattern}
            OR c.email ILIKE ${pattern}
            OR u.email ILIKE ${pattern}
            OR u.first_name ILIKE ${pattern}
            OR u.last_name ILIKE ${pattern}
          )`)
        }

        const where = conditions.length ? sql.join(conditions, sql` AND `) : sql`TRUE`
        const orderBy: Record<string, SQL> = {
          '-createdAt': sql`created_at DESC, id DESC`,
          createdAt: sql`created_at ASC, id ASC`,
          '-updatedAt': sql`updated_at DESC, id DESC`,
          '-rating': sql`rating DESC, created_at DESC, id DESC`,
          rating: sql`rating ASC, created_at DESC, id DESC`,
        }
        const result = await payload.db.drizzle.execute(sql`
          WITH rating_summary AS (
            SELECT
              GROUPING(rating) AS is_total,
              rating::numeric::int AS rating,
              COUNT(*)::int AS count,
              COALESCE(AVG(rating::numeric), 0) AS average_rating
            FROM app_ratings
            GROUP BY GROUPING SETS ((), (rating))
          ),
          filtered AS (
            SELECT
              ar.id,
              ar.rating::numeric::int AS rating,
              ar.comment,
              ar.created_at,
              ar.updated_at,
              ar.order_id,
              o.status::text AS order_status,
              c.id AS customer_id,
              COALESCE(c.email, u.email) AS customer_email,
              u.first_name,
              u.last_name,
              COALESCE(m.thumbnail_u_r_l, m.cloudinary_u_r_l, m.url) AS profile_picture
            FROM app_ratings ar
            LEFT JOIN customers c ON c.id = ar.customer_id
            LEFT JOIN users u ON u.id = c.user_id
            LEFT JOIN media m ON m.id = u.profile_picture_id
            LEFT JOIN orders o ON o.id = ar.order_id
            WHERE ${where}
          ),
          page_rows AS (
            SELECT
              filtered.*,
              ROW_NUMBER() OVER (ORDER BY ${orderBy[sort]}) AS row_number
            FROM filtered
            ORDER BY ${orderBy[sort]}
            LIMIT ${limit}
            OFFSET ${(page - 1) * limit}
          ),
          page_result AS (
            SELECT COALESCE(
              jsonb_agg(
                jsonb_build_object(
                  'id', id,
                  'rating', rating,
                  'comment', comment,
                  'createdAt', created_at,
                  'updatedAt', updated_at,
                  'order', CASE WHEN order_id IS NULL THEN NULL ELSE jsonb_build_object('id', order_id, 'status', order_status) END,
                  'customer', jsonb_build_object(
                    'id', customer_id,
                    'email', customer_email,
                    'firstName', first_name,
                    'lastName', last_name,
                    'profilePicture', profile_picture
                  )
                ) ORDER BY row_number
              ),
              '[]'::jsonb
            ) AS docs
            FROM page_rows
          ),
          rating_distribution AS (
            SELECT COALESCE(
              jsonb_agg(jsonb_build_object('rating', rating, 'count', count) ORDER BY rating DESC),
              '[]'::jsonb
            ) AS distribution
            FROM rating_summary
            WHERE is_total = 0
          )
          SELECT
            page_result.docs,
            (SELECT COUNT(*)::int FROM filtered) AS filtered_total,
            (SELECT count FROM rating_summary WHERE is_total = 1) AS total_ratings,
            (SELECT average_rating FROM rating_summary WHERE is_total = 1) AS average_rating,
            rating_distribution.distribution
          FROM page_result
          CROSS JOIN rating_distribution
        ` as never)
        const row = (result as unknown as { rows: RatingListRow[] }).rows[0]
        const totalRatings = number(row.total_ratings)
        const averageRating = number(row.average_rating)
        const counts = new Map((row.distribution || []).map((item) => [number(item.rating), number(item.count)]))
        const distribution = [5, 4, 3, 2, 1].map((star) => {
          const count = counts.get(star) ?? 0
          return {
            rating: star,
            count,
            percentage: totalRatings > 0 ? (count / totalRatings) * 100 : 0,
          }
        })
        const totalDocs = number(row.filtered_total)
        const totalPages = Math.ceil(totalDocs / limit)
        const docs = (row.docs || []).map((doc) => ({
          id: number(doc.id),
          rating: number(doc.rating),
          comment: text(doc.comment) || null,
          createdAt: doc.createdAt ? String(doc.createdAt) : null,
          updatedAt: doc.updatedAt ? String(doc.updatedAt) : null,
          order: doc.order && typeof doc.order === 'object'
            ? {
                id: number((doc.order as Record<string, unknown>).id),
                status: text((doc.order as Record<string, unknown>).status),
              }
            : null,
          customer: doc.customer && typeof doc.customer === 'object'
            ? {
                id: number((doc.customer as Record<string, unknown>).id),
                email: text((doc.customer as Record<string, unknown>).email),
                firstName: text((doc.customer as Record<string, unknown>).firstName),
                lastName: text((doc.customer as Record<string, unknown>).lastName),
                profilePicture: text((doc.customer as Record<string, unknown>).profilePicture) || null,
              }
            : {
                id: 0,
                email: '',
                firstName: '',
                lastName: '',
                profilePicture: null,
              },
        }))

        return {
          docs,
          pagination: {
            page,
            limit,
            totalDocs,
            totalPages,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1,
          },
          overview: {
            averageRating: Math.round(averageRating * 10) / 10,
            totalRatings,
            distribution,
          },
          meta: { search, rating: rating || null, sort, generatedAt: new Date().toISOString() },
        }
      }),
      { bypassCache, awaitRedisWrite: false },
    )

    return NextResponse.json(data, {
      headers: {
        'X-Ratings-Cache': status,
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load app ratings'
    console.error('[admin/dashboard/ratings] GET error:', error)
    return NextResponse.json(
      { error: message },
      { status: 500, headers: { 'Cache-Control': 'private, no-store' } },
    )
  }
}
