'use client'

import React, { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { ClientOnly } from '@/components/ClientOnly'
import { MerchantsPageContent, MerchantsSkeleton } from '@/components/merchants/MerchantsPageContent'

function VendorMerchantsPageContent() {
  const params = useParams()
  const vendorId = Number(params.id)
  const [vendorName, setVendorName] = useState<string>()

  useEffect(() => {
    if (!Number.isFinite(vendorId)) return
    void fetch(`/api/vendors/${vendorId}`, { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return
        const data = await res.json()
        setVendorName(data.doc?.businessName || data.businessName)
      })
      .catch(() => {})
  }, [vendorId])

  if (!Number.isFinite(vendorId)) {
    return <MerchantsSkeleton />
  }

  return <MerchantsPageContent vendorId={vendorId} vendorName={vendorName} basePath={`/vendors/${vendorId}/merchants`} />
}

export default function VendorMerchantsPage() {
  return (
    <ClientOnly fallback={<MerchantsSkeleton />}>
      <VendorMerchantsPageContent />
    </ClientOnly>
  )
}
