import { NextRequest, NextResponse } from 'next/server'

const CMS_BASE = (process.env.NEXT_PUBLIC_CALSITER_API_URL || 'https://cms.Calsiterph.com/api').replace(/\/+$/, '')
const AUTH_COOKIE = 'Calsiter-admin-token'

export async function GET(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE)?.value
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const { searchParams } = new URL(request.url)
  // Forward all query params (range, q, status, fulfillment, businessType, paymentMethod, vendorStatus, deliveryStatus) per BFF pattern
  const forward = new URLSearchParams(searchParams.toString())
  if (!forward.get('range')) forward.set('range', '30d')

  try {
    const res = await fetch(`${CMS_BASE}/admin/analytics/overview?${forward.toString()}`, {
      headers: { Authorization: `JWT ${token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(25000),
    })
    if (!res.ok) {
      await res.text()
      return NextResponse.json({ error: 'Failed to load analytics overview' }, { status: res.status })
    }
    const data = await res.json()
    const response = NextResponse.json(data)
    const cacheStatus = res.headers.get('X-Analytics-Cache')
    if (cacheStatus) response.headers.set('X-Analytics-Cache', cacheStatus)
    response.headers.set('Cache-Control', 'private, max-age=30, stale-while-revalidate=60')
    return response
  } catch {
    return NextResponse.json({ error: 'Failed to reach CMS' }, { status: 502 })
  }
}
