'use client'

import { useParams } from 'next/navigation'
import { ClientOnly } from '@/components/ClientOnly'
import { EditMerchantContent } from '@/components/merchants/EditMerchant'

export default function EditVendorMerchantPage() {
  const params = useParams()
  const vendorId = Number(params.id)
  const merchantId = String(params.merchantId)
  const basePath = `/vendors/${vendorId}/merchants`

  return (
    <ClientOnly fallback={<div className="h-96 animate-pulse rounded-xl bg-gray-100 dark:bg-[#171717] m-2.5" />}>
      <EditMerchantContent merchantId={merchantId} basePath={basePath} vendorId={vendorId} />
    </ClientOnly>
  )
}
