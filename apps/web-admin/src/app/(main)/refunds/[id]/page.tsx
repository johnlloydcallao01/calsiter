'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { QUERY_KEYS, SHARED_QUERY_DEFAULTS } from '@calsiter/client-services'
import { ClientOnly } from '@/components/ClientOnly'
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  CalendarDays,
  CheckCircle,
  Clock,
  CreditCard,
  FileText,
  Receipt,
  RefreshCw,
} from '@/components/ui/IconWrapper'

type RefundDetails = {
  refund: {
    id: number
    order: number | null
    transaction: number | null
    provider: 'paymongo' | 'wallet' | 'manual'
    payment_method: string
    amount_minor: number
    currency: string
    reason_code: string
    reason_note: string | null
    status: 'processing' | 'unknown' | 'succeeded' | 'failed'
    provider_payment_id: string | null
    provider_refund_id: string | null
    provider_status: string | null
    settlement_method: string | null
    settlement_reference: string | null
    attempt_count: number
    last_attempt_at: string | null
    completed_at: string | null
    last_error_code: string | null
    last_error: string | null
    initiated_by: number | null
    completed_by: number | null
    createdAt: string
    updatedAt: string
  }
  orderDetails: {
    id: number
    status: string
    total: number
    placed_at: string | null
  } | null
  transactionDetails: {
    id: number
    status: string
    transaction_type: string
    amount: number
    currency: string
    payment_method: string | null
  } | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

async function fetchRefundDetails(id: string, signal: AbortSignal): Promise<RefundDetails> {
  const response = await fetch(`/api/refunds/${encodeURIComponent(id)}`, {
    cache: 'no-store',
    signal,
  })
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const message = isRecord(body) && typeof body.error === 'string'
      ? body.error
      : `Request failed (${response.status}).`
    throw new Error(message)
  }
  if (!isRecord(body) || !isRecord(body.refund)) {
    throw new Error('The server returned an invalid refund record.')
  }
  return body as RefundDetails
}

function formatMoney(value: number, currency = 'PHP') {
  if (!Number.isFinite(value)) return '—'
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

function formatMinor(value: number, currency: string) {
  return formatMoney(value / 100, currency)
}

function formatDate(value: string | null | undefined) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-PH', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function providerLabel(provider: RefundDetails['refund']['provider']) {
  if (provider === 'paymongo') return 'PayMongo'
  if (provider === 'wallet') return 'Customer wallet'
  return 'Manual / outside Calsiter'
}

function statusStyle(status: RefundDetails['refund']['status']) {
  if (status === 'succeeded') return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-300'
  if (status === 'failed') return 'border-red-200 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300'
  if (status === 'unknown') return 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300'
  return 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-900/20 dark:text-blue-300'
}

function statusLabel(status: RefundDetails['refund']['status']) {
  if (status === 'unknown') return 'Needs review'
  return status.charAt(0).toUpperCase() + status.slice(1)
}

function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-[#262626] dark:bg-[#171717]">
      <h2 className="border-b border-gray-100 px-4 py-3 text-sm font-semibold text-gray-900 dark:border-[#262626] dark:text-white">
        {title}
      </h2>
      <dl className="divide-y divide-gray-100 dark:divide-[#262626]">{children}</dl>
    </section>
  )
}

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string
  value: ReactNode
  mono?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-3 text-sm">
      <dt className="shrink-0 text-xs font-medium text-gray-500 dark:text-[#a1a1aa]">{label}</dt>
      <dd className={`max-w-[65%] break-words text-right text-gray-900 dark:text-white ${mono ? 'font-mono text-xs' : ''}`}>
        {value ?? '—'}
      </dd>
    </div>
  )
}

function RefundDetailSkeleton() {
  return (
    <div className="space-y-6 px-2.5 py-5">
      <div className="h-5 w-36 animate-pulse rounded bg-gray-200 dark:bg-[#262626]" />
      <div className="h-16 animate-pulse rounded-xl bg-gray-100 dark:bg-[#171717]" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-24 animate-pulse rounded-xl border border-gray-200 bg-gray-100 dark:border-[#262626] dark:bg-[#171717]" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-56 animate-pulse rounded-xl border border-gray-200 bg-gray-100 dark:border-[#262626] dark:bg-[#171717]" />
        ))}
      </div>
    </div>
  )
}

function RefundDetailContent() {
  const params = useParams()
  const rawId = params.id
  const id = Array.isArray(rawId) ? rawId[0] : rawId
  const validId = typeof id === 'string' && /^\d+$/.test(id) && Number(id) > 0
  const query = useQuery({
    queryKey: QUERY_KEYS.adminRefunds(`detail=${id || ''}`),
    queryFn: ({ signal }) => fetchRefundDetails(id as string, signal),
    enabled: validId,
    ...SHARED_QUERY_DEFAULTS,
    staleTime: 10_000,
  })
  const details = query.data
  const refund = details?.refund

  if (!validId || (!refund && (query.isError || !query.isPending))) {
    const message = !validId
      ? 'The refund ID is invalid.'
      : query.error instanceof Error
        ? query.error.message
        : 'Refund record not found.'
    return (
      <div className="space-y-6 px-2.5 py-5">
        <Link href="/refunds" className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 dark:text-[#a1a1aa] dark:hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to refunds
        </Link>
        <div role="alert" className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white px-6 py-16 text-center dark:border-[#262626] dark:bg-[#171717]">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 dark:bg-red-900/20">
            <AlertCircle className="h-7 w-7 text-red-500" />
          </div>
          <h1 className="font-semibold text-gray-900 dark:text-white">Could not load refund</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-[#a1a1aa]">{message}</p>
          {validId && (
            <button
              type="button"
              onClick={() => void query.refetch()}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#eba236] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c88a20]"
            >
              <RefreshCw className="h-4 w-4" /> Try again
            </button>
          )}
        </div>
      </div>
    )
  }

  if (!refund) return <RefundDetailSkeleton />

  const amount = formatMinor(refund.amount_minor, refund.currency)
  const paymentMethod = refund.payment_method.replace(/_/g, ' ')

  return (
    <div className="space-y-6 px-2.5 py-5">
      <Link href="/refunds" className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 dark:text-[#a1a1aa] dark:hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Back to refunds
      </Link>

      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#eba236] to-[#c88a20] text-white">
            <Receipt className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-2xl">
              Refund #{refund.id}
            </h1>
            <p className="text-sm capitalize text-gray-500 dark:text-[#a1a1aa]">
              {providerLabel(refund.provider)} · {paymentMethod}
            </p>
          </div>
        </div>
        <span className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${statusStyle(refund.status)}`}>
          {refund.status === 'succeeded'
            ? <CheckCircle className="h-3.5 w-3.5" />
            : refund.status === 'processing' || refund.status === 'unknown'
              ? <Clock className="h-3.5 w-3.5" />
              : <AlertCircle className="h-3.5 w-3.5" />}
          {statusLabel(refund.status)}
        </span>
      </header>

      {query.isError && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-200">
          <span>Could not refresh this refund: {query.error instanceof Error ? query.error.message : 'Request failed.'}</span>
          <button type="button" onClick={() => void query.refetch()} className="shrink-0 font-semibold underline">Retry</button>
        </div>
      )}

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Refund summary">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-[#262626] dark:bg-[#171717]">
          <p className="text-xs font-medium text-gray-500 dark:text-[#a1a1aa]">Refund amount</p>
          <p className="mt-2 text-lg font-bold text-gray-900 dark:text-white">{amount}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-[#262626] dark:bg-[#171717]">
          <p className="text-xs font-medium text-gray-500 dark:text-[#a1a1aa]">Refund route</p>
          <p className="mt-2 truncate text-sm font-semibold text-gray-900 dark:text-white">{providerLabel(refund.provider)}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-[#262626] dark:bg-[#171717]">
          <p className="text-xs font-medium text-gray-500 dark:text-[#a1a1aa]">Payment method</p>
          <p className="mt-2 flex items-center gap-2 truncate text-sm font-semibold capitalize text-gray-900 dark:text-white">
            {refund.payment_method.toLowerCase() === 'wallet'
              ? <Banknote className="h-4 w-4 shrink-0 text-[#eba236]" />
              : <CreditCard className="h-4 w-4 shrink-0 text-[#eba236]" />}
            {paymentMethod}
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-[#262626] dark:bg-[#171717]">
          <p className="text-xs font-medium text-gray-500 dark:text-[#a1a1aa]">Created</p>
          <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
            <CalendarDays className="h-4 w-4 shrink-0 text-[#eba236]" />
            {formatDate(refund.createdAt)}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <DetailSection title="Refund details">
            <DetailRow label="Refund ID" value={`#${refund.id}`} mono />
            <DetailRow label="Status" value={statusLabel(refund.status)} />
            <DetailRow label="Provider" value={providerLabel(refund.provider)} />
            <DetailRow label="Amount" value={amount} />
            <DetailRow label="Currency" value={refund.currency} />
            <DetailRow label="Reason" value={refund.reason_code.replace(/_/g, ' ')} />
            <DetailRow label="Internal note" value={refund.reason_note || '—'} />
          </DetailSection>

          <DetailSection title="Order">
            <DetailRow
              label="Order"
              value={details.orderDetails
                ? <Link href={`/orders/${details.orderDetails.id}`} className="font-semibold text-[#9a6715] hover:underline dark:text-[#eba236]">#{String(details.orderDetails.id).padStart(5, '0')} · View order</Link>
                : refund.order ? `#${String(refund.order).padStart(5, '0')}` : '—'}
            />
            <DetailRow label="Order status" value={details.orderDetails?.status || '—'} />
            <DetailRow label="Order total" value={details.orderDetails ? formatMoney(details.orderDetails.total) : '—'} />
            <DetailRow label="Placed" value={formatDate(details.orderDetails?.placed_at)} />
          </DetailSection>
        </div>

        <div className="space-y-5">
          <DetailSection title="Payment transaction">
            <DetailRow label="Transaction ID" value={details.transactionDetails ? `#${details.transactionDetails.id}` : refund.transaction ? `#${refund.transaction}` : '—'} mono />
            <DetailRow label="Payment status" value={details.transactionDetails?.status || '—'} />
            <DetailRow label="Transaction type" value={details.transactionDetails?.transaction_type.replace(/_/g, ' ') || '—'} />
            <DetailRow
              label="Captured amount"
              value={details.transactionDetails
                ? formatMoney(details.transactionDetails.amount, details.transactionDetails.currency)
                : '—'}
            />
            <DetailRow label="Payment method" value={details.transactionDetails?.payment_method?.replace(/_/g, ' ') || paymentMethod} />
          </DetailSection>

          <DetailSection title="Provider and settlement">
            <DetailRow label="Provider status" value={refund.provider_status?.replace(/_/g, ' ') || '—'} />
            <DetailRow label="Provider payment ID" value={refund.provider_payment_id || '—'} mono />
            <DetailRow label="Provider refund ID" value={refund.provider_refund_id || '—'} mono />
            <DetailRow label="Settlement method" value={refund.settlement_method || '—'} />
            <DetailRow label="Settlement reference" value={refund.settlement_reference || '—'} mono />
            <DetailRow label="Attempts" value={String(refund.attempt_count)} />
            <DetailRow label="Last attempt" value={formatDate(refund.last_attempt_at)} />
            {refund.last_error && <DetailRow label="Last error" value={refund.last_error} />}
            {refund.last_error_code && <DetailRow label="Error code" value={refund.last_error_code} mono />}
          </DetailSection>

          <DetailSection title="Audit trail">
            <DetailRow label="Initiated by admin" value={refund.initiated_by ? `#${refund.initiated_by}` : '—'} mono />
            <DetailRow label="Completed by admin" value={refund.completed_by ? `#${refund.completed_by}` : '—'} mono />
            <DetailRow label="Completed at" value={formatDate(refund.completed_at)} />
            <DetailRow label="Created at" value={formatDate(refund.createdAt)} />
            <DetailRow label="Last updated" value={formatDate(refund.updatedAt)} />
          </DetailSection>
        </div>
      </div>
    </div>
  )
}

export default function RefundDetailPage() {
  return (
    <ClientOnly fallback={<RefundDetailSkeleton />}>
      <RefundDetailContent />
    </ClientOnly>
  )
}
