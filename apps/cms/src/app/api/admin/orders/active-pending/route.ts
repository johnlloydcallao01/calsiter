import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import { sql } from 'drizzle-orm'
import configPromise from '@payload-config'
import { authenticateAdmin } from '@/utils/mediaLibrary'

type Rows = { rows: Array<Record<string, unknown>> }

export async function GET(request: NextRequest) {
  try {
    const payload = await getPayload({ config: configPromise })
    const admin = await authenticateAdmin(payload, request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const result = (await payload.db.drizzle.execute(sql`
      SELECT o.id
      FROM orders o
      WHERE LOWER(COALESCE(o.status::text, 'pending')) = 'pending'
        AND EXISTS (
          SELECT 1
          FROM transactions t
          WHERE t.order_id = o.id
            AND LOWER(t.status::text) = 'paid'
            AND COALESCE(t.transaction_type::text, 'order') <> 'priority_fee'
        )
      ORDER BY o.id
    ` as never)) as unknown as Rows

    return NextResponse.json({
      orderIds: result.rows.map((row) => String(row.id)),
    }, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (error) {
    console.error('[admin/orders/active-pending] GET error:', error)
    return NextResponse.json({ error: 'Failed to load paid pending orders' }, { status: 500 })
  }
}
