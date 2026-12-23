import { NextRequest, NextResponse } from 'next/server'

const CMS_BASE = (process.env.NEXT_PUBLIC_CALSITER_API_URL || 'https://cms.Calsiterph.com/api').replace(/\/+$/, '')
const AUTH_COOKIE = 'Calsiter-admin-token'

export async function proxyAdminCmsRequest(
  request: NextRequest,
  endpoint: string,
  method: 'GET' | 'POST' | 'DELETE',
) {
  const token = request.cookies.get(AUTH_COOKIE)?.value
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = method === 'GET' ? undefined : await request.text()
    const response = await fetch(`${CMS_BASE}${endpoint}`, {
      method,
      headers: {
        Authorization: `JWT ${token}`,
        ...(body ? { 'Content-Type': request.headers.get('content-type') || 'application/json' } : {}),
      },
      ...(body ? { body } : {}),
      cache: 'no-store',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(30_000)]),
    })
    const data = await response.text()
    const responseHeaders = new Headers({
      'Content-Type': response.headers.get('content-type') || 'application/json',
      'Cache-Control': 'private, no-store',
    })
    for (const headerName of ['x-refunds-cache', 'server-timing']) {
      const value = response.headers.get(headerName)
      if (value) responseHeaders.set(headerName, value)
    }
    return new NextResponse(data, {
      status: response.status,
      headers: responseHeaders,
    })
  } catch (error) {
    console.error(`[admin-cms-proxy] ${method} ${endpoint} failed:`, error)
    return NextResponse.json({ error: 'Failed to reach CMS' }, { status: 502 })
  }
}
