'use client'

import { useRouter } from 'next/navigation'
import { useNotifications } from '@/contexts/NotificationsContext'

export function NewOrderNotice() {
  const router = useRouter()
  const notifications = useNotifications()
  const notice = notifications?.activeOrderNotice
  if (!notifications) return null
  if (!notice) return null

  const orderId = notice
  const displayOrderId = /^\d+$/.test(orderId) ? orderId.padStart(5, '0') : orderId
  const dismiss = notifications.hideActiveOrderNotice
  const goToOrdersScreen = () => {
    dismiss()
    router.push('/orders')
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" role="presentation">
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="admin-new-order-title"
        aria-describedby="admin-new-order-description"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-[#171717]"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
          <i className="fa fa-shopping-bag text-xl" aria-hidden="true" />
        </div>
        <h2 id="admin-new-order-title" className="mt-4 text-center text-xl font-bold text-gray-900 dark:text-white">
          New paid order
        </h2>
        <p id="admin-new-order-description" className="mt-2 text-center text-sm text-gray-600 dark:text-gray-300">
          Order #{displayOrderId} is paid and waiting for your acceptance.
        </p>
        <p className="mt-2 text-center text-xs text-gray-500 dark:text-gray-400">
          The sound and order-row alert continue until this order is accepted.
        </p>
        {notifications.activeOrderAlertCount > 1 && (
          <p className="mt-2 text-center text-xs text-gray-500 dark:text-gray-400">
            {notifications.activeOrderAlertCount} orders across your merchants need attention
          </p>
        )}
        {notifications.orderAcknowledgementError && (
          <p role="status" className="mt-3 text-center text-xs text-red-600 dark:text-red-300">
            {notifications.orderAcknowledgementError}
          </p>
        )}
        {notifications.orderStatusError && (
          <p role="status" className="mt-3 text-center text-xs text-amber-700 dark:text-amber-300">
            {notifications.orderStatusError}
          </p>
        )}
        {notifications.orderSoundError ? (
          <p role="status" className="mt-3 text-center text-xs text-amber-700 dark:text-amber-300">
            {notifications.orderSoundError}
          </p>
        ) : !notifications.orderSoundReady ? (
          <p role="status" className="mt-3 text-center text-xs text-gray-500 dark:text-gray-400">
            Click or press a key to enable the order sound alert.
          </p>
        ) : null}
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={dismiss}
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#eba236] dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            Ok
          </button>
          <button
            type="button"
            onClick={goToOrdersScreen}
            className="rounded-lg bg-[#eba236] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#c88a20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#eba236]"
          >
            Orders Screen
          </button>
        </div>
      </section>
    </div>
  )
}
