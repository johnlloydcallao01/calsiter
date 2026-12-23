import { NextRequest } from 'next/server'
import { proxyAdminCmsRequest } from '@/lib/adminCmsProxy'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  if (!/^\d+$/.test(id)) return Response.json({ error: 'Invalid refund ID.' }, { status: 400 })
  return proxyAdminCmsRequest(request, `/admin/refunds/${encodeURIComponent(id)}/complete-manual`, 'POST')
}
