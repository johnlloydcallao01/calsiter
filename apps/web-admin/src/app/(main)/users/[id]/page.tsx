'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { ClientOnly } from '@/components/ClientOnly'
import { ArrowLeft, RefreshCw, AlertCircle, Users, Mail, Phone, CalendarDays, ShieldCheck, Coins } from '@/components/ui/IconWrapper'
import { CustomerAddresses } from './_components/CustomerAddresses'

type WalletLedgerEntry = {
  id: number
  entryType: string
  amountMinor: number
  currency: string
  sourceType: string
  sourceId: string
  description: string | null
  createdAt: string
}

type CustomerWallet = {
  id: number
  balanceMinor: number
  currency: string
  updatedAt: string
  entryCount: number
  entries: WalletLedgerEntry[]
}

type UserDoc = {
  id: number
  email: string
  firstName: string
  lastName: string
  phone: string | null
  username: string | null
  role: string
  isActive: boolean
  gender: string | null
  civilStatus: string | null
  createdAt: string
  updatedAt: string
  lastLogin: string | null
  profilePicture: { id: number; url: string | null; filename: string | null } | null
  completeAddress: string | null
  customerProfile?: {
    id: number
    srn: string | null
    couponCode: string | null
    enrollmentDate: string | null
    currentLevel: string
    activeAddress: {
      id: number
      formatted_address: string
      locality: string | null
      administrative_area_level_1: string | null
      postal_code: string | null
      barangay: string | null
      latitude: number | null
      longitude: number | null
      address_type: string | null
      is_default: boolean
      is_verified: boolean
    } | null
    orderCount: number
    addressCount: number
    createdAt: string
    updatedAt: string
    wallet?: CustomerWallet | null
    recentOrders: { id: number; status: string; fulfillmentType: string; total: number; placedAt: string }[]
  } | null
}

function fmtDate(iso: string | null) { if (!iso) return '—'; try { return new Date(iso).toLocaleDateString('en-PH', { timeZone: 'Asia/Manila', year:'numeric', month:'short', day:'numeric'}) } catch { return String(iso).slice(0,10)} }
function fmtDateTime(iso: string | null) { if (!iso) return '—'; try { return new Date(iso).toLocaleString('en-PH', { timeZone: 'Asia/Manila', year:'numeric', month:'short', day:'numeric', hour:'numeric', minute:'2-digit'}) } catch { return String(iso)} }
function fmtWalletAmount(amountMinor: number, currency: string) {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency }).format(amountMinor / 100)
}
function walletEntryLabel(entryType: string) {
  switch (entryType) {
    case 'topup': return 'Wallet top-up'
    case 'order_payment': return 'Order payment'
    case 'refund': return 'Refund'
    case 'adjustment': return 'Adjustment'
    default: return entryType.replace(/_/g, ' ')
  }
}
function walletSourceLabel(sourceType: string) {
  switch (sourceType) {
    case 'wallet_topup': return 'Top-up'
    case 'order': return 'Order'
    case 'refund': return 'Refund'
    case 'admin_adjustment': return 'Admin adjustment'
    default: return sourceType.replace(/_/g, ' ')
  }
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="bg-white dark:bg-[#171717] rounded-xl border border-gray-200 dark:border-[#262626] overflow-hidden"><div className="px-4 py-3 border-b border-gray-200 dark:border-[#262626] bg-gray-50 dark:bg-[#0a0a0a]"><h3 className="text-sm font-semibold text-gray-900 dark:text-white">{title}</h3></div><div className="divide-y divide-gray-100 dark:divide-[#262626]">{children}</div></div>
}
function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return <div className="flex justify-between gap-4 px-4 py-2.5 text-sm"><span className="text-xs text-gray-500 dark:text-[#a1a1aa]">{label}</span><span className={`text-gray-900 dark:text-white text-right max-w-[60%] break-words ${mono?'font-mono text-xs':''}`}>{value}</span></div>
}

function UserDetailSkeleton(){
  return <div className="space-y-6 py-5 px-2.5"><div className="h-32 bg-gray-100 dark:bg-[#171717] rounded-xl animate-pulse" /></div>
}

function UserDetailContent() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const id = params.id
  const [doc, setDoc] = useState<UserDoc | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string|null>(null)

  const load = async () => {
    setLoading(true); setError(null)
    try {
      const res = await fetch(`/api/users/${id}`, { cache: 'no-store' })
      if (!res.ok) { const t = await res.text(); try { const j=JSON.parse(t); throw new Error(j.error||'Failed to load user')} catch { throw new Error(t||'Failed')} }
      const json = await res.json()
      setDoc(json.doc || json)
    } catch (e:any) { setError(e?.message||'Failed') } finally { setLoading(false) }
  }
  useEffect(()=>{ void load() },[id])

  if (loading) return <div className="space-y-6 py-5 px-2.5"><div className="h-32 bg-gray-100 dark:bg-[#171717] rounded-xl animate-pulse" /></div>
  if (error) return (
    <div className="space-y-6 py-5 px-2.5">
      <div className="flex flex-col items-center justify-center py-16 px-6 bg-white dark:bg-[#171717] rounded-xl border border-gray-200 dark:border-[#262626]">
        <div className="h-14 w-14 bg-red-50 dark:bg-red-900/20 rounded-full flex items-center justify-center mb-4"><AlertCircle className="h-7 w-7 text-red-500" /></div>
        <h3 className="font-semibold">Failed to load user</h3><p className="text-sm text-gray-500 mt-1 mb-4">{error}</p>
        <button onClick={()=>void load()} className="inline-flex items-center px-4 py-2 bg-[#eba236] text-white rounded-lg text-sm font-medium"><RefreshCw className="h-4 w-4 mr-2" />Retry</button>
      </div>
    </div>
  )
  if (!doc) return null

  return (
    <div className="space-y-6 py-5 px-2.5">
      <div className="flex items-center gap-3">
        <button onClick={()=> router.push(doc.role === 'customer' ? '/users?role=customer' : '/users')} className="h-9 w-9 inline-flex items-center justify-center bg-white dark:bg-[#171717] border border-gray-200 dark:border-[#262626] rounded-xl"><ArrowLeft className="w-4 h-4" /></button>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2 truncate"><span className="h-8 w-8 rounded-lg bg-[#eba236] text-white flex items-center justify-center shrink-0"><Users className="w-4 h-4" /></span>{doc.firstName} {doc.lastName}</h1>
          <p className="text-sm text-gray-500 dark:text-[#a1a1aa] truncate">{doc.email} • {doc.role}</p>
        </div>
        <Link href={`/users/${doc.id}/edit`} className="px-4 py-2.5 bg-[#eba236] hover:bg-[#c88a20] text-white rounded-xl text-sm font-semibold">Edit</Link>
        {doc.customerProfile && <Link href={`/customers/${doc.customerProfile.id}/edit`} className="px-4 py-2.5 bg-white dark:bg-[#171717] border border-gray-200 dark:border-[#262626] text-gray-700 dark:text-[#a1a1aa] rounded-xl text-sm font-semibold">Customer Profile</Link>}
      </div>

      {doc.customerProfile && (
        <Section title="Customer Profile">
          <Row label="Customer ID" value={`#${doc.customerProfile.id}`} mono />
          <Row label="SRN" value={doc.customerProfile.srn || '—'} mono />
          <Row label="Learning Level" value={doc.customerProfile.currentLevel} />
          <Row label="Coupon Code" value={doc.customerProfile.couponCode || '—'} />
          <Row label="Enrollment Date" value={fmtDate(doc.customerProfile.enrollmentDate)} />
          <Row label="Orders" value={String(doc.customerProfile.orderCount)} />
          <Row label="Addresses" value={String(doc.customerProfile.addressCount)} />
          <Row label="Active Address" value={doc.customerProfile.activeAddress?.formatted_address || '—'} />
        </Section>
      )}

      {doc.role === 'customer' && doc.customerProfile && (
        <Section title="Customer Wallet">
          {doc.customerProfile.wallet ? (
            <>
              <div className="flex items-center justify-between gap-4 px-4 py-4">
                <div>
                  <p className="text-xs text-gray-500 dark:text-[#a1a1aa]">Available balance</p>
                  <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
                    {fmtWalletAmount(doc.customerProfile.wallet.balanceMinor, doc.customerProfile.wallet.currency)}
                  </p>
                  <p className="mt-1 text-xs text-gray-500 dark:text-[#a1a1aa]">
                    Updated {fmtDateTime(doc.customerProfile.wallet.updatedAt)}
                  </p>
                </div>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                  <Coins className="h-5 w-5" />
                </span>
              </div>
              <div className="px-4 py-3">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">Recent wallet activity</p>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-[#a1a1aa]">
                  {doc.customerProfile.wallet.entryCount > doc.customerProfile.wallet.entries.length
                    ? `Showing the latest ${doc.customerProfile.wallet.entries.length} of ${doc.customerProfile.wallet.entryCount} ledger entries`
                    : `${doc.customerProfile.wallet.entryCount} ledger entries`}
                </p>
              </div>
              {doc.customerProfile.wallet.entries.length ? doc.customerProfile.wallet.entries.map((entry) => (
                <div key={entry.id} className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 dark:text-white">{walletEntryLabel(entry.entryType)}</p>
                    <p className="mt-0.5 text-xs text-gray-500 dark:text-[#a1a1aa]">
                      {walletSourceLabel(entry.sourceType)} #{entry.sourceId} · {fmtDateTime(entry.createdAt)}
                    </p>
                    {entry.description && (
                      <p className="mt-1 break-words text-xs text-gray-500 dark:text-[#a1a1aa]">{entry.description}</p>
                    )}
                  </div>
                  <p className={`shrink-0 text-right font-semibold ${entry.amountMinor > 0 ? 'text-emerald-600 dark:text-emerald-400' : entry.amountMinor < 0 ? 'text-red-600 dark:text-red-400' : 'text-gray-700 dark:text-gray-300'}`}>
                    {entry.amountMinor > 0 ? '+' : entry.amountMinor < 0 ? '−' : ''}
                    {fmtWalletAmount(Math.abs(entry.amountMinor), entry.currency)}
                  </p>
                </div>
              )) : (
                <p className="px-4 py-4 text-sm text-gray-500 dark:text-[#a1a1aa]">No wallet ledger activity yet.</p>
              )}
              <Row label="Wallet ID" value={`#${doc.customerProfile.wallet.id}`} mono />
            </>
          ) : (
            <p className="px-4 py-4 text-sm text-gray-500 dark:text-[#a1a1aa]">
              This customer has not used wallet features, so no wallet has been created yet.
            </p>
          )}
        </Section>
      )}

      {doc.customerProfile?.recentOrders.length ? (
        <Section title={`Recent Orders (${doc.customerProfile.orderCount})`}>
          {doc.customerProfile.recentOrders.map((order) => (
            <div key={order.id} className="flex items-start justify-between gap-4 px-4 py-2.5 text-sm">
              <span className="text-xs text-gray-500 dark:text-[#a1a1aa]">Order #{order.id} · {order.status}</span>
              <span className="text-gray-900 dark:text-white text-right max-w-[60%] break-words">{order.fulfillmentType} · ₱{order.total.toFixed(2)} · {fmtDate(order.placedAt)}</span>
            </div>
          ))}
        </Section>
      ) : null}

      {doc.role === 'customer' && doc.customerProfile && (
        <CustomerAddresses profile={doc.customerProfile} userId={doc.id} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Section title="Account">
          <Row label="Email" value={doc.email} />
          <Row label="Username" value={doc.username || '—'} mono />
          <Row label="Role" value={doc.role} />
          <Row label="Status" value={doc.isActive ? 'Active' : 'Inactive'} />
          <Row label="Gender" value={doc.gender || '—'} />
          <Row label="Civil Status" value={doc.civilStatus || '—'} />
        </Section>
        <Section title="Contact & Timeline">
          <Row label="Phone" value={doc.phone || '—'} />
          <Row label="Address" value={doc.completeAddress || '—'} />
          <Row label="Created" value={fmtDate(doc.createdAt)} />
          <Row label="Updated" value={fmtDate(doc.updatedAt)} />
          <Row label="Last Login" value={fmtDate(doc.lastLogin)} />
        </Section>
      </div>

      {doc.profilePicture?.url && (
        <div className="bg-white dark:bg-[#171717] rounded-xl border border-gray-200 dark:border-[#262626] p-4">
          <p className="text-sm font-semibold mb-2">Profile Picture</p>
          <img src={doc.profilePicture.url} alt={`${doc.firstName} ${doc.lastName}`} className="h-32 w-32 rounded-xl object-cover border border-gray-200 dark:border-[#262626]" />
        </div>
      )}
    </div>
  )
}

export default function UserDetailPage(){
  return (
    <ClientOnly fallback={<UserDetailSkeleton />}>
      <UserDetailContent />
    </ClientOnly>
  )
}
