'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { QUERY_KEYS } from '@calsiter/client-services'
import { ORDER_DATA_CHANGED_EVENT, useNotifications } from '@/contexts/NotificationsContext'
import { useOrders, type OrderDoc, type OrdersResponse } from '@/hooks/useOrders'
import {
  ShoppingBag, Receipt, Package, Truck, CreditCard, Mail, Phone, CheckCircle, XCircle, Clock,
  Search, X, SlidersHorizontal, ChevronDown, Plus, RefreshCw, AlertCircle, Building,
  CalendarDays, Eye, Pencil, Trash2, ShieldCheck, ArrowRightLeft
} from 'lucide-react'

const STATUS_OPTS: { value: string; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'preparing', label: 'Preparing' },
  { value: 'ready_for_pickup', label: 'Ready for Pickup' },
  { value: 'on_delivery', label: 'On Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
]

const PAYMENT_STATUS_OPTS: { value: string; label: string }[] = [
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'failed', label: 'Failed' },
  { value: 'refunded', label: 'Refunded' },
]

const FULFILLMENT_OPTS: { value: string; label: string }[] = [
  { value: 'delivery', label: 'Delivery' },
  { value: 'pickup', label: 'Pickup' },
]

const DELIVERY_STATUS_OPTS: { value: string; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'pending', label: 'Pending' },
  { value: 'assigning_driver', label: 'Assigning Driver' },
  { value: 'driver_assigned', label: 'Driver Assigned' },
  { value: 'picked_up', label: 'Picked Up' },
  { value: 'completed', label: 'Completed' },
  { value: 'canceled', label: 'Canceled' },
  { value: 'expired', label: 'Expired' },
]

const SORT_OPTS = ['-placed_at', 'placed_at', '-total', 'total', '-createdAt'] as const
const DEFAULT_SORT = '-placed_at'

function parseListParam(value: string | null) {
  return value?.split(',').map((item) => item.trim()).filter(Boolean) ?? []
}

function parsePageParam(value: string | null) {
  const page = Number(value)
  return Number.isSafeInteger(page) && page > 0 ? page : 1
}

function parseSortParam(value: string | null) {
  return value && SORT_OPTS.some((option) => option === value) ? value : DEFAULT_SORT
}

function statusBadge(s: string) {
  const v = (s || '').toLowerCase()
  if (v === 'delivered') return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-800'
  if (v === 'pending') return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800'
  if (v === 'cancelled') return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800'
  if (v === 'on_delivery') return 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-900/20 dark:text-cyan-300 dark:border-cyan-800'
  if (v === 'preparing') return 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/20 dark:text-orange-300 dark:border-orange-800'
  if (v === 'accepted') return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800'
  if (v === 'ready_for_pickup') return 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/20 dark:text-indigo-300 dark:border-indigo-800'
  return 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-[#262626] dark:text-[#a1a1aa] dark:border-[#262626]'
}

function fulfillmentBadge(s: string) {
  const v = (s || '').toLowerCase()
  if (v === 'delivery') return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800'
  if (v === 'pickup') return 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-900/20 dark:text-violet-300 dark:border-violet-800'
  return 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-[#262626] dark:text-[#a1a1aa]'
}

function paymentBadge(method: string | null) {
  const m = (method || '').toLowerCase()
  if (m === 'card') return 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/20 dark:text-indigo-300'
  if (m === 'gcash') return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300'
  if (m === 'grab_pay' || m === 'grabpay') return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300'
  if (m === 'paymaya' || m === 'maya') return 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-900/20 dark:text-violet-300'
  return 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-[#262626] dark:text-[#a1a1aa] dark:border-[#333]'
}

function paymentStatusBadge(status: string) {
  const value = (status || 'unpaid').toLowerCase()
  if (value === 'paid') return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-800'
  if (value === 'pending' || value === 'unpaid') return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800'
  if (value === 'failed') return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800'
  if (value === 'refunded') return 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-900/20 dark:text-violet-300 dark:border-violet-800'
  return 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-[#262626] dark:text-[#a1a1aa] dark:border-[#262626]'
}

function paymentStatusLabel(status: string) {
  return (status || 'unpaid')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase())
}

function deliveryBadge(s: string | null) {
  const v = (s || 'none').toLowerCase()
  if (v === 'completed') return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-800'
  if (v === 'pending' || v === 'assigning_driver') return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800'
  if (v === 'canceled' || v === 'expired') return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800'
  if (v === 'driver_assigned' || v === 'picked_up') return 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-900/20 dark:text-cyan-300 dark:border-cyan-800'
  if (v === 'none') return 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-[#262626] dark:text-[#a1a1aa] dark:border-[#262626]'
  return 'bg-gray-100 text-gray-700 border-gray-200'
}

function fmtDate(iso: string | null) {
  if (!iso) return '—'
  try { return new Date(iso).toLocaleDateString('en-PH', { timeZone: 'Asia/Manila', year: 'numeric', month: 'short', day: 'numeric' }) } catch { return String(iso).slice(0, 10) }
}
function fmtCurrency(n: number) {
  try { return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 2 }).format(n || 0) } catch { return `₱${(n || 0).toFixed(2)}` }
}
function orderNumber(o: OrderDoc) {
  return o.orderNumber || o.order_number || `#${o.id}`
}
function initials(name: string) { return name.split(' ').slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('') || 'M' }

function KpiCard({ title, value, sub, icon, iconBg, trend }: { title: string; value: string; sub?: string; icon: React.ReactNode; iconBg: string; trend?: string }) {
  return (
    <div className="bg-white dark:bg-[#171717] rounded-xl border border-gray-200 dark:border-[#262626] p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-gray-500 dark:text-[#a1a1aa] truncate">{title}</p>
          <p className="text-xl font-bold text-gray-900 dark:text-white mt-1 truncate">{value}</p>
          {sub && <p className="text-xs text-gray-500 dark:text-[#a1a1aa] mt-1 truncate">{sub}</p>}
          {trend && <p className="text-xs font-medium text-blue-600 dark:text-blue-400 mt-1">{trend}</p>}
        </div>
        <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>{icon}</div>
      </div>
    </div>
  )
}
function FilterPills({ label, options, value, onToggle }: { label: string; options: { value: string; label: string }[]; value: string[]; onToggle: (v: string) => void }) {
  return (
    <div>
      <p className="text-xs font-semibold text-gray-700 dark:text-[#a1a1aa] mb-2">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = value.includes(opt.value)
          return (
            <button key={opt.value} onClick={() => onToggle(opt.value)} className={`px-2.5 py-1 rounded-full text-xs font-medium border transition capitalize ${active ? 'bg-[#eba236] text-white border-[#eba236]' : 'bg-white dark:bg-[#0a0a0a] text-gray-700 dark:text-[#a1a1aa] border-gray-200 dark:border-[#262626] hover:border-gray-300'}`}>{opt.label}</button>
          )
        })}
      </div>
    </div>
  )
}

export function OrdersSkeleton(){
  return (
    <div className="space-y-6 py-5 px-2.5">
      <div className="h-8 w-48 bg-gray-200 dark:bg-[#262626] rounded animate-pulse" />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 animate-pulse">
        {Array.from({length:5}).map((_,i)=><div key={i} className="h-[86px] bg-gray-100 dark:bg-[#171717] rounded-xl border border-gray-200 dark:border-[#262626]" />)}
      </div>
      <div className="p-4 space-y-3 animate-pulse">{Array.from({length:6}).map((_,i)=><div key={i} className="h-16 bg-gray-100 dark:bg-[#0a0a0a] rounded-lg" />)}</div>
    </div>
  )
}

export function OrdersPageContent() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const currentSearchParams = searchParams.toString()
  const skipUrlSyncRef = useRef(false)
  // query state
  const [q, setQ] = useState(() => searchParams.get('search') || '')
  const [debouncedQ, setDebouncedQ] = useState(() => searchParams.get('search') || '')
  const [statusFilter, setStatusFilter] = useState<string[]>(() => {
    return parseListParam(searchParams.get('status'))
  })
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string[]>(() => {
    return parseListParam(searchParams.get('payment_status'))
  })
  const [fulfillmentFilter, setFulfillmentFilter] = useState<string[]>(() => parseListParam(searchParams.get('fulfillment_type')))
  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState<string[]>(() => parseListParam(searchParams.get('delivery_status')))
  const [sort, setSort] = useState<string>(() => parseSortParam(searchParams.get('sort')))
  const [page, setPage] = useState(() => parsePageParam(searchParams.get('page')))
  const limit = 10
  const [showFilters, setShowFilters] = useState(false)

  // delete confirmation
  const [deleting, setDeleting] = useState<OrderDoc | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [statusEditing, setStatusEditing] = useState<OrderDoc | null>(null)
  const [statusDraft, setStatusDraft] = useState('')
  const [paymentStatusDraft, setPaymentStatusDraft] = useState('unpaid')
  const [isSavingStatus, setIsSavingStatus] = useState(false)
  const [statusError, setStatusError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    const id = setTimeout(() => {
      const nextSearch = q.trim()
      if (nextSearch !== debouncedQ) {
        setDebouncedQ(nextSearch)
        setPage(1)
      }
    }, 400)
    return () => clearTimeout(id)
  }, [debouncedQ, q])

  useEffect(() => {
    const params = new URLSearchParams(currentSearchParams)
    const nextSearch = params.get('search') || ''
    const nextStatus = parseListParam(params.get('status'))
    const nextPaymentStatus = parseListParam(params.get('payment_status'))
    const nextFulfillment = parseListParam(params.get('fulfillment_type'))
    const nextDeliveryStatus = parseListParam(params.get('delivery_status'))
    const nextSort = parseSortParam(params.get('sort'))
    const nextPage = parsePageParam(params.get('page'))

    setQ((current) => current === nextSearch ? current : nextSearch)
    setDebouncedQ((current) => current === nextSearch ? current : nextSearch)
    setStatusFilter((current) => current.join(',') === nextStatus.join(',') ? current : nextStatus)
    setPaymentStatusFilter((current) => current.join(',') === nextPaymentStatus.join(',') ? current : nextPaymentStatus)
    setFulfillmentFilter((current) => current.join(',') === nextFulfillment.join(',') ? current : nextFulfillment)
    setDeliveryStatusFilter((current) => current.join(',') === nextDeliveryStatus.join(',') ? current : nextDeliveryStatus)
    setSort((current) => current === nextSort ? current : nextSort)
    setPage((current) => current === nextPage ? current : nextPage)
    skipUrlSyncRef.current = true
  }, [currentSearchParams])

  const activeFilterCount = useMemo(() => {
    return statusFilter.length + paymentStatusFilter.length + fulfillmentFilter.length + deliveryStatusFilter.length + (debouncedQ ? 1 : 0)
  }, [statusFilter, paymentStatusFilter, fulfillmentFilter, deliveryStatusFilter, debouncedQ])

  const qs = useMemo(() => {
    const p = new URLSearchParams()
    p.set('page', String(page))
    p.set('limit', String(limit))
    p.set('sort', sort)
    if (debouncedQ) p.set('search', debouncedQ)
    if (statusFilter.length) p.set('status', statusFilter.join(','))
    if (paymentStatusFilter.length) p.set('payment_status', paymentStatusFilter.join(','))
    if (fulfillmentFilter.length) p.set('fulfillment_type', fulfillmentFilter.join(','))
    if (deliveryStatusFilter.length) p.set('delivery_status', deliveryStatusFilter.join(','))
    return p.toString()
  }, [page, limit, sort, debouncedQ, statusFilter, paymentStatusFilter, fulfillmentFilter, deliveryStatusFilter])

  useEffect(() => {
    if (skipUrlSyncRef.current) {
      skipUrlSyncRef.current = false
      return
    }
    if (currentSearchParams === qs) return
    router.replace(`${pathname}?${qs}`, { scroll: false })
  }, [currentSearchParams, pathname, qs, router])

  const queryClient = useQueryClient()
  const notifications = useNotifications()
  const ringingOrderIds = notifications?.ringingOrderIds ?? []
  const ringingOrderIdsKey = ringingOrderIds.join(',')
  const previousRingingOrderIdsKey = useRef('')
  const [hardRefreshing, setHardRefreshing] = useState(false)
  const { data, isPending, isFetching, isError, error: queryError, refetch } = useOrders(qs)

  useEffect(() => {
    const previousKey = previousRingingOrderIdsKey.current
    if (previousKey === ringingOrderIdsKey) return
    previousRingingOrderIdsKey.current = ringingOrderIdsKey
    if (ringingOrderIdsKey || previousKey) {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })
    }
  }, [queryClient, ringingOrderIdsKey])

  useEffect(() => {
    const refreshOrders = () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })
    }
    window.addEventListener(ORDER_DATA_CHANGED_EVENT, refreshOrders)
    return () => window.removeEventListener(ORDER_DATA_CHANGED_EVENT, refreshOrders)
  }, [queryClient])

  const docs = data?.docs || []
  const pagination = data?.pagination || null
  const stats = data?.stats || null

  const isInitialLoading = (isPending && !data) || hardRefreshing
  const loading = isFetching || hardRefreshing
  const error = isError && !data && !hardRefreshing ? (queryError instanceof Error ? queryError.message : 'Failed to load orders') : null

  const handleHardRefresh = () => {
    if (hardRefreshing) return
    setHardRefreshing(true)
    void (async () => {
      try {
        queryClient.removeQueries({ queryKey: QUERY_KEYS.adminOrders(qs) })
        await refetch({ cancelRefetch: true })
      } finally { setHardRefreshing(false) }
    })()
  }

  // Prevent page scroll when delete confirm is open
  useEffect(() => {
    const isOpen = !!deleting
    if (isOpen) {
      const prev = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => { document.body.style.overflow = prev }
    }
    document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [deleting])

  useEffect(() => {
    const isOpen = !!statusEditing
    if (isOpen) {
      const prev = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => { document.body.style.overflow = prev }
    }
    return
  }, [statusEditing])

  // auto-dismiss toast
  useEffect(() => {
    if (!actionError) return
    const id = setTimeout(() => setActionError(null), 4000)
    return () => clearTimeout(id)
  }, [actionError])

  const toggleStatus = (v: string) => { setPage(1); setStatusFilter((prev) => prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]) }
  const togglePaymentStatus = (v: string) => { setPage(1); setPaymentStatusFilter((prev) => prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]) }
  const toggleFulfillment = (v: string) => { setPage(1); setFulfillmentFilter((prev) => prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]) }
  const toggleDeliveryStatus = (v: string) => { setPage(1); setDeliveryStatusFilter((prev) => prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]) }
  const clearAll = () => { setQ(''); setDebouncedQ(''); setStatusFilter([]); setPaymentStatusFilter([]); setFulfillmentFilter([]); setDeliveryStatusFilter([]); setPage(1) }

  const handleDelete = async () => {
    if (!deleting || isDeleting) return
    setIsDeleting(true)
    setDeleteError(null)
    let deleted = false
    try {
      const response = await fetch(`/api/orders/${deleting.id}`, { method: 'DELETE' })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error || 'Failed to delete order')
      deleted = true
      setDeleting(null)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete order'
      setDeleteError(message)
      setActionError(message)
    } finally {
      setIsDeleting(false)
    }

    if (deleted) {
      try {
        await queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })
        await refetch()
      } catch {
        setActionError('Order deleted, but the orders list could not be refreshed.')
      }
    }
  }

  const handleStatusSave = async () => {
    if (!statusEditing || isSavingStatus) return
    const nextStatus = statusDraft.trim().toLowerCase()
    const nextPaymentStatus = paymentStatusDraft.trim().toLowerCase()
    if (!STATUS_OPTS.some((option) => option.value === nextStatus)) {
      setStatusError('Select a valid order status.')
      return
    }
    if (
      paymentStatusDraft !== statusEditing.payment_status &&
      !PAYMENT_STATUS_OPTS.some((option) => option.value === nextPaymentStatus)
    ) {
      setStatusError('Select a valid payment status.')
      return
    }

    const statusChanged = nextStatus !== statusEditing.status
    const paymentStatusChanged = nextPaymentStatus !== statusEditing.payment_status
    if (!statusChanged && !paymentStatusChanged) return

    setIsSavingStatus(true)
    setStatusError(null)
    try {
      const update: { status?: string; payment_status?: string } = {}
      if (statusChanged) update.status = nextStatus
      if (paymentStatusChanged) update.payment_status = nextPaymentStatus
      const response = await fetch(`/api/orders/${statusEditing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(update),
      })
      const result = await response.json().catch(() => null) as { error?: string } | null
      if (!response.ok) throw new Error(result?.error || 'Failed to update order')

      const orderId = String(statusEditing.id)
      if (nextStatus === 'accepted') {
        notifications?.clearAcceptedOrderAlerts([orderId])
      }
      const previousStatus = statusEditing.status.toLowerCase()
      queryClient.setQueryData<OrdersResponse>(QUERY_KEYS.adminOrders(qs), (current) => {
        if (!current) return current
        const docs = current.docs.map((order) => (
          String(order.id) === orderId
            ? {
                ...order,
                ...(statusChanged ? { status: nextStatus } : {}),
                ...(paymentStatusChanged ? { payment_status: nextPaymentStatus } : {}),
              }
            : order
        ))
        if (!current.stats?.statusBreakdown || !statusChanged) {
          return { ...current, docs }
        }
        return {
          ...current,
          docs,
          stats: {
            ...current.stats,
            statusBreakdown: {
              ...current.stats.statusBreakdown,
              [previousStatus]: Math.max(0, (current.stats.statusBreakdown[previousStatus] ?? 1) - 1),
              [nextStatus]: (current.stats.statusBreakdown[nextStatus] ?? 0) + 1,
            },
          },
        }
      })
      setStatusEditing(null)
      await queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update order status'
      setStatusError(message)
      setActionError(message)
    } finally {
      setIsSavingStatus(false)
    }
  }

  const showTableSkeleton = isInitialLoading

  // derived KPI values
  const totalOrdersVal = stats ? String(stats.filteredTotal ?? stats.totalAll ?? pagination?.totalDocs ?? 0) : '—'
  const pendingVal = stats ? String(stats.statusBreakdown?.pending ?? stats.pendingCount ?? 0) : '—'
  const inProgressVal = stats ? String(
    (stats.statusBreakdown?.preparing || 0) + (stats.statusBreakdown?.ready_for_pickup || 0) + (stats.statusBreakdown?.on_delivery || 0)
  ) : '—'
  const deliveredVal = stats ? String(stats.statusBreakdown?.delivered ?? stats.deliveredCount ?? 0) : '—'
  const revenueVal = stats ? fmtCurrency(stats.totalRevenue || 0) : '—'
  const avgVal = stats ? fmtCurrency(stats.avgOrderValue || 0) : ''

  return (
    <div className="space-y-6 py-5 px-2.5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            <span className="h-8 w-8 rounded-lg bg-[#eba236] text-white flex items-center justify-center"><ShoppingBag className="w-4 h-4" /></span>
            Orders
          </h1>
          <p className="text-sm text-gray-500 dark:text-[#a1a1aa] mt-1">Track and manage customer orders — monitor fulfillment, delivery status, and revenue.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleHardRefresh}
            disabled={loading}
            aria-label="Refresh orders"
            title="Refresh — re-fetch from BFF and show skeleton"
            className="h-9 w-9 inline-flex items-center justify-center bg-white dark:bg-[#171717] border border-gray-200 dark:border-[#262626] rounded-xl hover:bg-gray-50 dark:hover:bg-[#262626] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-4 h-4 text-gray-600 dark:text-[#a1a1aa] ${loading ? 'animate-spin' : ''}`} />
          </button>
          <Link href="/orders/new" className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#eba236] hover:bg-[#c88a20] text-white rounded-xl text-sm font-semibold shadow-sm transition">
            <Plus className="w-4 h-4" /> New Order
          </Link>
        </div>
      </div>

      {/* KPIs */}
      {stats ? (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <KpiCard title="Total Orders" value={totalOrdersVal} sub={`${stats.totalAll} overall`} icon={<ShoppingBag className="w-5 h-5 text-white" />} iconBg="bg-[#eba236]" />
          <KpiCard title="Pending" value={pendingVal} sub="awaiting acceptance" icon={<Clock className="w-5 h-5 text-white" />} iconBg="bg-amber-500" />
          <KpiCard title="In Progress" value={inProgressVal} sub="preparing + delivery" icon={<Package className="w-5 h-5 text-white" />} iconBg="bg-blue-600" />
          <KpiCard title="Delivered" value={deliveredVal} sub={`${Math.round(((stats.statusBreakdown?.delivered||0)/Math.max(1,stats.totalAll))*100)}% completed`} icon={<CheckCircle className="w-5 h-5 text-white" />} iconBg="bg-emerald-500" />
          <KpiCard title="Revenue" value={revenueVal} sub={avgVal ? `avg per paid order ${avgVal}` : 'total revenue'} icon={<span className="flex h-5 w-5 items-center justify-center text-xl font-bold leading-none text-white">₱</span>} iconBg="bg-[#c88a20]" />
        </div>
      ) : isInitialLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 animate-pulse">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-[86px] bg-gray-100 dark:bg-[#171717] rounded-xl border border-gray-200 dark:border-[#262626]" />
          ))}
        </div>
      ) : null}

      {/* Search + Filters bar */}
      <div className="bg-white dark:bg-[#171717] rounded-xl border border-gray-200 dark:border-[#262626] p-3 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order number, customer, merchant, outlet…" className="w-full pl-9 pr-9 py-2.5 text-sm bg-gray-50 dark:bg-[#0a0a0a] border border-gray-200 dark:border-[#262626] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#eba236]/20 focus:border-[#eba236] text-gray-900 dark:text-white placeholder:text-gray-400" />
            {q && <button onClick={() => setQ('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-gray-100 dark:hover:bg-[#262626]"><X className="w-4 h-4 text-gray-400" /></button>}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1 p-1 bg-gray-100 dark:bg-[#0a0a0a] rounded-full border border-gray-200 dark:border-[#262626]">
              <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }} className="px-3 py-1.5 rounded-full text-xs font-semibold bg-white dark:bg-[#171717] border border-gray-200 dark:border-[#333] text-gray-700 dark:text-white">
                <option value="-placed_at">Newest first</option>
                <option value="placed_at">Oldest first</option>
                <option value="-total">Highest total</option>
                <option value="total">Lowest total</option>
                <option value="-createdAt">Recently created</option>
              </select>
            </div>
            <span className="px-3 py-2 rounded-lg text-xs font-medium bg-gray-100 dark:bg-[#0a0a0a] border border-gray-200 dark:border-[#262626] text-gray-600 dark:text-[#a1a1aa]">10 / page</span>
            <button onClick={() => setShowFilters((v) => !v)} className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border transition shrink-0 ${activeFilterCount ? 'bg-[#eba236] hover:bg-[#c88a20] text-white border-[#eba236] hover:border-[#c88a20]' : 'bg-white dark:bg-[#171717] text-gray-700 dark:text-[#a1a1aa] border-gray-200 dark:border-[#262626] hover:bg-gray-50 dark:hover:bg-[#262626] hover:text-gray-900 dark:hover:text-white'}`}>
              <SlidersHorizontal className="w-4 h-4" /> Filters {activeFilterCount > 0 && <span className="px-1.5 py-0.5 rounded-full text-xs font-bold bg-white text-[#eba236]">{activeFilterCount}</span>} <ChevronDown className={`w-4 h-4 transition ${showFilters ? 'rotate-180' : ''}`} />
            </button>
            {activeFilterCount > 0 && <button onClick={clearAll} className="text-sm font-medium text-gray-500 dark:text-[#a1a1aa] hover:text-gray-900">Clear all</button>}
          </div>
        </div>

        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-100 dark:border-[#262626] space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
              <FilterPills label="Status" options={STATUS_OPTS} value={statusFilter} onToggle={toggleStatus} />
              <FilterPills label="Payment Status" options={PAYMENT_STATUS_OPTS} value={paymentStatusFilter} onToggle={togglePaymentStatus} />
              <FilterPills label="Fulfillment" options={FULFILLMENT_OPTS} value={fulfillmentFilter} onToggle={toggleFulfillment} />
              <FilterPills label="Delivery Status" options={DELIVERY_STATUS_OPTS} value={deliveryStatusFilter} onToggle={toggleDeliveryStatus} />
            </div>
            <div className="flex justify-end"><button onClick={() => setShowFilters(false)} className="text-xs font-semibold text-[#eba236]">Done</button></div>
          </div>
        )}

        {activeFilterCount > 0 && !showFilters && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {debouncedQ && <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#eba236]/10 dark:bg-[#eba236]/15 text-[#8a5f17] dark:text-[#eba236] rounded-full text-xs font-medium border border-[#eba236]/30 dark:border-[#eba236]/30">Search: “{debouncedQ}” <button onClick={() => setQ('')}><X className="w-3 h-3" /></button></span>}
            {statusFilter.map((v) => <span key={v} className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 dark:bg-[#262626] text-gray-700 dark:text-[#a1a1aa] rounded-full text-xs font-medium">status:{v} <button onClick={() => toggleStatus(v)}><X className="w-3 h-3" /></button></span>)}
            {paymentStatusFilter.map((v) => <span key={v} className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 dark:bg-[#262626] text-gray-700 dark:text-[#a1a1aa] rounded-full text-xs font-medium">payment:{v} <button onClick={() => togglePaymentStatus(v)}><X className="w-3 h-3" /></button></span>)}
            {fulfillmentFilter.map((v) => <span key={v} className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 dark:bg-[#262626] text-gray-700 dark:text-[#a1a1aa] rounded-full text-xs font-medium">fulfillment:{v} <button onClick={() => toggleFulfillment(v)}><X className="w-3 h-3" /></button></span>)}
            {deliveryStatusFilter.map((v) => <span key={v} className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 dark:bg-[#262626] text-gray-700 dark:text-[#a1a1aa] rounded-full text-xs font-medium">delivery:{v} <button onClick={() => toggleDeliveryStatus(v)}><X className="w-3 h-3" /></button></span>)}
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-[#171717] rounded-xl border border-gray-200 dark:border-[#262626] shadow-sm overflow-hidden">
        {error && (
          <div className="flex flex-col items-center justify-center py-16 px-6">
            <div className="h-14 w-14 bg-red-50 dark:bg-red-900/20 rounded-full flex items-center justify-center mb-4"><AlertCircle className="h-7 w-7 text-red-500" /></div>
            <h3 className="font-semibold text-gray-900 dark:text-white">Failed to load orders</h3>
            <p className="text-sm text-gray-500 mt-1 mb-4">{error}</p>
            <button onClick={handleHardRefresh} className="inline-flex items-center px-4 py-2 bg-[#eba236] text-white rounded-lg text-sm font-medium"><RefreshCw className="h-4 w-4 mr-2" />Retry</button>
          </div>
        )}
        {showTableSkeleton ? (
          <div className="p-4 space-y-3 animate-pulse">
            {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-16 bg-gray-100 dark:bg-[#0a0a0a] rounded-lg" />)}
          </div>
        ) : !error && docs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <div className="h-16 w-16 bg-[#eba236]/10 dark:bg-[#eba236]/15 rounded-2xl flex items-center justify-center mb-4"><ShoppingBag className="w-8 h-8 text-[#eba236]" /></div>
            <h3 className="font-semibold text-gray-900 dark:text-white">No orders found</h3>
            <p className="text-sm text-gray-500 dark:text-[#a1a1aa] mt-1 max-w-md">Try adjusting search or filters. Orders appear here once customers place them through the mobile app.</p>
          </div>
        ) : !error && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-[#0a0a0a] text-xs text-gray-500 dark:text-[#a1a1aa] border-b border-gray-200 dark:border-[#262626]">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium">Order</th>
                    <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">Customer</th>
                    <th className="text-left px-4 py-3 font-medium">Fulfillment</th>
                    <th className="text-left px-4 py-3 font-medium">Payment Method</th>
                    <th className="text-left px-4 py-3 font-medium">Payment Status</th>
                    <th className="text-left px-4 py-3 font-medium">Status</th>
                    <th className="text-left px-4 py-3 font-medium">Delivery</th>
                    <th className="text-right px-4 py-3 font-medium">Total</th>
                    <th className="text-right px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-[#262626]">
                  {docs.map((o) => {
                    const fulfillment = o.fulfillment_type || o.fulfillmentType || 'delivery'
                    const placed = (o as any).placed_at || (o as any).placedAt || o.createdAt
                    const total = o.total ?? 0
                    const customerName = o.customer?.user ? `${o.customer.user.firstName} ${o.customer.user.lastName}`.trim() : o.customer?.email || 'Guest'
                    const customerEmail = o.customer?.email || '—'
                    const merchantName = o.merchant?.outletName || '—'
                    const merchantVendor = o.merchant?.vendor?.businessName || ''
                    const merchantLogo = o.merchant?.vendor?.logo?.url || null
                    const deliveryStatus = o.lalamove?.status || 'none'
                    const awaitingAcceptance = ringingOrderIds.includes(String(o.id))
                    return (
                      <tr
                        key={String(o.id)}
                        className={`transition ${awaitingAcceptance ? 'order-awaiting-acceptance' : 'hover:bg-gray-50 dark:hover:bg-[#0a0a0a]/50'}`}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3 min-w-[180px]">
                            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#eba236] to-[#c88a20] text-white flex items-center justify-center text-xs font-bold shrink-0">
                              {merchantLogo ? <img src={merchantLogo} alt={merchantVendor || merchantName} className="h-9 w-9 rounded-xl object-cover" /> : initials(merchantVendor || merchantName)}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-gray-900 dark:text-white truncate max-w-[160px]">{orderNumber(o)}</div>
                              <div className="text-xs text-gray-500 dark:text-[#a1a1aa] flex items-center gap-1 truncate max-w-[160px]"><Building className="w-3 h-3" /> {merchantName}</div>
                              <div className="text-[11px] text-gray-400 flex items-center gap-1 mt-0.5"><CalendarDays className="w-3 h-3" /> {fmtDate(placed)}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 hidden lg:table-cell">
                          <div className="text-sm font-medium text-gray-900 dark:text-white truncate max-w-[160px]">{customerName}</div>
                          <div className="text-xs text-gray-500 dark:text-[#a1a1aa] flex items-center gap-1 truncate max-w-[160px]"><Mail className="w-3 h-3 text-gray-400" /> {customerEmail}</div>
                          {(o.customer as any)?.phone && <div className="text-xs text-gray-500 flex items-center gap-1"><Phone className="w-3 h-3" /> {(o.customer as any).phone}</div>}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border capitalize ${fulfillmentBadge(fulfillment)}`}>
                            {fulfillment === 'delivery' ? <Truck className="w-3 h-3" /> : <Package className="w-3 h-3" />}
                            {fulfillment}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${paymentBadge(o.payment_method)}`}>
                            <CreditCard className="w-3 h-3" /> {o.payment_method || 'unknown'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${paymentStatusBadge(o.payment_status)}`}>
                            {paymentStatusLabel(o.payment_status)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border capitalize ${statusBadge(o.status)}`}>
                            {o.status === 'delivered' ? <CheckCircle className="w-3 h-3" /> : o.status === 'cancelled' ? <XCircle className="w-3 h-3" /> : o.status === 'pending' ? <Clock className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
                            {o.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border capitalize ${deliveryBadge(deliveryStatus)}`}>
                            <Truck className="w-3 h-3" /> {deliveryStatus.replace(/_/g, ' ')}
                          </span>
                          {o.lalamove?.trackingLink && (
                            <Link
                              href={`/orders/${o.id}/track?from=orders`}
                              className="block w-fit text-[11px] text-[#eba236] hover:text-[#c88a20] mt-1"
                            >
                              Track
                            </Link>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="font-bold text-gray-900 dark:text-white">{fmtCurrency(total)}</div>
                          <div className="text-xs text-gray-500 dark:text-[#a1a1aa]">sub {fmtCurrency(o.subtotal || 0)}</div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Link href={`/orders/${o.id}`} className="h-7 w-7 inline-flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-[#262626] text-gray-500 dark:text-[#a1a1aa] hover:text-gray-900 dark:hover:text-white" title="View"><Eye className="w-4 h-4" /></Link>
                            <Link href={`/orders/${o.id}/edit`} className="h-7 w-7 inline-flex items-center justify-center rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 text-gray-500 dark:text-[#a1a1aa] hover:text-blue-600 dark:hover:text-blue-400" title="Edit"><Pencil className="w-4 h-4" /></Link>
                            <button
                              type="button"
                              onClick={() => {
                                setStatusEditing(o)
                                setStatusDraft(o.status)
                                setPaymentStatusDraft(o.payment_status || 'unpaid')
                                setStatusError(null)
                              }}
                              className="h-7 w-7 inline-flex items-center justify-center rounded-lg hover:bg-amber-50 dark:hover:bg-amber-900/20 text-gray-500 dark:text-[#a1a1aa] hover:text-amber-600 dark:hover:text-amber-400"
                              title="Change status"
                              aria-label={`Change status for ${orderNumber(o)}`}
                            >
                              <ArrowRightLeft className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => { setDeleting(o); setDeleteError(null) }}
                              className="h-7 w-7 inline-flex items-center justify-center rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-500 dark:text-[#a1a1aa] hover:text-red-600 dark:hover:text-red-400"
                              title="Delete"
                              aria-label={`Delete ${orderNumber(o)}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination — fixed 10 per page, always visible when data exists */}
            {pagination && pagination.totalDocs > 0 && !loading && (
              <div className="px-4 py-3 border-t border-gray-200 dark:border-[#262626] flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
                <div className="text-gray-600 dark:text-[#a1a1aa]">Page {pagination.page} of {pagination.totalPages} • {pagination.totalDocs} orders • 10 per page</div>
                <div className="flex items-center gap-1">
                  <button disabled={loading || !pagination.hasPrevPage} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#0a0a0a] disabled:opacity-50 text-sm">Prev</button>
                  {Array.from({ length: Math.min(5, pagination.totalPages) }).map((_, i) => {
                    const n = Math.max(1, Math.min(pagination.totalPages - 4, pagination.page - 2)) + i
                    if (n > pagination.totalPages) return null
                    return <button key={n} onClick={() => setPage(n)} className={`h-8 w-8 rounded-lg text-sm font-medium border ${n === pagination.page ? 'bg-[#eba236] text-white border-[#eba236]' : 'bg-white dark:bg-[#0a0a0a] border-gray-200 dark:border-[#262626] text-gray-700 dark:text-white'}`}>{n}</button>
                  })}
                  <button disabled={loading || !pagination.hasNextPage} onClick={() => setPage((p) => p + 1)} className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#0a0a0a] disabled:opacity-50 text-sm">Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Delete confirmation */}
      {deleting && typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => { if (!isDeleting) setDeleting(null) }}>
            <div
              className="relative bg-white dark:bg-[#171717] rounded-2xl shadow-2xl border border-gray-200 dark:border-[#262626] w-full max-w-md p-6 animate-in fade-in zoom-in-95"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="h-12 w-12 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center mb-4"><Trash2 className="w-6 h-6 text-red-600" /></div>
              <h3 className="font-bold text-gray-900 dark:text-white">Delete order?</h3>
              <p className="text-sm text-gray-600 dark:text-[#a1a1aa] mt-1">
                This will permanently delete order <span className="font-semibold text-gray-900 dark:text-white">{orderNumber(deleting)}</span> ({deleting.status}) and its related records, including eligible transactions. This action cannot be undone.
              </p>
              {deleteError && <p className="text-sm text-red-600 dark:text-red-400 mt-3">{deleteError}</p>}
              <div className="flex gap-2 mt-6">
                <button onClick={() => setDeleting(null)} disabled={isDeleting} className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-[#262626] text-sm font-medium bg-white dark:bg-[#171717] hover:bg-gray-50 dark:hover:bg-[#262626] disabled:opacity-50 disabled:cursor-not-allowed">Keep order</button>
                <button onClick={handleDelete} disabled={isDeleting} className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed">
                  {isDeleting && <RefreshCw className="w-4 h-4 animate-spin" />}
                  {isDeleting ? 'Deleting…' : 'Delete order'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {statusEditing && typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() => { if (!isSavingStatus) setStatusEditing(null) }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="change-order-status-title"
              className="w-full max-w-md rounded-2xl bg-white dark:bg-[#171717] border border-gray-200 dark:border-[#262626] p-6 shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <h2 id="change-order-status-title" className="text-lg font-bold text-gray-900 dark:text-white">
                Change order status
              </h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-[#a1a1aa]">
                {orderNumber(statusEditing)} · Order: {statusEditing.status.replace(/_/g, ' ')} · Payment: {paymentStatusLabel(statusEditing.payment_status)}
              </p>
              <label htmlFor="quick-order-status" className="mt-5 block text-xs font-medium text-gray-700 dark:text-[#a1a1aa]">
                New status
              </label>
              <select
                id="quick-order-status"
                value={statusDraft}
                onChange={(event) => setStatusDraft(event.target.value)}
                disabled={isSavingStatus}
                className="mt-1 w-full rounded-lg border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#0a0a0a] px-3 py-2.5 text-sm text-gray-900 dark:text-white"
              >
                {STATUS_OPTS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <label htmlFor="quick-order-payment-status" className="mt-4 block text-xs font-medium text-gray-700 dark:text-[#a1a1aa]">
                New payment status
              </label>
              <select
                id="quick-order-payment-status"
                value={paymentStatusDraft}
                onChange={(event) => setPaymentStatusDraft(event.target.value)}
                disabled={isSavingStatus}
                className="mt-1 w-full rounded-lg border border-gray-200 dark:border-[#262626] bg-white dark:bg-[#0a0a0a] px-3 py-2.5 text-sm text-gray-900 dark:text-white"
              >
                {paymentStatusDraft === 'unpaid' && (
                  <option value="unpaid" disabled>Unpaid (no transaction)</option>
                )}
                {PAYMENT_STATUS_OPTS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <p className="mt-2 text-xs text-gray-500 dark:text-[#a1a1aa]">
                This changes the linked payment record only; it does not collect or return money.
              </p>
              {statusError && (
                <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">{statusError}</p>
              )}
              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStatusEditing(null)}
                  disabled={isSavingStatus}
                  className="rounded-lg border border-gray-200 dark:border-[#262626] px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-[#262626] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => { void handleStatusSave() }}
                  disabled={
                    isSavingStatus ||
                    (statusDraft === statusEditing.status && paymentStatusDraft === statusEditing.payment_status)
                  }
                  className="inline-flex items-center gap-2 rounded-lg bg-[#eba236] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c88a20] disabled:opacity-50"
                >
                  {isSavingStatus && <RefreshCw className="h-4 w-4 animate-spin" />}
                  {isSavingStatus ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </section>
          </div>,
          document.body
        )}

      {/* toast */}
      {actionError && (
        <div className="fixed bottom-4 right-4 z-50 bg-white dark:bg-[#171717] border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-xl shadow-lg flex items-center gap-2 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" /> {actionError} <button onClick={() => setActionError(null)} className="ml-2 p-1 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"><X className="w-3 h-3" /></button>
        </div>
      )}
    </div>
  )
}
