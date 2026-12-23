'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { QUERY_KEYS, SHARED_QUERY_DEFAULTS } from '@calsiter/client-services'
import type { ReactNode } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Banknote,
  Check,
  CheckCircle,
  ChevronRight,
  Clock,
  CreditCard,
  Eye,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Trash2,
  X,
} from '@/components/ui/IconWrapper'

type Pagination = {
  page: number
  limit: number
  totalDocs: number
  totalPages: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

type RelationshipSummary = {
  id: number | null
  status?: string
  total?: number
  placed_at?: string | null
  merchant?: { id: number | null; outletName?: string } | number | null
  amount?: number
  currency?: string
  payment_method?: string | null
}

type RefundRecord = {
  id: number
  order: RelationshipSummary | number | null
  transaction: RelationshipSummary | number | null
  provider: 'paymongo' | 'wallet' | 'manual'
  payment_method: string
  amount_minor: number
  currency: string
  status: 'processing' | 'unknown' | 'succeeded' | 'failed'
  reason_note: string | null
  provider_refund_id: string | null
  provider_status: string | null
  settlement_method: string | null
  settlement_reference: string | null
  last_error: string | null
  last_error_code: string | null
  createdAt: string
  completed_at: string | null
}

export type RefundListResponse = {
  docs: RefundRecord[]
  pagination: Pagination
}

type EligibleOrder = {
  orderId: number
  orderNumber: string
  orderStatus: string
  total: number
  placedAt: string | null
  merchant: { id: number | null; outletName?: string } | null
  transactionId: number
  paymentMethod: string
  amountMinor: number
  remainingAmountMinor: number
  manualOnly: boolean
  currency: string
  previousFailedRefunds: number
}

type EligibleListResponse = {
  docs: EligibleOrder[]
  pagination: Pagination
}

type PageResponse = RefundListResponse | EligibleListResponse

const REFUND_PAGE_SIZE = 20
const ELIGIBLE_ORDER_SELECT_PAGE_SIZE = 100
export const DEFAULT_REFUND_QUERY = `page=1&limit=${REFUND_PAGE_SIZE}`
const cardClass = 'rounded-xl border border-gray-200 bg-white shadow-sm dark:border-[#262626] dark:bg-[#171717]'
const inputClass = 'w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-[#eba236] focus:ring-2 focus:ring-[#eba236]/20 dark:border-[#262626] dark:bg-[#0a0a0a] dark:text-white'
const secondaryButtonClass = 'inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#333] dark:bg-[#171717] dark:text-gray-200 dark:hover:bg-[#262626]'
const primaryButtonClass = 'inline-flex items-center justify-center gap-2 rounded-lg bg-[#eba236] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c88a20] disabled:cursor-not-allowed disabled:opacity-50'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: 'no-store' })
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const message = isRecord(body) && typeof body.error === 'string'
      ? body.error
      : `Request failed (${response.status}).`
    throw new Error(message)
  }
  if (!isRecord(body)) throw new Error('The server returned an invalid response.')
  return body as T
}

function formatMoney(amount: number, currency = 'PHP') {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0)
}

function formatMinor(amountMinor: number, currency = 'PHP') {
  return formatMoney(amountMinor / 100, currency)
}

function parsePesoToMinor(value: string): number | null {
  const normalized = value.trim()
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null
  const [wholeText, fractionText = ''] = normalized.split('.')
  const whole = Number(wholeText)
  const fraction = Number(fractionText.padEnd(2, '0'))
  const amount = whole * 100 + fraction
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null
}

function formatDate(value: string | null | undefined) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString('en-PH', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
}

function buildRefundQuery(
  tab: 'history' | 'eligible',
  page: number,
  statusFilter: string,
  orderId: string,
  limit = REFUND_PAGE_SIZE,
) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) })
  if (tab === 'eligible') {
    query.set('view', 'eligible')
  } else {
    if (statusFilter) query.set('status', statusFilter)
    if (/^\d+$/.test(orderId) && Number(orderId) > 0) query.set('orderId', orderId)
  }
  return query.toString()
}

async function fetchRefundPage(
  query: string,
  signal: AbortSignal,
  forceRefresh: boolean,
): Promise<PageResponse> {
  const response = await requestJson<PageResponse>(
    `/api/refunds?${query}${forceRefresh ? '&refresh=true' : ''}`,
    { signal },
  )
  if (!Array.isArray(response.docs) || !isRecord(response.pagination)) {
    throw new Error('The server returned an invalid refund list.')
  }
  return response
}

function relation(value: RelationshipSummary | number | null | undefined): RelationshipSummary | null {
  if (typeof value === 'number') return { id: value }
  return value && typeof value === 'object' ? value : null
}

function orderLabel(value: RelationshipSummary | number | null | undefined) {
  const id = typeof value === 'number' ? value : value?.id
  return id === null || id === undefined ? 'Order' : `#${String(id).padStart(5, '0')}`
}

function providerLabel(provider: RefundRecord['provider']) {
  if (provider === 'paymongo') return 'PayMongo'
  if (provider === 'wallet') return 'Calsiter wallet'
  return 'Manual'
}

function paymentLabel(method: string | null | undefined) {
  if (!method) return 'Unknown payment method'
  return method.replace(/[_-]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function statusStyle(status: RefundRecord['status']) {
  if (status === 'succeeded') return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-300'
  if (status === 'failed') return 'border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300'
  if (status === 'unknown') return 'border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-800 dark:bg-orange-900/20 dark:text-orange-300'
  return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300'
}

function StatusBadge({ status }: { status: RefundRecord['status'] }) {
  const label = status === 'succeeded'
    ? 'Refunded'
    : status === 'processing'
      ? 'Processing'
      : status === 'unknown'
        ? 'Needs review'
        : 'Failed'
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${statusStyle(status)}`}>{label}</span>
}

function SummaryCard({ label, value, icon }: { label: string; value: string; icon: ReactNode }) {
  return (
    <div className={`${cardClass} flex items-center justify-between gap-3 p-4`}>
      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-500 dark:text-[#a1a1aa]">{label}</p>
        <p className="mt-1 truncate text-xl font-bold text-gray-900 dark:text-white">{value}</p>
      </div>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eba236] text-white">{icon}</span>
    </div>
  )
}

function PaginationControls({
  pagination,
  onPageChange,
}: {
  pagination: Pagination | null
  onPageChange: (page: number) => void
}) {
  if (!pagination || pagination.totalPages < 2) return null
  return (
    <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-3 text-sm dark:border-[#262626] sm:flex-row sm:items-center sm:justify-between">
      <p className="text-gray-500 dark:text-[#a1a1aa]">
        Page {pagination.page} of {pagination.totalPages} · {pagination.totalDocs} records
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onPageChange(pagination.page - 1)}
          disabled={!pagination.hasPrevPage}
          className={secondaryButtonClass}
        >
          <ArrowLeft className="h-4 w-4" /> Previous
        </button>
        <button
          type="button"
          onClick={() => onPageChange(pagination.page + 1)}
          disabled={!pagination.hasNextPage}
          className={secondaryButtonClass}
        >
          Next <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

export function RefundsSkeleton() {
  return (
    <div className="space-y-5 px-2.5 py-5 sm:space-y-6">
      <div className="h-8 w-40 animate-pulse rounded bg-gray-200 dark:bg-[#262626]" />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-24 animate-pulse rounded-xl border border-gray-200 bg-gray-100 dark:border-[#262626] dark:bg-[#171717]" />
        ))}
      </div>
      <div className="space-y-3 rounded-xl border border-gray-200 p-4 dark:border-[#262626]">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="h-14 animate-pulse rounded-lg bg-gray-100 dark:bg-[#0a0a0a]" />
        ))}
      </div>
    </div>
  )
}

export function RefundsContent() {
  const [tab, setTab] = useState<'history' | 'eligible'>('history')
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState('')
  const [orderFilter, setOrderFilter] = useState('')
  const [debouncedOrderFilter, setDebouncedOrderFilter] = useState('')
  const [hardRefreshing, setHardRefreshing] = useState(false)
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyRefundId, setBusyRefundId] = useState<number | null>(null)
  const [selectedOrder, setSelectedOrder] = useState<EligibleOrder | null>(null)
  const [refundMode, setRefundMode] = useState<'automatic' | 'manual'>('automatic')
  const [amountInput, setAmountInput] = useState('')
  const [settlementMethod, setSettlementMethod] = useState('')
  const [settlementReference, setSettlementReference] = useState('')
  const [reasonNote, setReasonNote] = useState('')
  const [savingRefund, setSavingRefund] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [eligibleDialogPage, setEligibleDialogPage] = useState(1)
  const [manualToConfirm, setManualToConfirm] = useState<RefundRecord | null>(null)
  const [confirmChecked, setConfirmChecked] = useState(false)
  const [refundToDelete, setRefundToDelete] = useState<RefundRecord | null>(null)
  const [deleteConfirmation, setDeleteConfirmation] = useState('')
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deletingRefund, setDeletingRefund] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedOrderFilter(orderFilter.trim()), 350)
    return () => clearTimeout(timer)
  }, [orderFilter])

  const queryClient = useQueryClient()
  const forceRefreshRef = useRef(false)
  const queryParams = useMemo(
    () => buildRefundQuery(tab, page, statusFilter, debouncedOrderFilter),
    [debouncedOrderFilter, page, statusFilter, tab],
  )
  const refundQuery = useQuery({
    queryKey: QUERY_KEYS.adminRefunds(queryParams),
    queryFn: ({ signal }) => fetchRefundPage(queryParams, signal, forceRefreshRef.current),
    placeholderData: (previousData, previousQuery) => {
      const previousParams = typeof previousQuery?.queryKey[2] === 'string'
        ? new URLSearchParams(previousQuery.queryKey[2])
        : null
      const previousTab = previousParams?.get('view') === 'eligible' ? 'eligible' : 'history'
      return previousTab === tab ? previousData : undefined
    },
    ...SHARED_QUERY_DEFAULTS,
    staleTime: 10_000,
  })
  const eligibleDialogQueryParams = useMemo(
    () => buildRefundQuery('eligible', eligibleDialogPage, '', '', ELIGIBLE_ORDER_SELECT_PAGE_SIZE),
    [eligibleDialogPage],
  )
  const eligibleDialogQuery = useQuery({
    queryKey: QUERY_KEYS.adminRefunds(eligibleDialogQueryParams),
    queryFn: ({ signal }) => fetchRefundPage(
      eligibleDialogQueryParams,
      signal,
      forceRefreshRef.current,
    ),
    enabled: createDialogOpen,
    ...SHARED_QUERY_DEFAULTS,
    staleTime: 10_000,
  })

  const historyQueryParams = buildRefundQuery('history', page, statusFilter, debouncedOrderFilter)
  const history = tab === 'history' && refundQuery.data
    ? refundQuery.data as RefundListResponse
    : queryClient.getQueryData<RefundListResponse>(QUERY_KEYS.adminRefunds(historyQueryParams)) ?? null
  const eligible = tab === 'eligible' && refundQuery.data
    ? refundQuery.data as EligibleListResponse
    : null
  const eligibleDialogData = eligibleDialogQuery.data as EligibleListResponse | undefined
  const eligibleDialogOrders = eligibleDialogData?.docs ?? []
  const dialogOrders = selectedOrder && !eligibleDialogOrders.some(
    (order) => order.transactionId === selectedOrder.transactionId,
  )
    ? [selectedOrder, ...eligibleDialogOrders]
    : eligibleDialogOrders
  const loading = refundQuery.isPending || (refundQuery.isFetching && !refundQuery.data)
  const loadError = refundQuery.isError
    ? refundQuery.error instanceof Error ? refundQuery.error.message : 'Failed to load refunds.'
    : null

  const historyDocs = history?.docs ?? []
  const eligibleDocs = eligible?.docs ?? []
  const pagination = tab === 'history' ? history?.pagination ?? null : eligible?.pagination ?? null
  const amountInputMinor = useMemo(() => parsePesoToMinor(amountInput), [amountInput])
  const pageRefundedAmount = historyDocs
    .filter((refund) => refund.status === 'succeeded')
    .reduce((sum, refund) => sum + refund.amount_minor, 0)
  const processingCount = historyDocs.filter((refund) => refund.status === 'processing' || refund.status === 'unknown').length
  const completedCount = historyDocs.filter((refund) => refund.status === 'succeeded').length

  const notifySuccess = (message: string, refetchActive = true) => {
    setActionMessage(message)
    setActionError(null)
    void queryClient.invalidateQueries({
      queryKey: ['admin', 'refunds'],
      refetchType: refetchActive ? 'active' : 'none',
    })
  }

  const refreshRefunds = async () => {
    if (hardRefreshing) return
    forceRefreshRef.current = true
    setHardRefreshing(true)
    try {
      await refundQuery.refetch({ cancelRefetch: true })
    } finally {
      forceRefreshRef.current = false
      setHardRefreshing(false)
    }
  }

  const refreshEligibleOrders = async () => {
    forceRefreshRef.current = true
    try {
      await eligibleDialogQuery.refetch({ cancelRefetch: true })
    } finally {
      forceRefreshRef.current = false
    }
  }

  const resetRefundForm = () => {
    setSelectedOrder(null)
    setRefundMode('automatic')
    setAmountInput('')
    setSettlementMethod('')
    setSettlementReference('')
    setReasonNote('')
    setFormError(null)
  }

  const openCreateDialog = () => {
    resetRefundForm()
    setEligibleDialogPage(1)
    setCreateDialogOpen(true)
  }

  const openCreateRefund = (order: EligibleOrder, keepEligiblePage = false) => {
    setCreateDialogOpen(true)
    if (!keepEligiblePage) setEligibleDialogPage(1)
    setSelectedOrder(order)
    setRefundMode(order.manualOnly ? 'manual' : 'automatic')
    setAmountInput((order.remainingAmountMinor / 100).toFixed(2))
    setSettlementMethod('')
    setSettlementReference('')
    setReasonNote('')
    setFormError(null)
  }

  const submitRefund = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedOrder || savingRefund) return
    if (refundMode === 'manual') {
      if (!amountInputMinor) {
        setFormError('Enter a valid refund amount greater than zero, with up to two decimal places.')
        return
      }
      if (amountInputMinor > selectedOrder.remainingAmountMinor) {
        setFormError(`The refund cannot exceed ${formatMinor(selectedOrder.remainingAmountMinor)} remaining.`)
        return
      }
      if (!settlementMethod.trim()) {
        setFormError('Enter how the customer was refunded, such as bank transfer.')
        return
      }
    }

    setSavingRefund(true)
    setFormError(null)
    try {
      const body = refundMode === 'manual'
        ? {
            transactionId: selectedOrder.transactionId,
            provider: 'manual',
            amountMinor: amountInputMinor,
            settlementMethod: settlementMethod.trim(),
            settlementReference: settlementReference.trim() || undefined,
            reasonNote: reasonNote.trim() || undefined,
          }
        : {
            transactionId: selectedOrder.transactionId,
            reasonNote: reasonNote.trim() || undefined,
          }
      const result = await requestJson<{ refund: RefundRecord }>('/api/refunds', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      setCreateDialogOpen(false)
      setSelectedOrder(null)
      setTab('history')
      setPage(1)
      notifySuccess(refundMode === 'manual'
        ? `Manual refund #${result.refund.id} recorded. Confirm it after the external payment is complete.`
        : `Refund #${result.refund.id} submitted through ${providerLabel(result.refund.provider)}.`, false)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not create the refund.')
    } finally {
      setSavingRefund(false)
    }
  }

  const retryPayMongo = async (refund: RefundRecord) => {
    setBusyRefundId(refund.id)
    setActionError(null)
    setActionMessage(null)
    try {
      await requestJson(`/api/refunds/${refund.id}/retry`, { method: 'POST' })
      notifySuccess(`PayMongo refund #${refund.id} was checked. The latest status is shown below.`)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not reconcile the PayMongo refund.')
    } finally {
      setBusyRefundId(null)
    }
  }

  const confirmManualRefund = async () => {
    if (!manualToConfirm || !confirmChecked || busyRefundId !== null) return
    setBusyRefundId(manualToConfirm.id)
    setActionError(null)
    setActionMessage(null)
    try {
      const result = await requestJson<{ paymentFullyRefunded: boolean }>(
        `/api/refunds/${manualToConfirm.id}/complete-manual`,
        { method: 'POST' },
      )
      setManualToConfirm(null)
      setConfirmChecked(false)
      notifySuccess(result.paymentFullyRefunded
        ? `Refund #${manualToConfirm.id} confirmed. The order payment is now fully refunded.`
        : `Refund #${manualToConfirm.id} confirmed. The remaining balance is still refundable.`)
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not confirm the manual refund.')
    } finally {
      setBusyRefundId(null)
    }
  }

  const deleteRefundRecord = async () => {
    if (!refundToDelete || deleteConfirmation !== 'DELETE' || deletingRefund) return
    setDeletingRefund(true)
    setDeleteError(null)
    try {
      const result = await requestJson<{ deleted: boolean; paymentRestored: boolean }>(`/api/refunds/${refundToDelete.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: deleteConfirmation }),
      })
      const deletedId = refundToDelete.id
      setRefundToDelete(null)
      setDeleteConfirmation('')
      setDeleteError(null)
      notifySuccess(refundToDelete.provider === 'manual'
        ? `Manual refund record #${deletedId} deleted. Its payment is eligible again${result.paymentRestored ? ' (status restored to paid)' : ''}, but money sent outside the app was not reversed.`
        : `Refund record #${deletedId} deleted. Any successful PayMongo or wallet refund remains marked refunded; no payment was reversed.`)
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Could not delete the refund record.')
    } finally {
      setDeletingRefund(false)
    }
  }

  const closeCreateDialog = () => {
    if (savingRefund) return
    setCreateDialogOpen(false)
    resetRefundForm()
  }

  return (
    <div className="space-y-5 px-2.5 py-5 sm:space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-2xl">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eba236] text-white">
              <Receipt className="h-4 w-4" />
            </span>
            Refunds
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-[#a1a1aa]">
            Review refund history and process refunds for cancelled orders with a confirmed payment.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refreshRefunds()}
            disabled={loading || hardRefreshing}
            className={`${secondaryButtonClass} h-10 w-10 p-0`}
            aria-label="Refresh refunds"
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${loading || hardRefreshing ? 'animate-spin' : ''}`} />
          </button>
          <button type="button" onClick={openCreateDialog} className={primaryButtonClass}>
            <Plus className="h-4 w-4" /> Create refund
          </button>
        </div>
      </header>

      {actionMessage && (
        <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-200">
          <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1">{actionMessage}</span>
          <button type="button" onClick={() => setActionMessage(null)} aria-label="Dismiss message"><X className="h-4 w-4" /></button>
        </div>
      )}
      {actionError && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1">{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} aria-label="Dismiss error"><X className="h-4 w-4" /></button>
        </div>
      )}

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Refund summary">
        <SummaryCard label="Total refund records" value={String(history?.pagination.totalDocs ?? '—')} icon={<Receipt className="h-5 w-5" />} />
        <SummaryCard label="Needs attention on page" value={String(processingCount)} icon={<Clock className="h-5 w-5" />} />
        <SummaryCard label="Completed on page" value={String(completedCount)} icon={<Check className="h-5 w-5" />} />
        <SummaryCard label="Completed amount on page" value={formatMinor(pageRefundedAmount)} icon={<Banknote className="h-5 w-5" />} />
      </section>

      <div className="flex flex-wrap gap-2 border-b border-gray-200 dark:border-[#262626]" role="tablist" aria-label="Refund views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'history'}
          onClick={() => { setTab('history'); setPage(1) }}
          className={`border-b-2 px-3 py-2.5 text-sm font-semibold transition ${tab === 'history' ? 'border-[#eba236] text-[#9a6715] dark:text-[#eba236]' : 'border-transparent text-gray-500 hover:text-gray-900 dark:text-[#a1a1aa] dark:hover:text-white'}`}
        >
          Refund history
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'eligible'}
          onClick={() => { setTab('eligible'); setPage(1) }}
          className={`border-b-2 px-3 py-2.5 text-sm font-semibold transition ${tab === 'eligible' ? 'border-[#eba236] text-[#9a6715] dark:text-[#eba236]' : 'border-transparent text-gray-500 hover:text-gray-900 dark:text-[#a1a1aa] dark:hover:text-white'}`}
        >
          Eligible orders
        </button>
      </div>

      {tab === 'history' ? (
        <section className={`${cardClass} overflow-hidden`}>
          <div className="flex flex-col gap-3 border-b border-gray-100 p-3 dark:border-[#262626] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-col gap-2 sm:flex-row">
              <label className="sr-only" htmlFor="refund-status-filter">Filter by refund status</label>
              <select
                id="refund-status-filter"
                value={statusFilter}
                onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }}
                className={`${inputClass} sm:max-w-48`}
              >
                <option value="">All statuses</option>
                <option value="processing">Processing</option>
                <option value="unknown">Needs review</option>
                <option value="succeeded">Refunded</option>
                <option value="failed">Failed</option>
              </select>
              <div className="relative sm:max-w-64">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <label className="sr-only" htmlFor="refund-order-filter">Find refunds by order ID</label>
                <input
                  id="refund-order-filter"
                  type="number"
                  min="1"
                  step="1"
                  inputMode="numeric"
                  value={orderFilter}
                  onChange={(event) => { setOrderFilter(event.target.value); setPage(1) }}
                  placeholder="Order ID"
                  className={`${inputClass} pl-9`}
                />
              </div>
            </div>
            <span className="text-xs text-gray-500 dark:text-[#a1a1aa]">20 records per page</span>
          </div>

          {loadError && (
            <div role="alert" className="m-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-200">
              <span>{loadError}</span>
              <button type="button" onClick={() => void refreshRefunds()} className="font-semibold underline">Try again</button>
            </div>
          )}
          {loading && !history ? (
            <div className="animate-pulse space-y-3 p-4">
              {Array.from({ length: 5 }).map((_, index) => <div key={index} className="h-14 rounded-lg bg-gray-100 dark:bg-[#0a0a0a]" />)}
            </div>
          ) : historyDocs.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-[#0a0a0a] dark:text-[#a1a1aa]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Order / payment</th>
                    <th className="px-4 py-3 font-semibold">Refund route</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Created</th>
                    <th className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-[#262626]">
                  {historyDocs.map((refund) => {
                    const order = relation(refund.order)
                    const transaction = relation(refund.transaction)
                    return (
                      <tr key={refund.id} className="align-top text-gray-700 dark:text-gray-200">
                        <td className="px-4 py-4">
                          <Link href={`/orders/${order?.id ?? ''}`} className="inline-flex items-center gap-1 font-semibold text-gray-900 hover:text-[#a46f17] dark:text-white dark:hover:text-[#eba236]">
                            {orderLabel(refund.order)} <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                          <p className="mt-1 text-xs text-gray-500 dark:text-[#a1a1aa]">
                            {paymentLabel(transaction?.payment_method || refund.payment_method)}
                            {transaction?.status ? ` · payment ${transaction.status}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-medium text-gray-900 dark:text-white">{providerLabel(refund.provider)}</p>
                          {refund.provider === 'manual' ? (
                            <>
                              <p className="mt-1 text-xs text-gray-500 dark:text-[#a1a1aa]">{refund.settlement_method || 'Settlement method not recorded'}</p>
                              {refund.settlement_reference && <p className="mt-1 break-all text-xs text-gray-500 dark:text-[#a1a1aa]">Ref: {refund.settlement_reference}</p>}
                            </>
                          ) : refund.provider_refund_id ? (
                            <p className="mt-1 break-all text-xs text-gray-500 dark:text-[#a1a1aa]">Ref: {refund.provider_refund_id}</p>
                          ) : null}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 font-semibold text-gray-900 dark:text-white">
                          {formatMinor(refund.amount_minor, refund.currency)}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={refund.status} />
                          {refund.provider_status && <p className="mt-1 text-xs text-gray-500 dark:text-[#a1a1aa]">{refund.provider_status.replace(/_/g, ' ')}</p>}
                          {refund.last_error && <p className="mt-1 max-w-56 text-xs text-red-600 dark:text-red-300">{refund.last_error}</p>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-gray-600 dark:text-[#a1a1aa]">{formatDate(refund.createdAt)}</td>
                        <td className="px-4 py-4 text-right">
                          <div className="inline-flex flex-wrap items-center gap-1">
                            {refund.provider === 'manual' && refund.status === 'processing' ? (
                              <button
                                type="button"
                                onClick={() => { setManualToConfirm(refund); setConfirmChecked(false) }}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                <Check className="h-3.5 w-3.5" /> Mark refunded
                              </button>
                            ) : refund.provider === 'paymongo' && refund.status !== 'succeeded' ? (
                              <button
                                type="button"
                                onClick={() => void retryPayMongo(refund)}
                                disabled={busyRefundId === refund.id}
                                className={secondaryButtonClass}
                              >
                                <RefreshCw className={`h-3.5 w-3.5 ${busyRefundId === refund.id ? 'animate-spin' : ''}`} />
                                Check / retry
                              </button>
                            ) : null}
                            <Link
                              href={`/refunds/${refund.id}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-[#a1a1aa] dark:hover:bg-[#262626] dark:hover:text-white"
                              title="View refund"
                              aria-label={`View refund ${refund.id}`}
                            >
                              <Eye className="h-4 w-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                setRefundToDelete(refund)
                                setDeleteConfirmation('')
                                setDeleteError(null)
                              }}
                              disabled={busyRefundId === refund.id}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-gray-500 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 dark:text-[#a1a1aa] dark:hover:bg-red-900/20 dark:hover:text-red-400"
                              title="Delete refund"
                              aria-label={`Delete refund ${refund.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : !loading && !loadError ? (
            <div className="px-5 py-14 text-center">
              <Receipt className="mx-auto h-9 w-9 text-gray-300 dark:text-gray-600" />
              <h2 className="mt-3 text-sm font-semibold text-gray-900 dark:text-white">No refunds found</h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-[#a1a1aa]">Refund records will appear here after a refund is created.</p>
            </div>
          ) : null}
          <PaginationControls pagination={history?.pagination ?? null} onPageChange={setPage} />
        </section>
      ) : (
        <section className={`${cardClass} overflow-hidden`}>
          <div className="border-b border-gray-100 p-4 dark:border-[#262626]">
            <h2 className="font-semibold text-gray-900 dark:text-white">Cancelled orders with refundable payments</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-[#a1a1aa]">
              Only cancelled orders with a confirmed paid order transaction are listed. Priority-fee payments are excluded.
            </p>
          </div>
          {loadError && (
            <div role="alert" className="m-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-200">
              <span>{loadError}</span>
              <button type="button" onClick={() => void refreshRefunds()} className="font-semibold underline">Try again</button>
            </div>
          )}
          {loading && !eligible ? (
            <div className="animate-pulse space-y-3 p-4">
              {Array.from({ length: 4 }).map((_, index) => <div key={index} className="h-20 rounded-lg bg-gray-100 dark:bg-[#0a0a0a]" />)}
            </div>
          ) : eligibleDocs.length ? (
            <div className="divide-y divide-gray-100 dark:divide-[#262626]">
              {eligibleDocs.map((order) => (
                <article key={order.transactionId} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/orders/${order.orderId}`} className="font-semibold text-gray-900 hover:text-[#a46f17] dark:text-white dark:hover:text-[#eba236]">
                        {order.orderNumber}
                      </Link>
                      <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300">
                        Cancelled
                      </span>
                      {order.manualOnly && (
                        <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:border-blue-800 dark:bg-blue-900/20 dark:text-blue-300">
                          Partial refund · manual only
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-sm text-gray-600 dark:text-[#a1a1aa]">
                      {order.merchant?.outletName || 'Merchant'} · {paymentLabel(order.paymentMethod)}
                    </p>
                    <p className="mt-1 text-xs text-gray-500 dark:text-[#a1a1aa]">
                      Order total {formatMoney(order.total)} · Paid {formatMinor(order.amountMinor)} · {formatDate(order.placedAt)}
                    </p>
                    {order.previousFailedRefunds > 0 && (
                      <p className="mt-1 text-xs text-orange-700 dark:text-orange-300">
                        {order.previousFailedRefunds} previous refund attempt{order.previousFailedRefunds === 1 ? '' : 's'} failed.
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <p className="text-xs text-gray-500 dark:text-[#a1a1aa]">Remaining refundable</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white">{formatMinor(order.remainingAmountMinor, order.currency)}</p>
                    </div>
                    <button type="button" onClick={() => openCreateRefund(order)} className={primaryButtonClass}>
                      <Plus className="h-4 w-4" /> Create
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : !loading && !loadError ? (
            <div className="px-5 py-14 text-center">
              <CheckCircle className="mx-auto h-9 w-9 text-emerald-500" />
              <h2 className="mt-3 text-sm font-semibold text-gray-900 dark:text-white">No eligible orders on this page</h2>
              <p className="mt-1 text-sm text-gray-500 dark:text-[#a1a1aa]">There are no cancelled, paid orders with a remaining refundable balance here.</p>
            </div>
          ) : null}
          <PaginationControls pagination={eligible?.pagination ?? null} onPageChange={setPage} />
        </section>
      )}

      {createDialogOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeCreateDialog()
        }}>
          <section role="dialog" aria-modal="true" aria-labelledby="create-refund-title" className="my-auto max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto rounded-2xl border border-gray-200 bg-white p-5 shadow-xl dark:border-[#333] dark:bg-[#171717] sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="create-refund-title" className="text-lg font-bold text-gray-900 dark:text-white">
                  Create refund{selectedOrder ? ` · ${selectedOrder.orderNumber}` : ''}
                </h2>
                {selectedOrder && (
                  <p className="mt-1 text-sm text-gray-500 dark:text-[#a1a1aa]">
                    Maximum remaining refund: {formatMinor(selectedOrder.remainingAmountMinor, selectedOrder.currency)}
                  </p>
                )}
              </div>
              <button type="button" onClick={closeCreateDialog} disabled={savingRefund} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-[#a1a1aa] dark:hover:bg-[#262626]" aria-label="Close dialog">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5">
              <label htmlFor="eligible-refund-order" className="mb-1.5 block text-sm font-semibold text-gray-800 dark:text-gray-200">
                Eligible order
              </label>
              <select
                id="eligible-refund-order"
                value={selectedOrder ? String(selectedOrder.transactionId) : ''}
                onChange={(event) => {
                  const order = dialogOrders.find((item) => String(item.transactionId) === event.target.value)
                  if (order) openCreateRefund(order, true)
                  else resetRefundForm()
                }}
                disabled={eligibleDialogQuery.isPending && !dialogOrders.length}
                className={inputClass}
              >
                <option value="">
                  {eligibleDialogQuery.isPending && !dialogOrders.length
                    ? 'Loading eligible orders…'
                    : 'Select an eligible order'}
                </option>
                {dialogOrders.map((order) => (
                  <option key={order.transactionId} value={order.transactionId}>
                    {order.orderNumber} · {order.merchant?.outletName || 'Merchant'} · {formatMinor(order.remainingAmountMinor, order.currency)} remaining
                  </option>
                ))}
              </select>
              {eligibleDialogQuery.isError && (
                <div role="alert" className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-200">
                  <span>{eligibleDialogQuery.error instanceof Error ? eligibleDialogQuery.error.message : 'Failed to load eligible orders.'}</span>
                  <button
                    type="button"
                    onClick={() => void refreshEligibleOrders()}
                    disabled={eligibleDialogQuery.isFetching}
                    className="shrink-0 font-semibold underline"
                  >
                    Try again
                  </button>
                </div>
              )}
              {eligibleDialogData?.pagination && (
                <div className="mt-2 flex items-center justify-between gap-2 text-xs text-gray-500 dark:text-[#a1a1aa]">
                  <span>Eligible orders · Page {eligibleDialogData.pagination.page}</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setEligibleDialogPage((current) => Math.max(1, current - 1))}
                      disabled={!eligibleDialogData.pagination.hasPrevPage || eligibleDialogQuery.isFetching}
                      className="font-semibold disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      onClick={() => setEligibleDialogPage((current) => current + 1)}
                      disabled={!eligibleDialogData.pagination.hasNextPage || eligibleDialogQuery.isFetching}
                      className="font-semibold disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
              {!eligibleDialogQuery.isPending && !eligibleDialogQuery.isError && !dialogOrders.length && (
                <p className="mt-2 text-sm text-gray-500 dark:text-[#a1a1aa]">No eligible orders found on this page.</p>
              )}
            </div>

            {selectedOrder ? (
              <>
                <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-200">
                  Original payment: <strong>{paymentLabel(selectedOrder.paymentMethod)}</strong>.
                  {selectedOrder.manualOnly
                    ? ' This payment has a previous partial refund, so only another manual refund is available.'
                    : ' Choose automatic refund processing or record an off-platform manual refund.'}
                </div>

                <form onSubmit={submitRefund} className="mt-5 space-y-4">
              {!selectedOrder.manualOnly && (
                <fieldset>
                  <legend className="mb-2 text-sm font-semibold text-gray-800 dark:text-gray-200">Refund route</legend>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setRefundMode('automatic')}
                      className={`rounded-lg border p-3 text-left transition ${refundMode === 'automatic' ? 'border-[#eba236] bg-[#eba236]/10 ring-1 ring-[#eba236]' : 'border-gray-200 hover:bg-gray-50 dark:border-[#333] dark:hover:bg-[#202020]'}`}
                    >
                      <span className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
                        {selectedOrder.paymentMethod.toLowerCase() === 'wallet'
                          ? <Banknote className="h-4 w-4" />
                          : <CreditCard className="h-4 w-4" />}
                        Automatic full refund
                      </span>
                      <span className="mt-1 block text-xs text-gray-500 dark:text-[#a1a1aa]">
                        {selectedOrder.paymentMethod.toLowerCase() === 'wallet'
                          ? 'Credit the customer’s Calsiter wallet.'
                          : 'Submit the full refund to PayMongo.'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRefundMode('manual')}
                      className={`rounded-lg border p-3 text-left transition ${refundMode === 'manual' ? 'border-[#eba236] bg-[#eba236]/10 ring-1 ring-[#eba236]' : 'border-gray-200 hover:bg-gray-50 dark:border-[#333] dark:hover:bg-[#202020]'}`}
                    >
                      <span className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
                        <Banknote className="h-4 w-4" /> Manual / outside app
                      </span>
                      <span className="mt-1 block text-xs text-gray-500 dark:text-[#a1a1aa]">
                        Record a partial or full refund already sent externally.
                      </span>
                    </button>
                  </div>
                </fieldset>
              )}

              {refundMode === 'automatic' ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                  This submits a full refund of {formatMinor(selectedOrder.amountMinor)} through the original payment route. For wallet payments, it credits the customer’s Calsiter wallet. This action cannot be undone.
                </div>
              ) : (
                <>
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                    Send the money outside Calsiter first. Then record it here and confirm it as refunded. Confirming updates the refund history and transaction status; it does not send money.
                  </div>
                  <div>
                    <label htmlFor="manual-refund-amount" className="mb-1.5 block text-sm font-semibold text-gray-800 dark:text-gray-200">Amount to refund (PHP)</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">₱</span>
                      <input
                        id="manual-refund-amount"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        value={amountInput}
                        onChange={(event) => setAmountInput(event.target.value)}
                        className={`${inputClass} pl-8`}
                        placeholder="0.00"
                        aria-describedby="manual-refund-maximum"
                        required
                      />
                    </div>
                    <p id="manual-refund-maximum" className="mt-1 text-xs text-gray-500 dark:text-[#a1a1aa]">
                      Up to {formatMinor(selectedOrder.remainingAmountMinor)} remaining. Use up to two decimal places.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="manual-refund-method" className="mb-1.5 block text-sm font-semibold text-gray-800 dark:text-gray-200">How was it sent?</label>
                      <input
                        id="manual-refund-method"
                        value={settlementMethod}
                        onChange={(event) => setSettlementMethod(event.target.value)}
                        className={inputClass}
                        placeholder="Bank transfer, cash, GCash…"
                        maxLength={100}
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor="manual-refund-reference" className="mb-1.5 block text-sm font-semibold text-gray-800 dark:text-gray-200">Transfer reference <span className="font-normal text-gray-500">(optional)</span></label>
                      <input
                        id="manual-refund-reference"
                        value={settlementReference}
                        onChange={(event) => setSettlementReference(event.target.value)}
                        className={inputClass}
                        placeholder="Receipt or transaction ID"
                        maxLength={200}
                      />
                    </div>
                  </div>
                </>
              )}
              <div>
                <label htmlFor="refund-reason-note" className="mb-1.5 block text-sm font-semibold text-gray-800 dark:text-gray-200">Internal note <span className="font-normal text-gray-500">(optional)</span></label>
                <textarea
                  id="refund-reason-note"
                  value={reasonNote}
                  onChange={(event) => setReasonNote(event.target.value)}
                  rows={2}
                  maxLength={1000}
                  className={inputClass}
                  placeholder="Add context for the refund history"
                />
              </div>
              {formError && <p role="alert" className="text-sm text-red-600 dark:text-red-300">{formError}</p>}
              <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 dark:border-[#262626] sm:flex-row sm:justify-end">
                <button type="button" onClick={closeCreateDialog} disabled={savingRefund} className={secondaryButtonClass}>Cancel</button>
                <button
                  type="submit"
                  disabled={savingRefund || (refundMode === 'manual' && (
                    !amountInputMinor
                    || amountInputMinor > selectedOrder.remainingAmountMinor
                    || !settlementMethod.trim()
                  ))}
                  className={primaryButtonClass}
                >
                  {savingRefund ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  {savingRefund ? 'Submitting…' : refundMode === 'manual' ? 'Record manual refund' : 'Process full refund'}
                </button>
              </div>
                </form>
              </>
            ) : (
              <div className="mt-5 flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 dark:border-[#262626] sm:flex-row sm:justify-end">
                <button type="button" onClick={closeCreateDialog} className={secondaryButtonClass}>Cancel</button>
              </div>
            )}
          </section>
        </div>
      )}

      {manualToConfirm && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4">
          <section role="alertdialog" aria-modal="true" aria-labelledby="confirm-manual-refund-title" className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-5 shadow-xl dark:border-[#333] dark:bg-[#171717]">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
              <AlertCircle className="h-5 w-5" />
            </div>
            <h2 id="confirm-manual-refund-title" className="mt-3 text-lg font-bold text-gray-900 dark:text-white">Confirm manual refund</h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-[#a1a1aa]">
              This will mark {formatMinor(manualToConfirm.amount_minor, manualToConfirm.currency)} for {orderLabel(manualToConfirm.order)} as refunded. No money is sent by this action.
            </p>
            {manualToConfirm.settlement_method && (
              <p className="mt-2 text-sm text-gray-600 dark:text-[#a1a1aa]">
                Recorded method: <strong className="text-gray-900 dark:text-white">{manualToConfirm.settlement_method}</strong>
                {manualToConfirm.settlement_reference ? ` · ${manualToConfirm.settlement_reference}` : ''}
              </p>
            )}
            <label className="mt-4 flex cursor-pointer items-start gap-2 text-sm text-gray-700 dark:text-gray-200">
              <input
                type="checkbox"
                checked={confirmChecked}
                onChange={(event) => setConfirmChecked(event.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-emerald-600"
              />
              I confirm the money has already been sent to the customer outside Calsiter.
            </label>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => { setManualToConfirm(null); setConfirmChecked(false) }} className={secondaryButtonClass}>Cancel</button>
              <button type="button" onClick={() => void confirmManualRefund()} disabled={!confirmChecked || busyRefundId === manualToConfirm.id} className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50">
                {busyRefundId === manualToConfirm.id ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                Confirm refunded
              </button>
            </div>
          </section>
        </div>
      )}

      {refundToDelete && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4">
          <section role="alertdialog" aria-modal="true" aria-labelledby="delete-refund-title" className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-5 shadow-xl dark:border-red-900 dark:bg-[#171717]">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300">
              <Trash2 className="h-5 w-5" />
            </div>
            <h2 id="delete-refund-title" className="mt-3 text-lg font-bold text-gray-900 dark:text-white">Delete refund record?</h2>
            <p className="mt-2 text-sm text-gray-600 dark:text-[#a1a1aa]">
              {refundToDelete.provider === 'manual'
                ? `Deleting manual refund #${refundToDelete.id} makes the payment eligible again in Calsiter. This does not reverse money sent outside the app, so you could pay the customer twice.`
                : `This permanently removes refund #${refundToDelete.id} from refund history but does not reverse money already returned. A successful PayMongo or wallet refund remains marked refunded.`}
            </p>
            <label htmlFor="delete-refund-confirmation" className="mt-4 block text-sm font-semibold text-gray-800 dark:text-gray-200">
              Type <span className="font-mono">DELETE</span> to continue
            </label>
            <input
              id="delete-refund-confirmation"
              value={deleteConfirmation}
              onChange={(event) => setDeleteConfirmation(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              maxLength={6}
              className={`${inputClass} mt-1.5`}
              aria-describedby="delete-refund-warning"
            />
            <p id="delete-refund-warning" className="mt-2 text-xs text-red-700 dark:text-red-300">
              This action cannot be undone. Confirm the provider/payment status before deleting.
            </p>
            {deleteError && <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">{deleteError}</p>}
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => { setRefundToDelete(null); setDeleteConfirmation(''); setDeleteError(null) }}
                disabled={deletingRefund}
                className={secondaryButtonClass}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void deleteRefundRecord()}
                disabled={deleteConfirmation !== 'DELETE' || deletingRefund}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deletingRefund ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                {deletingRefund ? 'Deleting…' : 'Delete permanently'}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
