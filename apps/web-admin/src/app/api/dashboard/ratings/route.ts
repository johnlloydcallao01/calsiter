import { NextRequest, NextResponse } from 'next/server'

const CMS_BASE = (process.env.NEXT_PUBLIC_CALSITER_API_URL || 'https://cms.Calsiterph.com/api').replace(/\/+$/, '')
const AUTH_COOKIE = 'Calsiter-admin-token'

export async function GET(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE)?.value
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  try {
    const res = await fetch(`${CMS_BASE}/admin/dashboard/ratings?${searchParams.toString()}`, {
      headers: { Authorization: `JWT ${token}` },
      cache: 'no-store',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(15000)]),
    })
    const data = await res.text()
    const headers = new Headers({ 'Content-Type': res.headers.get('content-type') || 'application/json' })
    const cacheStatus = res.headers.get('X-Ratings-Cache')
    if (cacheStatus) headers.set('X-Ratings-Cache', cacheStatus)
    headers.set('Cache-Control', 'private, no-store')
    return new NextResponse(data, { status: res.status, headers })
  } catch {
    return NextResponse.json({ error: 'Failed to reach CMS' }, { status: 502 })
  }
}
