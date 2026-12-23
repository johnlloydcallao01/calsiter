import { NextRequest, NextResponse } from 'next/server'

const CMS_BASE = (process.env.NEXT_PUBLIC_CALSITER_API_URL || 'https://cms.Calsiterph.com/api').replace(/\/+$/, '')
const AUTH_COOKIE = 'Calsiter-admin-token'

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const token = _request.cookies.get(AUTH_COOKIE)?.value
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const response = await fetch(`${CMS_BASE}/delivery/track?orderId=${encodeURIComponent(id)}`, {
      headers: { Authorization: `JWT ${token}` },
      cache: 'no-store',
    })
    const data = await response.text()
    return new NextResponse(data, {
      status: response.status,
      headers: { 'Content-Type': response.headers.get('content-type') || 'application/json' },
    })
  } catch {
    return NextResponse.json({ error: 'Failed to reach CMS tracking service' }, { status: 502 })
  }
}
