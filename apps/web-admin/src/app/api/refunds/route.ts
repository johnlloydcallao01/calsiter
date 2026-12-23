import { NextRequest } from 'next/server'
import { proxyAdminCmsRequest } from '@/lib/adminCmsProxy'

export function GET(request: NextRequest) {
  const query = new URL(request.url).searchParams.toString()
  return proxyAdminCmsRequest(request, `/admin/refunds${query ? `?${query}` : ''}`, 'GET')
}

export function POST(request: NextRequest) {
  return proxyAdminCmsRequest(request, '/admin/refunds', 'POST')
}
