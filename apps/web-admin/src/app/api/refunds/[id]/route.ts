import { NextRequest } from 'next/server'
import { proxyAdminCmsRequest } from '@/lib/adminCmsProxy'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  if (!/^\d+$/.test(id)) return Response.json({ error: 'Invalid refund ID.' }, { status: 400 })
  return proxyAdminCmsRequest(request, `/admin/refunds/${encodeURIComponent(id)}`, 'GET')
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  if (!/^\d+$/.test(id)) return Response.json({ error: 'Invalid refund ID.' }, { status: 400 })
  return proxyAdminCmsRequest(request, `/admin/refunds/${encodeURIComponent(id)}`, 'DELETE')
}
