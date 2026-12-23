'use client'

import { useParams } from 'next/navigation'
import { ClientOnly } from '@/components/ClientOnly'
import { MerchantViewContent } from '@/components/merchants/MerchantView'

export default function VendorMerchantViewPage() {
  const params = useParams()
  const vendorId = Number(params.id)
  const merchantId = String(params.merchantId)
  const basePath = `/vendors/${vendorId}/merchants`

  return (
    <ClientOnly fallback={<div className="h-64 animate-pulse rounded-xl bg-gray-100 dark:bg-[#171717] m-2.5" />}>
      <MerchantViewContent merchantId={merchantId} basePath={basePath} vendorId={vendorId} />
    </ClientOnly>
  )
}
