'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter, notFound } from 'next/navigation'
import { createClient } from '@supabase/supabase-js'
import { ClientOnly } from '@/components/ClientOnly'
import {
  ArrowLeft, Building, Store, MapPin, Phone, Mail, Clock, Tag, CalendarDays, FileText,
  AlertCircle, CheckCircle, Navigation, Package, CreditCard, History, Search, Ticket, Star, Pencil, Truck, UserCircle,
} from '@/components/ui/IconWrapper'

type RiderSnapshot = {
  name: string | null
  phone: string | null
  plateNumber: string | null
  photoUrl: string | null
  status: string
  shareLink: string | null
  distanceMeters: number | null
}

type PriorityFeeHistoryPayment = {
  id: number
  amount: number
  currency: string
  paymentMethod: string | null
  status: string
  fulfillmentStatus: string | null
  priorityFeeTotal: number | null
  paidAt: string | null
  createdAt: string
}

type DeliveryTrackingResponse = {
  data?: {
    deliveryStatus?: unknown
    lalamoveRawStatus?: unknown
    driver?: {
      name?: unknown
      phone?: unknown
      plateNumber?: unknown
      photoUrl?: unknown
    } | null
    shareLink?: unknown
    distanceMeters?: unknown
  }
}

type OrderDoc = {
  id: number
  orderNumber: string
  status: string
  fulfillment_type: string
  total: number
  subtotal: number
  delivery_fee: number
  platform_fee: number
  priority_fee: number
  priorityFeeHistory?: PriorityFeeHistoryPayment[]
  priorityFeeAddedTotal?: number
  discount_total: number
  coupon_code: string | null
  free_delivery_applied: boolean
  notes: string | null
  placed_at: string | null
  lalamove: { orderId: string | null; serviceType: string; status: string; trackingLink: string | null }
  merchant: {
    id: number; outletName: string; outletCode: string; isActive: boolean
    vendor: { id: number; businessName: string; logo: { id: number; url: string | null; filename: string | null } | null } | null
  } | null
  customer: {
    id: number; email: string
    user: { id: number; email: string; firstName: string; lastName: string; phone: string | null } | null
  } | null
  items: Array<{
    id: number; product_name_snapshot: string | null; price_at_purchase: number | null
    quantity: number; total_price: number | null; options_snapshot: unknown
    merchant_product: unknown; product: unknown; createdAt: string; updatedAt: string
  }>
  booking: {
    lalamove_order_id: string | null; share_link: string | null; service_type: string
    status: string; lalamove_raw_status?: string | null; delivery_fee: number | null; currency: string
    driver_name: string | null; driver_phone: string | null
    driver_plate_number: string | null; driver_photo_url: string | null
    pickup_address: string | null; dropoff_address: string | null; distance_meters: number | null
  } | null
  liveRider?: RiderSnapshot | null
  location: {
    formatted_address: string | null; street: string | null; floor_unit_room: string | null
    delivery_instructions: string | null; contact_name: string | null; contact_phone: string | null
    label: string | null
  } | null
  payment: {
    isPaid: boolean
    transactions: Array<{
      id: number; payment_intent_id: string | null; payment_method: string | null
      amount: number; currency: string; status: string; paid_at: string | null; createdAt: string
    }>
  }
  trackingHistory: Array<{ id: number; status: string; timestamp: string; actor: unknown; description: string | null; createdAt: string }>
  discounts: Array<{
    id: number; code: string | null; amount_off: number | null; type: string | null
    food_discount: number | null; delivery_discount: number | null; funded_by: string | null
  }>
  review: { id: number; merchant_rating: number | null; driver_rating: number | null; comment: string | null; is_public: boolean | null; createdAt: string } | null
  createdAt: string
  updatedAt: string
}

const DELIVERY_STATUS_STEPS = [
  { key: 'accepted', label: 'Order Confirmed', icon: CheckCircle },
  { key: 'assigning_driver', label: 'Assigning Driver', icon: Search },
  { key: 'driver_assigned', label: 'On Going', icon: Truck },
  { key: 'picked_up', label: 'Picked Up', icon: Navigation },
  { key: 'completed', label: 'Completed', icon: CheckCircle },
]

const DELIVERY_STATUS_ALIASES: Record<string, number> = {
  preparing: 1,
  ready_for_pickup: 2,
  on_delivery: 3,
  delivered: 4,
}

function deliveryStatusStep(status: string) {
  const index = DELIVERY_STATUS_STEPS.findIndex((step) => step.key === status)
  return index >= 0 ? index : DELIVERY_STATUS_ALIASES[status] ?? 0
}

function formatDeliveryStatus(status: string) {
  switch (status) {
    case 'assigning_driver': return 'Assigning Driver'
    case 'driver_assigned': return 'On Going'
    case 'picked_up': return 'Picked Up'
    case 'completed': return 'Completed'
    case 'canceled': return 'Cancelled'
    case 'rejected': return 'Rejected'
    case 'expired': return 'Expired'
    default:
      return status
        .split('_')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')
  }
}

function safeExternalUrl(value: string | null | undefined) {
  if (!value) return null
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

function nonEmptyString(value: unknown) {
  return typeof value === 'string' ? value.trim() || null : null
}

function orderStatusBadge(s: string){
  const v = (s || '').toLowerCase()
  if (v === 'delivered') return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300'
  if (v === 'cancelled') return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-300'
  if (v === 'pending') return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300'
  if (v === 'accepted' || v === 'preparing') return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300'
  if (v === 'ready_for_pickup' || v === 'on_delivery') return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-300'
  return 'bg-gray-100 text-gray-700 border-gray-200'
}
function fmtDate(iso: string | null){ if(!iso) return '—'; try{return new Date(iso).toLocaleDateString('en-PH',{timeZone:'Asia/Manila',year:'numeric',month:'short',day:'numeric'})}catch{return String(iso).slice(0,10)} }
function fmtDateTime(iso: string | null){ if(!iso) return '—'; try{return new Date(iso).toLocaleString('en-PH',{timeZone:'Asia/Manila',year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}catch{return String(iso).slice(0,16)} }
function fmtCurrency(n: number | null | undefined){ if(n==null) return '—'; try{return new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP',maximumFractionDigits:2}).format(n)}catch{return `₱${Number(n).toFixed(2)}`} }
const PRIORITY_FEE_PAYMENT_METHOD_LABELS: Record<string, string> = {
  gcash: 'GCash',
  grab_pay: 'GrabPay',
  paymaya: 'Maya',
  billease: 'BillEase (BNPL)',
  dob: 'Online Banking (BPI/UBP)',
  brankas: 'Online Banking (BDO/Metrobank/LandBank)',
  qrph: 'QR Ph',
  wallet: 'Calsiter Wallet',
}
function priorityFeePaymentMethodLabel(method: string | null) {
  return method
    ? PRIORITY_FEE_PAYMENT_METHOD_LABELS[method] || method.replace(/_/g, ' ')
    : 'Payment method'
}
function priorityFeePaymentStatus(payment: PriorityFeeHistoryPayment) {
  if (payment.status === 'paid' && payment.fulfillmentStatus === 'applied') return 'Applied to delivery'
  if (payment.status === 'refunded') return 'Refunded'
  if (payment.status === 'paid' && payment.fulfillmentStatus === 'failed') return 'Paid, not applied'
  if (payment.status === 'pending') return 'Payment pending'
  switch (payment.status) {
    case 'assigning_driver': return 'Assigning Driver'
    case 'driver_assigned': return 'On Going'
    case 'picked_up': return 'Picked Up'
    case 'completed': return 'Completed'
    case 'canceled': return 'Cancelled'
    case 'rejected': return 'Rejected'
    case 'expired': return 'Expired'
    default:
      return payment.status
        .split('_')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')
  }
}
function fmtPriorityFeeDate(iso: string | null) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}
function vendorInitials(name: string) {
  return name.split(' ').slice(0, 2).map((word) => word[0]?.toUpperCase() || '').join('') || 'M'
}

function Section({ title, children }: { title: string; children: React.ReactNode }){
  return <div><h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">{title}</h4><div className="rounded-xl border border-gray-200 dark:border-[#262626] divide-y divide-gray-100 dark:divide-[#262626] overflow-hidden bg-white dark:bg-[#171717]">{children}</div></div>
}
function Row({ label, value, mono, icon }: { label: string; value: React.ReactNode; mono?: boolean; icon?: React.ReactNode }){
  return <div className="flex items-start justify-between gap-4 px-4 py-2.5 text-sm"><span className="text-gray-500 dark:text-[#a1a1aa] text-xs font-medium shrink-0 flex items-center gap-1">{icon}{label}</span><span className={`text-gray-900 dark:text-white text-right max-w-[60%] break-words ${mono?'font-mono text-xs':'text-sm'}`}>{value as any}</span></div>
}

function OrderStatusTimeline({ order }: { order: OrderDoc }) {
  const deliveryStatus = (order.booking?.status || order.status || 'pending').toLowerCase()
  const orderStatus = order.status.toLowerCase()
  const isCancelled =
    ['canceled', 'cancelled', 'expired', 'rejected'].includes(deliveryStatus) ||
    ['cancelled', 'canceled'].includes(orderStatus)
  const isExpired = deliveryStatus === 'expired'
  const isRejected = deliveryStatus === 'rejected'
  const activeStep = deliveryStatusStep(deliveryStatus)
  const accepted = orderStatus === 'accepted'

  return (
    <Section title="Status timeline">
      {isCancelled ? (
        <div className="flex items-start gap-3 p-4">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-900/20">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div>
            <p className="font-semibold text-red-700 dark:text-red-300">
              {isExpired ? 'Delivery Expired — No Rider Found' : 'Delivery Cancelled'}
            </p>
            <p className="mt-1 text-sm text-gray-600 dark:text-[#a1a1aa]">
              {isRejected
                ? 'A rider was matched but could not accept this delivery. We’ll stop trying and this delivery won’t be completed.'
                : isExpired
                  ? 'No rider accepted this delivery in time. This delivery was not completed.'
                  : 'This delivery could not be completed. Your order will not be delivered by a Calsiter rider.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-0 p-4">
          {DELIVERY_STATUS_STEPS.map((step, index) => {
            const isActive = index <= activeStep
            const isCurrent = index === activeStep
            const StepIcon = step.icon
            return (
              <div key={step.key} className="flex gap-3">
                <div className="flex w-7 shrink-0 flex-col items-center">
                  <div className={`flex h-7 w-7 items-center justify-center rounded-full border ${isActive ? 'border-[#eba236] bg-[#eba236] text-white' : 'border-gray-200 bg-white text-gray-300 dark:border-[#3f3f46] dark:bg-[#171717] dark:text-[#52525b]'} ${isCurrent ? 'ring-4 ring-[#eba236]/15' : ''}`}>
                    {isActive ? <StepIcon className="h-3.5 w-3.5" /> : <span className="text-[10px]">{index + 1}</span>}
                  </div>
                  {index < DELIVERY_STATUS_STEPS.length - 1 && (
                    <div className={`h-7 w-0.5 ${isActive ? 'bg-[#eba236]' : 'bg-gray-200 dark:bg-[#3f3f46]'}`} />
                  )}
                </div>
                <div className="flex min-h-7 items-start justify-between gap-3 pt-1">
                  <p className={`text-sm ${isActive ? 'font-medium text-gray-900 dark:text-white' : 'text-gray-400 dark:text-[#71717a]'} ${isCurrent ? 'font-bold' : ''}`}>
                    {index === 0 ? (accepted ? 'Accepted' : 'Pending') : step.label}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Section>
  )
}

function RiderSection({
  orderId,
  name,
  photoUrl,
  phone,
  plateNumber,
  hasTrackingLink,
  status,
  distanceMeters,
}: {
  orderId: number
  name: string | null
  photoUrl: string | null
  phone: string | null
  plateNumber: string | null
  hasTrackingLink: boolean
  status: string | null
  distanceMeters: number | null
}) {
  if (!name) return null

  return (
    <Section title="Your Rider">
      <div className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 text-gray-400 dark:bg-[#262626]">
            {photoUrl
              ? <img src={photoUrl} alt={`${name} profile`} className="h-full w-full object-cover" />
              : <UserCircle className="h-7 w-7" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-semibold text-gray-900 dark:text-white">{name}</p>
            {plateNumber && <p className="mt-0.5 text-sm text-gray-500 dark:text-[#a1a1aa]">{plateNumber}</p>}
            {phone && (
              <a href={`tel:${phone}`} className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-[#d8891c] hover:underline dark:text-[#eba236]">
                <Phone className="h-3.5 w-3.5" /> Call rider
              </a>
            )}
          </div>
          {hasTrackingLink && (
            <Link
              href={`/orders/${orderId}/track?from=order`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#eba236] px-3 py-2 text-sm font-semibold text-white hover:bg-[#c88a20]"
            >
              <Navigation className="h-4 w-4" /> Track
            </Link>
          )}
        </div>
        {status && (
          <div className="mt-3 flex items-center gap-1 px-1 text-sm">
            <span className="text-gray-500 dark:text-[#a1a1aa]">Delivery status:</span>
            <span className="font-semibold text-gray-900 dark:text-white">{formatDeliveryStatus(status)}</span>
          </div>
        )}
        {distanceMeters ? (
          <p className="mt-1 px-1 text-xs text-gray-400 dark:text-[#71717a]">
            Approx. {(distanceMeters / 1000).toFixed(1)} km delivery distance
          </p>
        ) : null}
      </div>
    </Section>
  )
}

function OrderViewSkeleton(){
  return <div className="space-y-6 py-5 px-2.5"><div className="h-8 w-32 bg-gray-200 dark:bg-[#262626] rounded animate-pulse" /><div className="h-64 bg-gray-100 dark:bg-[#171717] rounded-xl animate-pulse" /></div>
}

function OrderViewContent(){
  const params = useParams()
  const router = useRouter()
  const id = params.id as string
  if (!/^\d+$/.test(id)) {
    notFound()
  }
  const [doc, setDoc] = useState<OrderDoc | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [orderUpdateChannel, setOrderUpdateChannel] = useState<string | null>(null)

  const fetchOrder = useCallback(async (refresh = false) => {
    try {
      const response = await fetch(`/api/orders/${id}${refresh ? '?refresh=true' : ''}`, { cache: 'no-store' })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Failed to load order')

      let nextDoc = (result.doc || result) as OrderDoc
      setOrderUpdateChannel(typeof result.orderUpdateChannel === 'string' ? result.orderUpdateChannel : null)

      if (nextDoc.booking?.lalamove_order_id || nextDoc.lalamove?.orderId) {
        try {
          const trackingResponse = await fetch(`/api/orders/${id}/tracking`, { cache: 'no-store' })
          if (!trackingResponse.ok) {
            throw new Error(`Tracking request failed with status ${trackingResponse.status}`)
          }
          const trackingResult = await trackingResponse.json() as DeliveryTrackingResponse
          const trackingData = trackingResult.data
          const liveStatus = trackingData?.deliveryStatus
          if (!trackingData || typeof liveStatus !== 'string') {
            throw new Error('Tracking response did not include a delivery status')
          }
          const liveRider: RiderSnapshot = {
            name: nonEmptyString(trackingData.driver?.name),
            phone: nonEmptyString(trackingData.driver?.phone),
            plateNumber: nonEmptyString(trackingData.driver?.plateNumber),
            photoUrl: nonEmptyString(trackingData.driver?.photoUrl),
            status: liveStatus,
            shareLink: nonEmptyString(trackingData.shareLink),
            distanceMeters:
              typeof trackingData.distanceMeters === 'number' && Number.isFinite(trackingData.distanceMeters)
                ? trackingData.distanceMeters
                : null,
          }
          const rawStatus = nonEmptyString(trackingData.lalamoveRawStatus)
          nextDoc = {
            ...nextDoc,
            lalamove: { ...nextDoc.lalamove, status: liveStatus },
            liveRider,
            booking: nextDoc.booking
              ? {
                  ...nextDoc.booking,
                  status: liveStatus,
                  lalamove_raw_status: rawStatus || nextDoc.booking.lalamove_raw_status,
                  driver_name: liveRider.name || nextDoc.booking.driver_name,
                  driver_phone: liveRider.phone || nextDoc.booking.driver_phone,
                  driver_plate_number: liveRider.plateNumber || nextDoc.booking.driver_plate_number,
                  driver_photo_url: liveRider.photoUrl || nextDoc.booking.driver_photo_url,
                  share_link: liveRider.shareLink || nextDoc.booking.share_link,
                  distance_meters: liveRider.distanceMeters ?? nextDoc.booking.distance_meters,
                }
              : nextDoc.booking,
          }
        } catch (trackingError) {
          console.warn('[OrderDetail] live Lalamove status unavailable:', trackingError)
        }
      }

      setDoc(nextDoc)
      setError(null)
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : 'Failed to load order'
      if (refresh) {
        console.warn('[OrderDetail] order refresh failed:', loadError)
      } else {
        setError(message)
      }
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    void fetchOrder()
  }, [fetchOrder])

  useEffect(() => {
    if (!orderUpdateChannel) return
    const url = process.env.NEXT_PUBLIC_CALSITER_SUPABASE_URL
    const key = process.env.NEXT_PUBLIC_CALSITER_SUPABASE_ANON_KEY
    if (!url || !key) return

    const supabase = createClient(url, key, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
    const channel = supabase
      .channel(orderUpdateChannel, { config: { broadcast: { self: true } } })
      .on('broadcast', { event: 'order_updated' }, ({ payload }) => {
        if (String(payload?.orderId) === String(id)) {
          void fetchOrder(true)
        }
      })
      .subscribe((status, subscriptionError) => {
        if (subscriptionError || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.warn('[OrderDetail] order realtime subscription failed:', subscriptionError?.message || status)
        }
      })

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [fetchOrder, id, orderUpdateChannel])

  useEffect(() => {
    const status = doc?.status.toLowerCase()
    if (!doc || !status || ['delivered', 'completed', 'canceled', 'cancelled', 'expired', 'rejected'].includes(status)) {
      return
    }

    const interval = window.setInterval(() => {
      void fetchOrder(true)
    }, 15000)
    return () => window.clearInterval(interval)
  }, [doc?.fulfillment_type, doc?.status, fetchOrder])

  if (loading) {
    return <OrderViewSkeleton />
  }
  if (error || !doc) {
    return (
      <div className="space-y-6 py-5 px-2.5">
        <button onClick={() => router.push('/orders')} className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-[#a1a1aa] hover:text-gray-900"><ArrowLeft className="w-4 h-4" /> Back</button>
        <div className="flex flex-col items-center justify-center py-16 bg-white dark:bg-[#171717] rounded-xl border border-gray-200 dark:border-[#262626]">
          <div className="h-14 w-14 bg-red-50 dark:bg-red-900/20 rounded-full flex items-center justify-center mb-4"><AlertCircle className="h-7 w-7 text-red-500" /></div>
          <h3 className="font-semibold text-gray-900 dark:text-white">Failed to load order</h3><p className="text-sm text-gray-500 mt-1">{error}</p>
          <Link href="/orders" className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-[#eba236] text-white rounded-lg text-sm font-medium">Back</Link>
        </div>
      </div>
    )
  }

  const customerName = doc.customer?.user ? `${doc.customer.user.firstName} ${doc.customer.user.lastName}`.trim() || doc.customer.email : doc.customer?.email || '—'
  const vendorLogoUrl = doc.merchant?.vendor?.logo?.url || null
  const vendorName = doc.merchant?.vendor?.businessName || doc.merchant?.outletName || 'Merchant'
  const riderName = doc.liveRider?.name || doc.booking?.driver_name || null
  const riderPhotoUrl = doc.liveRider?.photoUrl || doc.booking?.driver_photo_url || null
  const riderPhone = doc.liveRider?.phone || doc.booking?.driver_phone || null
  const riderPlateNumber = doc.liveRider?.plateNumber || doc.booking?.driver_plate_number || null
  const riderShareUrl = safeExternalUrl(
    doc.liveRider?.shareLink || doc.booking?.share_link || doc.lalamove?.trackingLink,
  )
  const riderStatus = doc.booking?.status || doc.liveRider?.status || null
  const riderDistanceMeters = doc.liveRider?.distanceMeters ?? doc.booking?.distance_meters ?? null

  return (
    <div className="order-print-root space-y-6 py-5 px-2.5">
      <div className="print-brand hidden items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="Calsiter" width={52} height={52} className="h-12 w-12 object-contain" />
          <div>
            <p className="text-lg font-bold text-gray-900">Calsiter</p>
            <p className="text-xs text-gray-500">Order details</p>
          </div>
        </div>
        {vendorLogoUrl && (
          <div className="print-vendor-logo flex items-center gap-3">
            {/* Use a direct image for reliable browser print/PDF rendering. */}
            <img src={vendorLogoUrl} alt={`${vendorName} logo`} className="h-14 w-14 object-contain" />
            <div className="text-right">
              <p className="text-sm font-bold text-gray-900">{vendorName}</p>
              <p className="text-xs text-gray-500">Merchant</p>
            </div>
          </div>
        )}
      </div>
      <button onClick={() => router.push('/orders')} className="print-hide inline-flex items-center gap-2 text-sm font-medium text-gray-600 dark:text-[#a1a1aa] hover:text-gray-900 dark:hover:text-white">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {vendorLogoUrl
            ? <img src={vendorLogoUrl} alt={`${vendorName} logo`} className="print-hide h-12 w-12 rounded-xl object-cover shrink-0" />
            : <div className="print-hide h-12 w-12 rounded-xl bg-gradient-to-br from-[#eba236] to-[#c88a20] text-white flex items-center justify-center text-sm font-bold shrink-0">{vendorInitials(vendorName)}</div>}
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
              {doc.orderNumber || `#${doc.id}`}
              <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border capitalize ${orderStatusBadge(doc.status)}`}>{doc.status.replace(/_/g, ' ')}</span>
            </h1>
            <p className="text-sm text-gray-500 dark:text-[#a1a1aa]">{doc.merchant?.outletName || '—'} • {doc.fulfillment_type} • {fmtDateTime(doc.placed_at)}</p>
          </div>
        </div>
        <div className="print-hide flex items-center gap-2">
          <button onClick={() => window.print()} title="Print or save this order as a PDF" className="inline-flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-[#171717] border border-gray-200 dark:border-[#262626] rounded-xl text-sm font-medium text-gray-700 dark:text-[#a1a1aa] hover:bg-gray-50">
            <FileText className="w-4 h-4" /> Print / Save PDF
          </button>
          <Link href={`/orders/${doc.id}/edit`} className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#eba236] hover:bg-[#c88a20] text-white rounded-xl text-sm font-semibold shadow-sm transition"><Pencil className="w-4 h-4" /> Edit</Link>
          <Link href="/orders" className="inline-flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-[#171717] border border-gray-200 dark:border-[#262626] rounded-xl text-sm font-medium text-gray-700 dark:text-[#a1a1aa] hover:bg-gray-50">Close</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#171717] p-4"><p className="text-xs text-gray-500">Total</p><p className="mt-2 font-bold text-lg text-gray-900 dark:text-white">{fmtCurrency(doc.total)}</p><p className="text-xs text-gray-500 mt-1">sub {fmtCurrency(doc.subtotal)}</p></div>
        <div className="rounded-xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#171717] p-4"><p className="text-xs text-gray-500">Fulfillment</p><p className="mt-2 font-semibold text-sm capitalize text-gray-900 dark:text-white">{doc.fulfillment_type}</p><p className="text-xs text-gray-500 mt-1">{doc.delivery_fee ? `fee ${fmtCurrency(doc.delivery_fee)}` : 'no delivery fee'}</p></div>
        <div className="rounded-xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#171717] p-4"><p className="text-xs text-gray-500">Payment</p><p className={`mt-2 font-semibold text-sm ${doc.payment?.isPaid ? 'text-emerald-600' : 'text-amber-600'}`}>{doc.payment?.isPaid ? 'Paid' : 'Unpaid'}</p><p className="text-xs text-gray-500 mt-1">{doc.payment?.transactions?.length || 0} transaction(s)</p></div>
        <div className="rounded-xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#171717] p-4"><p className="text-xs text-gray-500">Items</p><p className="mt-2 font-bold text-lg text-gray-900 dark:text-white">{doc.items?.length || 0}</p><p className="text-xs text-gray-500 mt-1">{doc.discounts?.length || 0} discount(s)</p></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-5">
          <Section title="Order">
            <Row label="Order number" value={doc.orderNumber || `#${doc.id}`} mono />
            <Row label="Status" value={doc.status.replace(/_/g, ' ')} />
            <Row label="Fulfillment" value={doc.fulfillment_type} />
            <Row label="Coupon" value={doc.coupon_code || '—'} mono />
            <Row label="Free delivery" value={doc.free_delivery_applied ? 'Yes' : 'No'} />
            <Row label="Notes" value={doc.notes || '—'} />
            <Row label="Placed" value={fmtDateTime(doc.placed_at)} mono icon={<Clock className="w-3 h-3" />} />
          </Section>
          <Section title="Amounts (PHP)">
            <Row label="Subtotal" value={fmtCurrency(doc.subtotal)} mono />
            <Row label="Delivery fee" value={fmtCurrency(doc.delivery_fee)} mono />
            <Row
              label={`Platform fee${doc.fulfillment_type === 'delivery' ? ' (standard ₱2.00)' : ''}`}
              value={fmtCurrency(doc.platform_fee)}
              mono
            />
            <Row label="Priority fee" value={fmtCurrency(doc.priority_fee)} mono />
            <Row label="Discount" value={doc.discount_total ? `−${fmtCurrency(doc.discount_total)}` : '—'} mono />
            <Row label="Total" value={fmtCurrency(doc.total)} mono />
          </Section>
          <Section title="Customer">
            <Row label="Name" value={customerName} icon={<Mail className="w-3 h-3" />} />
            <Row label="Email" value={doc.customer?.email || doc.customer?.user?.email || '—'} />
            <Row label="Phone" value={doc.customer?.user?.phone || '—'} icon={<Phone className="w-3 h-3" />} />
          </Section>
          <Section title="Outlet">
            <Row label="Outlet" value={doc.merchant ? `${doc.merchant.outletName} (${doc.merchant.outletCode})` : '—'} icon={<Store className="w-3 h-3" />} />
            <Row label="Vendor" value={doc.merchant?.vendor?.businessName || '—'} icon={<Building className="w-3 h-3" />} />
          </Section>
          <OrderStatusTimeline order={doc} />
          <RiderSection
            orderId={doc.id}
            name={riderName}
            photoUrl={riderPhotoUrl}
            phone={riderPhone}
            plateNumber={riderPlateNumber}
            hasTrackingLink={Boolean(riderShareUrl)}
            status={riderStatus}
            distanceMeters={riderDistanceMeters}
          />
          {doc.priorityFeeHistory?.length ? (
            <Section title="Additional priority-fee history">
              <div className="flex min-h-[52px] items-center justify-between gap-3 px-4 py-3">
                <span className="text-sm text-gray-500 dark:text-[#a1a1aa]">Successfully applied</span>
                <span className="text-base font-bold text-gray-900 dark:text-white">
                  {fmtCurrency(doc.priorityFeeAddedTotal || 0)}
                </span>
              </div>
              {doc.priorityFeeHistory.map((payment) => {
                const paymentDate = fmtPriorityFeeDate(payment.paidAt || payment.createdAt)
                return (
                  <div key={payment.id} className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {priorityFeePaymentMethodLabel(payment.paymentMethod)}
                      </p>
                      <p className="mt-1 text-[11px] capitalize text-gray-500 dark:text-[#a1a1aa]">
                        {priorityFeePaymentStatus(payment)}
                        {paymentDate ? ` · ${paymentDate}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-bold text-gray-900 dark:text-white">
                      {fmtCurrency(payment.amount)}
                    </span>
                  </div>
                )
              })}
            </Section>
          ) : null}
        </div>
        <div className="space-y-5">
          <Section title="Delivery">
            <Row label="Service" value={doc.booking?.service_type || doc.lalamove?.serviceType || '—'} mono />
            <Row label="Lalamove status" value={(doc.booking?.status || doc.lalamove?.status || '—').replace(/_/g, ' ')} />
            <Row label="Lalamove order" value={doc.booking?.lalamove_order_id || doc.lalamove?.orderId || '—'} mono />
            <Row label="Tracking" value={riderShareUrl ? <a href={riderShareUrl} target="_blank" rel="noopener noreferrer" className="text-[#d8891c] hover:underline dark:text-[#eba236]">Open tracking link</a> : '—'} />
            <Row label="Dropoff" value={doc.booking?.dropoff_address || doc.location?.formatted_address || '—'} icon={<MapPin className="w-3 h-3" />} />
            <Row label="Instructions" value={doc.location?.delivery_instructions || '—'} />
          </Section>
          {doc.items && doc.items.length > 0 && (
            <Section title={`Items (${doc.items.length})`}>
              <div className="divide-y divide-gray-100 dark:divide-[#262626]">
                {doc.items.map((it: any) => (
                  <div key={it.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900 dark:text-white truncate">{it.product_name_snapshot || 'Item'} × {it.quantity}</div>
                      <div className="text-xs text-gray-500 font-mono">#{it.id} • {fmtCurrency(it.price_at_purchase)} each</div>
                    </div>
                    <span className="font-semibold text-gray-900 dark:text-white shrink-0">{fmtCurrency(it.total_price)}</span>
                  </div>
                ))}
              </div>
            </Section>
          )}
          {doc.payment?.transactions && doc.payment.transactions.length > 0 && (
            <Section title={`Payments (${doc.payment.transactions.length})`}>
              <div className="divide-y divide-gray-100 dark:divide-[#262626]">
                {doc.payment.transactions.map((t: any) => (
                  <div key={t.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900 dark:text-white flex items-center gap-1.5"><CreditCard className="w-3 h-3 text-gray-400" />{t.payment_method || '—'} • {t.status}</div>
                      <div className="text-xs text-gray-500 font-mono truncate">{t.payment_intent_id || `#${t.id}`} • {fmtDateTime(t.paid_at || t.createdAt)}</div>
                    </div>
                    <span className="font-semibold text-gray-900 dark:text-white shrink-0">{fmtCurrency(t.amount)}</span>
                  </div>
                ))}
              </div>
            </Section>
          )}
          {doc.discounts && doc.discounts.length > 0 && (
            <Section title={`Discounts (${doc.discounts.length})`}>
              <div className="divide-y divide-gray-100 dark:divide-[#262626]">
                {doc.discounts.map((d: any) => (
                  <div key={d.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900 dark:text-white flex items-center gap-1.5"><Ticket className="w-3 h-3 text-gray-400" />{d.code || d.type || 'Discount'}</div>
                      <div className="text-xs text-gray-500">{d.funded_by ? `${d.funded_by} funded` : ''}</div>
                    </div>
                    <span className="font-semibold text-emerald-600 shrink-0">−{fmtCurrency(d.amount_off)}</span>
                  </div>
                ))}
              </div>
            </Section>
          )}
          {doc.review && (
            <Section title="Review">
              <Row label="Merchant rating" value={doc.review.merchant_rating != null ? `${doc.review.merchant_rating} / 5` : '—'} icon={<Star className="w-3 h-3" />} />
              <Row label="Driver rating" value={doc.review.driver_rating != null ? `${doc.review.driver_rating} / 5` : '—'} />
              <Row label="Comment" value={doc.review.comment || '—'} />
            </Section>
          )}
          <div className="rounded-xl border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#171717] p-4">
            <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-2 flex items-center gap-2"><CalendarDays className="w-4 h-4 text-[#eba236]" /> Timeline</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Placed</span><span className="font-mono text-xs text-gray-900 dark:text-white">{fmtDateTime(doc.placed_at)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Created</span><span className="font-mono text-xs text-gray-900 dark:text-white">{fmtDate(doc.createdAt)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Updated</span><span className="font-mono text-xs text-gray-900 dark:text-white">{fmtDate(doc.updatedAt)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">ID</span><span className="font-mono text-xs text-gray-900 dark:text-white">#{doc.id}</span></div>
            </div>
          </div>
          <Section title="Tags">
            <div className="p-4">
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-[#262626] text-gray-700 dark:text-[#a1a1aa] border border-gray-200 dark:border-[#333]"><Tag className="w-3 h-3" />{doc.status}</span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-[#262626] text-gray-700 dark:text-[#a1a1aa] border border-gray-200 dark:border-[#333]"><History className="w-3 h-3" />{doc.trackingHistory?.length || 0} events</span>
              </div>
            </div>
          </Section>
          {doc.trackingHistory && doc.trackingHistory.length > 0 && (
            <Section title="Status history">
              <div className="divide-y divide-gray-100 dark:divide-[#262626]">
                {doc.trackingHistory.map((h: any) => (
                  <div key={h.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900 dark:text-white capitalize">{String(h.status).replace(/_/g, ' ')}</div>
                      {h.description && <div className="text-xs text-gray-500 truncate">{h.description}</div>}
                    </div>
                    <span className="font-mono text-xs text-gray-500 shrink-0">{fmtDateTime(h.timestamp)}</span>
                  </div>
                ))}
              </div>
            </Section>
          )}
        </div>
      </div>
    </div>
  )
}

export default function OrderViewPage(){
  // Pure CSR mirroring vendors/[id]: server + hydration emit identical
  // skeleton; aggregated doc (items, payments, tracking) loads post-mount.
  return (
    <ClientOnly fallback={<OrderViewSkeleton />}>
      <OrderViewContent />
    </ClientOnly>
  )
}
