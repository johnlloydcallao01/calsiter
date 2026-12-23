import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { authenticateAdmin } from '@/utils/mediaLibrary'
import { deleteCached, getCached, setCached } from '@calsiter/cache'

function maskKey(key: string | null | undefined): string | null {
  if (!key || typeof key !== 'string') return null
  const s = key.trim()
  if (!s) return null
  if (s.length <= 8) return '****'
  return s.slice(0, 4) + '****' + s.slice(-4)
}

function boolFrom(v: unknown, fallback = false): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'string') {
    const t = v.trim().toLowerCase()
    if (t === 'true' || t === '1' || t === 'yes') return true
    if (t === 'false' || t === '0' || t === 'no') return false
  }
  return fallback
}

export async function GET(request: NextRequest) {
  try {
    const payload = await getPayload({ config: configPromise })
    const admin = await authenticateAdmin(payload, request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized: admin authentication required' }, { status: 401 })

    const cacheKey = `admin:configuration:${admin.id}`
    const cached = await getCached<Record<string, unknown>>(cacheKey)
    if (cached) return NextResponse.json(cached, { headers: { 'X-Configuration-Cache': 'HIT' } })

    const sys: any = await payload.findGlobal({ slug: 'system-settings', depth: 0, overrideAccess: true } as any).catch(() => null)

    // DB-backed global values (sanitized: mask secrets)
    const systemSettings = {
      maintenanceMode: !!sys?.maintenanceMode,
      hasSystemSettings: !!sys,
      updatedAt: sys?.updatedAt ? String(sys.updatedAt) : null,
      createdAt: sys?.createdAt ? String(sys.createdAt) : null,
    }

    // ENV-backed runtime status (never expose raw secrets)
    const runtimeEnv = {
      paymongo: {
        sandbox: process.env.CALSITER_PAYMONGO_SANDBOX === 'true',
        hasPublicKey: !!(process.env.CALSITER_PAYMONGO_PUBLIC_KEY_LIVE || process.env.CALSITER_PAYMONGO_SANDBOX_API_KEY),
        hasSecretKey: !!(process.env.CALSITER_PAYMONGO_SECRET_KEY_LIVE || process.env.CALSITER_PAYMONGO_SANDBOX_API_KEY),
        hasWebhookSecret: !!(process.env.CALSITER_PAYMONGO_WEBHOOK_SECRET || process.env.CALSITER_PAYMONGO_SANDBOX_WEBHOOK_SECRET),
        publicKeyMasked: maskKey(process.env.CALSITER_PAYMONGO_PUBLIC_KEY_LIVE || process.env.CALSITER_PAYMONGO_SANDBOX_API_KEY),
        secretKeyMasked: maskKey(process.env.CALSITER_PAYMONGO_SECRET_KEY_LIVE || process.env.CALSITER_PAYMONGO_SANDBOX_API_KEY),
        webhookSecretMasked: maskKey(process.env.CALSITER_PAYMONGO_WEBHOOK_SECRET || process.env.CALSITER_PAYMONGO_SANDBOX_WEBHOOK_SECRET),
        webhookUrl: process.env.CALSITER_CMS_PROD_URL
          ? new URL('/api/paymongo/webhook', process.env.CALSITER_CMS_PROD_URL).toString()
          : null,
      },
      cors: {
        hasSecret: !!process.env.CALSITER_PAYLOAD_SECRET,
        secretLength: process.env.CALSITER_PAYLOAD_SECRET ? String(process.env.CALSITER_PAYLOAD_SECRET).length : 0,
      },
    }

    const responseBody = {
      systemSettings,
      runtimeEnv,
      authPolicy: {
        tokenExpirationDays: 30,
        tokenExpirationSeconds: 30 * 24 * 60 * 60,
        maxLoginAttempts: 5,
        lockTimeMinutes: 10,
      },
      meta: { generatedAt: new Date().toISOString() },
    }
    await setCached(cacheKey, responseBody, 20)
    return NextResponse.json(responseBody, { headers: { 'X-Configuration-Cache': 'MISS' } })
  } catch (err: any) {
    console.error('[admin/configuration] GET error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load configuration' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const payload = await getPayload({ config: configPromise })
    const admin = await authenticateAdmin(payload, request)
    if (!admin) return NextResponse.json({ error: 'Unauthorized: admin authentication required' }, { status: 401 })

    let body: Record<string, any>
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
    }

    const patch: Record<string, any> = {}

    // maintenanceMode
    if (body.maintenanceMode !== undefined) {
      patch.maintenanceMode = boolFrom(body.maintenanceMode, false)
    }

    // Block PayMongo writes (env-only)
    if (body.paymongo !== undefined || body.CALSITER_PAYMONGO_SECRET_KEY_LIVE !== undefined || body.paymongoPublicKey !== undefined) {
      return NextResponse.json({ error: 'PayMongo keys are env-only. Set CALSITER_PAYMONGO_SECRET_KEY_LIVE etc. in apps/cms/.env and redeploy.' }, { status: 400 })
    }

    if (Object.keys(patch).length === 0) return NextResponse.json({ error: 'Nothing to update. Allowed: maintenanceMode.' }, { status: 400 })

    // Merge groups: need to handle group partial updates via updateGlobal deep merge is not automatic - we need to fetch existing and merge
    const updated: any = await payload.updateGlobal({ slug: 'system-settings', data: patch as any, overrideAccess: true, depth: 0 } as any)

    await deleteCached(`admin:configuration:${admin.id}`)
    return NextResponse.json({ success: true, message: 'Configuration updated successfully', systemSettings: updated })
  } catch (err: any) {
    console.error('[admin/configuration] PATCH error:', err)
    return NextResponse.json({ error: err?.message || 'Update failed' }, { status: 500 })
  }
}
