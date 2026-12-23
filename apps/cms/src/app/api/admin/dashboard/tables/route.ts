import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { authenticateAdmin } from '@/utils/mediaLibrary'
import { withAdminRequestSlot } from '@/utils/adminRequestGate'
import { getOrBuildDashboard } from '@/utils/dashboardCache'
import { buildTablesGroup } from '@/utils/dashboardOverview'

type TablesResponse = {
  topVendors: Array<Record<string, string | number>>
  recentOrders: Array<Record<string, string | number>>
}

export async function GET(request: NextRequest) {
  try {
    const payload = await getPayload({ config: configPromise })
    const admin = await authenticateAdmin(payload, request)
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const cacheKey = `admin:dashboard:tables:v1`
    const { data, status } = await getOrBuildDashboard<TablesResponse>(cacheKey, 300, () =>
      withAdminRequestSlot(async () => {
        const built = await buildTablesGroup(payload)
        return built as unknown as TablesResponse
      }),
    )
    return NextResponse.json(data, { headers: { 'X-Dashboard-Cache': status } })
  } catch (error) {
    console.error('Dashboard tables aggregation error:', error)
    return NextResponse.json({ error: 'Failed to load dashboard tables' }, { status: 500 })
  }
}
