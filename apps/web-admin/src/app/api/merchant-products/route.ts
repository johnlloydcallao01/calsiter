import { NextRequest, NextResponse } from 'next/server'

const CMS_BASE = (process.env.NEXT_PUBLIC_CALSITER_API_URL || 'https://cms.Calsiterph.com/api').replace(/\/+$/, '')
const AUTH_COOKIE = 'Calsiter-admin-token'

export async function GET(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE)?.value
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { searchParams } = new URL(request.url)
  try {
    const res = await fetch(`${CMS_BASE}/admin/merchant-products?${searchParams.toString()}`, { headers: { Authorization: `JWT ${token}` }, cache: 'no-store' })
    const data = await res.text()
    if (!res.ok && !res.headers.get('content-type')?.includes('application/json')) {
      return NextResponse.json({ error: `CMS request failed (${res.status})` }, { status: res.status >= 500 ? 502 : res.status })
    }
    const headers = new Headers({ 'Content-Type': res.headers.get('content-type') || 'application/json' })
    const cacheStatus = res.headers.get('X-MerchantProducts-Cache')
    if (cacheStatus) headers.set('X-MerchantProducts-Cache', cacheStatus)
    headers.set('Cache-Control', 'private, max-age=30, stale-while-revalidate=60')
    return new NextResponse(data, { status: res.status, headers })
  } catch { return NextResponse.json({ error: 'Failed to reach CMS' }, { status: 502 }) }
}
export async function POST(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE)?.value
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  let body: unknown
  try { body = await request.json() } catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }) }
  try {
    const res = await fetch(`${CMS_BASE}/admin/merchant-products`, { method: 'POST', headers: { Authorization: `JWT ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' })
    const data = await res.text()
    return new NextResponse(data, { status: res.status, headers: { 'Content-Type': res.headers.get('content-type') || 'application/json' } })
  } catch { return NextResponse.json({ error: 'Failed to reach CMS' }, { status: 502 }) }
}
