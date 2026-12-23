import { dehydrate, HydrationBoundary, QueryClient } from '@tanstack/react-query'
import { QUERY_KEYS } from '@calsiter/client-services'
import { getServerToken } from '@/app/actions/auth'
import { ClientOnly } from '@/components/ClientOnly'
import { DEFAULT_REFUND_QUERY, RefundsContent, RefundsSkeleton } from './content'

export const dynamic = 'force-dynamic'

export default async function RefundsPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 10_000 } },
  })

  try {
    const token = await getServerToken()
    if (token) {
      const base = (process.env.NEXT_PUBLIC_CALSITER_API_URL || 'https://cms.Calsiterph.com/api').replace(/\/+$/, '')
      const response = await fetch(`${base}/admin/refunds?${DEFAULT_REFUND_QUERY}`, {
        headers: { Authorization: `JWT ${token}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(20_000),
      })
      if (response.ok) {
        queryClient.setQueryData(
          QUERY_KEYS.adminRefunds(DEFAULT_REFUND_QUERY),
          await response.json(),
        )
      } else {
        console.warn(`[admin/refunds] initial prefetch returned ${response.status}`)
      }
    }
  } catch (error) {
    console.warn('[admin/refunds] initial prefetch failed:', error)
  }

  return (
    <ClientOnly fallback={<RefundsSkeleton />}>
      <HydrationBoundary state={dehydrate(queryClient)}>
        <RefundsContent />
      </HydrationBoundary>
    </ClientOnly>
  )
}
