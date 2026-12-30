// NOTE: No top-level import of '@calsiter/cache' here.
// Collections import this module during `payload migrate:*` (payload bin ESM),
// where the workspace package's named ESM exports fail to resolve.
// Dynamic imports below run only at Next.js runtime, where existing API routes
// already import '@calsiter/cache' successfully.

import type { Payload } from 'payload'

async function redisGet<T>(key: string): Promise<T | null> {
  try {
    const mod = await import('@calsiter/cache')
    return await (mod as unknown as { getCached: <X>(k: string) => Promise<X | null> }).getCached<T>(key)
  } catch {
    return null
  }
}

async function redisSet<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
  try {
    const mod = await import('@calsiter/cache')
    await (mod as unknown as { setCached: <X>(k: string, v: X, ttl: number) => Promise<void> }).setCached(key, value, ttlSeconds)
  } catch {
    // ignore - TTL convergence is fallback
  }
}

async function redisBustPrefix(prefix: string): Promise<void> {
  try {
    const mod = await import('@calsiter/cache')
    await (mod as unknown as { deleteCachedByPrefix: (p: string) => Promise<void> }).deleteCachedByPrefix(prefix)
  } catch {
    // ignore
  }
}

async function redisBustKey(key: string): Promise<void> {
  try {
    const mod = await import('@calsiter/cache')
    await (mod as unknown as { deleteCached: (k: string) => Promise<void> }).deleteCached(key)
  } catch {
    // TTL convergence is the fallback if Upstash is unavailable.
  }
}

// L1: process-local 5s fresh + 30s stale-while-revalidate.
// Survives Upstash 1.5s timeouts / misconfig (fail-open Redis -> L1 still serves).
const L1_FRESH_MS = 5000
const L1_STALE_MS = 30000
const L1_MAX_ENTRIES = 1000

type L1Entry = { value: unknown; freshUntil: number; staleUntil: number }
const l1 = new Map<string, L1Entry>()

// Singleflight: concurrent MISS for same key share one builder promise.
// Prevents thundering herd when global TTL expires across tabs/instances.
type InflightBuild = { promise: Promise<unknown>; generation: number }
const inflight = new Map<string, InflightBuild>()
const generations = new Map<string, number>()

function cacheGeneration(key: string): number {
  return generations.get(key) ?? 0
}

function invalidateL1Key(key: string): void {
  l1.delete(key)
  if (inflight.has(key)) {
    generations.set(key, cacheGeneration(key) + 1)
  } else {
    generations.delete(key)
  }
}

export function bustDashboardL1(prefix = 'admin:dashboard:'): void {
  const keys = new Set([...l1.keys(), ...inflight.keys()])
  for (const key of keys) {
    if (key.startsWith(prefix)) invalidateL1Key(key)
  }
}

export async function bustDashboardCache(prefix = 'admin:dashboard:'): Promise<void> {
  bustDashboardL1(prefix)
  await redisBustPrefix(prefix)
}

export async function bustCustomerHomeCache(): Promise<void> {
  const prefix = 'customer:home-overview:'
  bustDashboardL1(prefix)
  await redisBustPrefix(prefix)
}

export async function bustPublicHomeContentCache(): Promise<void> {
  const prefix = 'public:home-content:'
  try {
    bustDashboardL1(prefix)
    await redisBustPrefix(prefix)
  } catch (error) {
    console.error('[public-home-content-cache] Cache invalidation failed:', error)
  }
}

export async function bustCustomerMerchantMenuCache(): Promise<void> {
  const prefix = 'customer:merchant:menu:v1:'
  bustDashboardL1(prefix)
  await redisBustPrefix(prefix)
}

export async function bustCustomerWishlistCache(userId: string | number): Promise<void> {
  const key = `customer:wishlist-overview:v1:${userId}`
  bustDashboardL1(key)
  await redisBustKey(key)
}

export async function bustCustomerOrdersCache(userId: string | number): Promise<void> {
  const key = `customer:orders-overview:v1:${userId}`
  bustDashboardL1(key)
  await redisBustKey(key)
}

export async function bustCustomerOrderDetailCache(
  userId: string | number,
  orderId: string | number,
): Promise<void> {
  const key = `customer:order-detail:v1:${userId}:${orderId}`
  bustDashboardL1(key)
  await redisBustKey(key)
}

export async function bustCustomerOrdersForCustomer(
  payload: Payload,
  customerId: string | number,
  orderId?: string | number,
): Promise<void> {
  const customer = await payload.findByID({
    collection: 'customers',
    id: Number(customerId),
    depth: 0,
    overrideAccess: true,
    select: { user: true },
  })
  const user = customer.user
  const userId =
    typeof user === 'number' || typeof user === 'string'
      ? user
      : user && typeof user === 'object' && 'id' in user
        ? user.id
        : null
  if (typeof userId === 'number' || typeof userId === 'string') {
    await bustCustomerOrdersCache(userId)
    if (orderId !== undefined) await bustCustomerOrderDetailCache(userId, orderId)
  }
}

export async function bustCustomerOrdersForOrder(
  payload: Payload,
  orderId: string | number,
): Promise<void> {
  const order = await payload.findByID({
    collection: 'orders',
    id: Number(orderId),
    depth: 0,
    overrideAccess: true,
    select: { customer: true },
  })
  const customer = order.customer
  const customerId =
    typeof customer === 'number' || typeof customer === 'string'
      ? customer
      : customer && typeof customer === 'object' && 'id' in customer
        ? customer.id
        : null
  if (typeof customerId === 'number' || typeof customerId === 'string') {
    await bustCustomerOrdersForCustomer(payload, customerId, orderId)
  }
}

export async function bustAnalyticsCache(): Promise<void> {
  bustDashboardL1('admin:analytics:')
  await redisBustPrefix('admin:analytics:')
}

export async function bustReportsCache(): Promise<void> {
  bustDashboardL1('admin:reports:')
  await redisBustPrefix('admin:reports:')
}

export async function bustPayoutsCache(): Promise<void> {
  bustDashboardL1('admin:payouts:')
  await redisBustPrefix('admin:payouts:')
}

export async function bustVendorsCache(): Promise<void> {
  bustDashboardL1('admin:vendors:')
  await redisBustPrefix('admin:vendors:')
}

export async function bustMerchantsCache(): Promise<void> {
  bustDashboardL1('admin:merchants:')
  await redisBustPrefix('admin:merchants:')
}

export async function bustOrdersCache(): Promise<void> {
  bustDashboardL1('admin:orders:')
  await redisBustPrefix('admin:orders:')
}

export async function bustCustomersCache(): Promise<void> {
  bustDashboardL1('admin:customers:')
  await redisBustPrefix('admin:customers:')
  bustDashboardL1('admin:customer-addresses:')
  await redisBustPrefix('admin:customer-addresses:')
  bustDashboardL1('admin:emergency-contacts:')
  await redisBustPrefix('admin:emergency-contacts:')
  bustDashboardL1('admin:customer-activity:')
  await redisBustPrefix('admin:customer-activity:')
}

export async function bustOrderItemsCache(): Promise<void> {
  bustDashboardL1('admin:order-items:')
  await redisBustPrefix('admin:order-items:')
}

export async function bustTransactionsCache(): Promise<void> {
  bustDashboardL1('admin:transactions:')
  await redisBustPrefix('admin:transactions:')
}

export async function bustRefundsCache(): Promise<void> {
  bustDashboardL1('admin:refunds:')
  await redisBustPrefix('admin:refunds:')
}

export async function bustProductsCache(): Promise<void> {
  bustDashboardL1('admin:products:')
  await redisBustPrefix('admin:products:')
  bustDashboardL1('admin:merchant-products:')
  await redisBustPrefix('admin:merchant-products:')
}

export async function bustCatalogCache(): Promise<void> {
  bustDashboardL1('admin:catalog-')
  await redisBustPrefix('admin:catalog-')
  bustDashboardL1('admin:product-categories:')
  await redisBustPrefix('admin:product-categories:')
}

export async function bustBusinessZonesCache(): Promise<void> {
  bustDashboardL1('admin:business-zones:')
  await redisBustPrefix('admin:business-zones:')
  bustDashboardL1('admin:business-zones-overview:')
  await redisBustPrefix('admin:business-zones-overview:')
}

export async function bustProfileCache(userId?: number | string): Promise<void> {
  const selector = userId != null ? `admin:profile:v1:${userId}` : 'admin:profile:'
  bustDashboardL1(selector)
  await redisBustPrefix(selector)
}

export async function bustMediaLibraryCache(): Promise<void> {
  bustDashboardL1('admin:media-library:')
  await redisBustPrefix('admin:media-library:')
}

export async function bustSearchCache(): Promise<void> {
  bustDashboardL1('admin:search:')
  await redisBustPrefix('admin:search:')
}

function readL1<T>(key: string): { hit: boolean; stale: boolean; value: T | null } {
  const entry = l1.get(key)
  if (!entry) return { hit: false, stale: false, value: null }
  const now = Date.now()
  if (now <= entry.freshUntil) return { hit: true, stale: false, value: entry.value as T }
  if (now <= entry.staleUntil) return { hit: true, stale: true, value: entry.value as T }
  l1.delete(key)
  return { hit: false, stale: false, value: null }
}

function writeL1(key: string, value: unknown): void {
  const now = Date.now()
  l1.delete(key)
  if (l1.size >= L1_MAX_ENTRIES) {
    const oldestKey = l1.keys().next().value
    if (oldestKey !== undefined) {
      l1.delete(oldestKey)
      if (!inflight.has(oldestKey)) generations.delete(oldestKey)
    }
  }
  l1.set(key, { value, freshUntil: now + L1_FRESH_MS, staleUntil: now + L1_STALE_MS })
}

/**
 * L1 (5s fresh / 30s stale) -> Redis -> singleflight builder.
 * Returns status for X-Dashboard-Cache header.
 * Stale L1 is served immediately while background rebuild refreshes Redis.
 */
export async function getOrBuildDashboard<T>(
  key: string,
  ttlSeconds: number,
  builder: () => Promise<T>,
  options: { bypassCache?: boolean; awaitRedisWrite?: boolean } = {},
): Promise<{ data: T; status: 'HIT' | 'STALE' | 'MISS' }> {
  if (options.bypassCache && (l1.has(key) || inflight.has(key))) invalidateL1Key(key)
  const l1Res: { hit: boolean; stale: boolean; value: T | null } = options.bypassCache
    ? { hit: false, stale: false, value: null }
    : readL1<T>(key)
  if (l1Res.hit && !l1Res.stale && l1Res.value != null) {
    return { data: l1Res.value, status: 'HIT' }
  }
  let staleFallback: T | null = l1Res.hit && l1Res.stale ? l1Res.value : null
  let generation = cacheGeneration(key)

  const existing = inflight.get(key)
  if (existing?.generation === generation) {
    const data = (await existing.promise) as T
    return { data, status: 'HIT' }
  }

  // Fast path: Redis HIT (no builder, no gate queue upstream).
  if (!options.bypassCache) {
    try {
      const redisHit = await redisGet<T>(key)
      if (redisHit != null && cacheGeneration(key) === generation) {
        writeL1(key, redisHit)
        return { data: redisHit, status: 'HIT' }
      }
    } catch {
      // fall through to stale / rebuild
    }
  }

  if (cacheGeneration(key) !== generation) {
    staleFallback = null
    generation = cacheGeneration(key)
  }
  const pendingBuild = inflight.get(key)
  if (pendingBuild?.generation === generation) {
    const data = (await pendingBuild.promise) as T
    return { data, status: 'HIT' }
  }

  const cacheFresh = async (fresh: T, buildGeneration: number) => {
    if (cacheGeneration(key) !== buildGeneration) return
    writeL1(key, fresh)
    const write = redisSet(key, fresh, ttlSeconds)
    if (options.awaitRedisWrite === false) {
      void write.then(async () => {
        if (cacheGeneration(key) !== buildGeneration) {
          l1.delete(key)
          await redisBustKey(key)
        }
      })
    } else {
      await write
      if (cacheGeneration(key) !== buildGeneration) {
        l1.delete(key)
        await redisBustKey(key)
      }
    }
  }

  if (staleFallback != null) {
    // SWR: serve stale now, refresh in background (singleflight).
    const buildGeneration = generation
    const entry: InflightBuild = { generation: buildGeneration, promise: Promise.resolve() }
    entry.promise = (async () => {
      const fresh = await builder()
      await cacheFresh(fresh, buildGeneration)
      return fresh
    })()
    inflight.set(key, entry)
    const clearRebuild = () => {
      if (inflight.get(key) === entry) inflight.delete(key)
      if (!inflight.has(key) && !l1.has(key)) generations.delete(key)
    }
    void entry.promise.then(clearRebuild, (error) => {
      console.error('[dashboard-cache] stale refresh failed', error)
      clearRebuild()
    })
    return { data: staleFallback as T, status: 'STALE' }
  }

  const buildGeneration = generation
  const entry: InflightBuild = { generation: buildGeneration, promise: Promise.resolve() }
  entry.promise = (async () => {
    const fresh = await builder()
    await cacheFresh(fresh, buildGeneration)
    return fresh
  })()
  inflight.set(key, entry)
  try {
    const data = (await entry.promise) as T
    return { data, status: 'MISS' }
  } finally {
    if (inflight.get(key) === entry) inflight.delete(key)
    if (!inflight.has(key) && !l1.has(key)) generations.delete(key)
  }
}
