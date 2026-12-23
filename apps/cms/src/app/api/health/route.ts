import { getPayload } from 'payload'
import configPromise from '@payload-config'

export const dynamic = 'force-dynamic'

export const GET = async () => {
  try {
    const payload = await getPayload({ config: configPromise })
    await payload.find({
      collection: 'users',
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })

    return Response.json(
      {
        status: 'ok',
        service: '@calsiter/cms',
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store' },
      },
    )
  } catch (error) {
    console.error('[health] failed to verify CMS database status:', error)
    return Response.json(
      { status: 'unhealthy', service: '@calsiter/cms' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}
