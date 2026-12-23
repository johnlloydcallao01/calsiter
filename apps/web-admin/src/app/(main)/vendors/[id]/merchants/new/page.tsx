'use client'

import { useParams, useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { QUERY_KEYS } from '@calsiter/client-services'
import { ArrowLeft, Store } from '@/components/ui/IconWrapper'
import { MerchantForm } from '@/components/merchants/MerchantForm'
import { ClientOnly } from '@/components/ClientOnly'

function NewVendorMerchantPageContent() {
  const params = useParams()
  const router = useRouter()
  const queryClient = useQueryClient()
  const vendorId = Number(params.id)
  const basePath = `/vendors/${vendorId}/merchants`
  const handleBack = () => router.push(basePath)
  const handleSuccess = async () => {
    await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminMerchants().slice(0, 2) })
    router.push(basePath)
  }

  return (
    <div className="space-y-6 py-5 px-2.5">
      <button onClick={handleBack} className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 dark:text-[#a1a1aa] hover:text-gray-900 dark:hover:text-white">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-[#eba236] text-white flex items-center justify-center"><Store className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">New outlet</h1>
          <p className="text-sm text-gray-500 dark:text-[#a1a1aa]">Create an outlet under vendor #{vendorId}</p>
        </div>
      </div>
      <MerchantForm fixedVendorId={vendorId} onSuccess={handleSuccess} onCancel={handleBack} />
    </div>
  )
}

export default function NewVendorMerchantPage() {
  return (
    <ClientOnly fallback={<div className="h-96 animate-pulse rounded-xl bg-gray-100 dark:bg-[#171717] m-2.5" />}>
      <NewVendorMerchantPageContent />
    </ClientOnly>
  )
}
