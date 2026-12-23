'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRouter, notFound } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { QUERY_KEYS } from '@calsiter/client-services'
import Link from 'next/link'
import { ArrowLeft, Store, AlertCircle, CheckCircle } from '@/components/ui/IconWrapper'
import { MerchantForm } from '@/components/merchants/MerchantForm'

export function EditMerchantContent({ merchantId, basePath, vendorId }: { merchantId: string; basePath: string; vendorId: number }) {
  const id = merchantId
  const segmentBasePath = basePath
  const router = useRouter()
  const queryClient = useQueryClient()
  if (!/^\d+$/.test(id)) {
    notFound()
  }
  const [doc, setDoc] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState(false)

  useEffect(() => {
    if (!saveSuccess) return
    const timeout = window.setTimeout(() => setSaveSuccess(false), 1800)
    return () => window.clearTimeout(timeout)
  }, [saveSuccess])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true); setError(null)
      try {
        const res = await fetch(`/api/merchants/${id}`, { cache: 'no-store' })
        const j = await res.json()
        if (!res.ok) throw new Error(j.error || 'Failed to load merchant')
        if (vendorId && j.doc?.vendor?.id && Number(j.doc.vendor.id) !== vendorId) throw new Error('This outlet does not belong to the selected vendor')
        if (!cancelled) setDoc(j.doc)
      } catch (e:any) { if(!cancelled) setError(e.message||'Failed') } finally { if(!cancelled) setLoading(false) }
    }
    void load()
    return () => { cancelled = true }
  }, [id, vendorId])

  const handleBack = () => {
    router.push(segmentBasePath)
  }

  if (loading) {
    return <div className="space-y-6 py-5 px-2.5"><div className="h-8 w-32 bg-gray-200 dark:bg-[#262626] rounded animate-pulse" /><div className="h-96 bg-gray-100 dark:bg-[#171717] rounded-xl animate-pulse" /></div>
  }
  if (error || !doc) {
    return (
      <div className="space-y-6 py-5 px-2.5">
        <button onClick={handleBack} className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-[#a1a1aa] hover:text-gray-900"><ArrowLeft className="w-4 h-4" /> Back</button>
        <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-[#171717] rounded-xl border border-gray-200 dark:border-[#262626]">
          <div className="h-14 w-14 bg-red-50 dark:bg-red-900/20 rounded-full flex items-center justify-center mb-4"><AlertCircle className="h-7 w-7 text-red-500" /></div>
          <h3 className="font-semibold text-gray-900 dark:text-white">Failed to load outlet</h3><p className="text-sm text-gray-500 mt-1">{error}</p>
          <Link href={segmentBasePath} className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-[#eba236] text-white rounded-lg text-sm font-medium">Back</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 py-5 px-2.5">
      {saveSuccess && typeof document !== 'undefined' ? createPortal(
        <div className="fixed inset-0 z-[9999] grid place-items-center bg-black/20 px-4" role="presentation">
          <div role="dialog" aria-modal="true" aria-label="Saved successfully" className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-white px-6 py-4 shadow-xl dark:border-emerald-800 dark:bg-[#171717]">
            <CheckCircle className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            <span className="text-sm font-semibold text-gray-900 dark:text-white">Saved successfully</span>
          </div>
        </div>,
        document.body,
      ) : null}
      <button onClick={handleBack} className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 dark:text-[#a1a1aa] hover:text-gray-900 dark:hover:text-white">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-[#eba236] text-white flex items-center justify-center"><Store className="w-5 h-5" /></div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">Edit outlet</h1>
          <p className="text-sm text-gray-500 dark:text-[#a1a1aa]">ID #{doc.id} • {doc.outletName} • {doc.outletCode}</p>
        </div>
      </div>
      <MerchantForm initial={doc} fixedVendorId={vendorId} onSuccess={async () => {
        // Keep the vendor-scoped merchant list fresh after edits.
        await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.adminMerchants().slice(0, 2) })
        setSaveSuccess(true)
      }} onCancel={handleBack} />
    </div>
  )
}
