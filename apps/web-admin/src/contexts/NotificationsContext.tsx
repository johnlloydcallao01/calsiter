'use client'

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import {
  deleteMyNotification,
  getMyNotifications,
  markAllMyNotifications,
  markAllNonAlertNotificationsSeen,
  updateMyNotification,
  type AdminNotification,
} from '@/app/actions/notifications'
import {
  ORDER_ALERT_SOUND_ERROR_EVENT,
  ORDER_ALERT_SOUND_READY_EVENT,
  ORDER_ALERT_SOUND_STATE_EVENT,
  orderAlertSound,
} from '@/utils/orderAlertSound'

interface NotificationsContextValue {
  notifications: AdminNotification[]
  unreadCount: number
  unseenCount: number
  isLoading: boolean
  activeOrderNotice: string | null
  activeOrderAlertCount: number
  ringingOrderIds: string[]
  orderSoundReady: boolean
  orderSoundMuted: boolean
  orderSoundError: string | null
  orderStatusError: string | null
  orderAcknowledgementError: string | null
  fetchNotifications: () => Promise<void>
  markAsRead: (id: number | string) => Promise<void>
  markAsUnread: (id: number | string) => Promise<void>
  markAllAsRead: () => Promise<void>
  markAllAsSeen: () => Promise<void>
  deleteNotification: (id: number | string) => Promise<void>
  hideActiveOrderNotice: () => void
  clearAcceptedOrderAlerts: (orderIds: string[]) => void
  toggleOrderSoundMuted: () => void
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null)

export const ORDER_DATA_CHANGED_EVENT = 'Calsiter:order-data-changed'

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function mapBroadcastNotification(value: unknown): AdminNotification | null {
  const raw = record(value)
  if (!raw || (typeof raw.id !== 'number' && typeof raw.id !== 'string')) return null

  const metadata = record(raw.metadata)
  const deliveredAt = typeof raw.deliveredAt === 'string' ? raw.deliveredAt : new Date().toISOString()
  const orderId = metadata?.orderId
  return {
    id: raw.id,
    title: typeof raw.title === 'string' ? raw.title : 'Notification',
    body: typeof raw.body === 'string' ? raw.body : '',
    domain: typeof raw.domain === 'string' ? raw.domain : 'system',
    typeKey: typeof raw.typeKey === 'string' ? raw.typeKey : 'system.notification',
    sourceEntityId: typeof raw.sourceEntityId === 'string'
      ? raw.sourceEntityId
      : typeof orderId === 'number' || typeof orderId === 'string' ? String(orderId) : null,
    priority: typeof raw.priority === 'string' ? raw.priority : 'info',
    status: raw.status === 'read' || raw.status === 'dismissed' || raw.status === 'hidden' ? raw.status : 'unread',
    channel: typeof raw.channel === 'string' ? raw.channel : 'in_app',
    deliveredAt,
    seenAt: typeof raw.seenAt === 'string' ? raw.seenAt : null,
    readAt: typeof raw.readAt === 'string' ? raw.readAt : null,
    archivedAt: typeof raw.archivedAt === 'string' ? raw.archivedAt : null,
    createdAt: deliveredAt,
    metadata,
  }
}

function seenNotificationsKey(userId: number | string) {
  return `Calsiter:admin:notifications-seen:${userId}`
}

function notificationOrderId(notification: AdminNotification): string | null {
  const value = notification.metadata?.orderId ?? notification.sourceEntityId
  return typeof value === 'number' || typeof value === 'string' ? String(value) : null
}

function announceNotificationsSeen(userId: number | string, ids: string[], seenAt: string) {
  if (!ids.length) return
  try {
    window.localStorage.setItem(seenNotificationsKey(userId), JSON.stringify({
      ids,
      seenAt,
      nonce: Date.now(),
    }))
  } catch (error) {
    console.error('[NotificationsContext] Failed to sync seen notifications across tabs', error)
  }
}

export function NotificationsProvider({ children, userId }: { children: React.ReactNode; userId?: number | string }) {
  const queryClient = useQueryClient()
  const [notifications, setNotifications] = useState<AdminNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [unseenCount, setUnseenCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [orderNoticeQueue, setOrderNoticeQueue] = useState<AdminNotification[]>([])
  const [pendingPaidOrderIds, setPendingPaidOrderIds] = useState<string[]>([])
  const [hiddenOrderNoticeIds, setHiddenOrderNoticeIds] = useState<Set<string>>(new Set())
  const [orderSoundReady, setOrderSoundReady] = useState(orderAlertSound.isReady)
  const [orderSoundMuted, setOrderSoundMuted] = useState(false)
  const [orderSoundError, setOrderSoundError] = useState<string | null>(null)
  const [orderStatusError, setOrderStatusError] = useState<string | null>(null)
  const [orderAcknowledgementError, setOrderAcknowledgementError] = useState<string | null>(null)
  const [realtimeStatus, setRealtimeStatus] = useState<'disabled' | 'connecting' | 'connected' | 'disconnected'>('disabled')
  const supabaseRef = useRef<SupabaseClient | null>(null)
  const channelRef = useRef<RealtimeChannel | null>(null)
  const notificationRequestRef = useRef(0)
  const notificationVersionRef = useRef(0)
  const orderNoticeIdsRef = useRef(new Set<string>())
  const failedOrderStatusIdsRef = useRef(new Set<string>())
  const pendingPaidOrdersRequestFailedRef = useRef(false)
  const pendingPaidOrdersRequestRef = useRef(0)

  const toggleOrderSoundMuted = useCallback(() => {
    setOrderSoundMuted((muted) => !muted)
    setOrderSoundError(null)
  }, [])

  useEffect(() => {
    if (pendingPaidOrderIds.length === 0) setOrderSoundMuted(false)
  }, [pendingPaidOrderIds.length])

  const enqueueOrderNotices = useCallback((items: AdminNotification[]) => {
    const newNotices = items.filter((notification) => {
      if (
        notification.typeKey !== 'order.paid' ||
        notification.metadata?.paymentStatus !== 'paid' ||
        notification.seenAt ||
        notification.archivedAt ||
        notification.metadata?.orderStatus === 'accepted' ||
        !notificationOrderId(notification)
      ) return false
      const id = String(notification.id)
      if (orderNoticeIdsRef.current.has(id)) return false
      orderNoticeIdsRef.current.add(id)
      return true
    })
    if (newNotices.length) {
      setOrderAcknowledgementError(null)
      setOrderNoticeQueue((queue) => [...queue, ...newNotices])
      const newPendingPaidOrderIds = newNotices
        .filter((notification) => notification.metadata?.orderStatus === 'pending')
        .map(notificationOrderId)
        .filter((id): id is string => id !== null)
      if (newPendingPaidOrderIds.length) {
        setPendingPaidOrderIds((ids) => [...new Set([...ids, ...newPendingPaidOrderIds])])
      }
    }
  }, [])

  const fetchNotifications = useCallback(async () => {
    if (!userId) return
    const requestId = ++notificationRequestRef.current
    const version = notificationVersionRef.current
    setIsLoading(true)
    try {
      const result = await getMyNotifications()
      if (!result) return
      if (requestId !== notificationRequestRef.current || version !== notificationVersionRef.current) return
      setNotifications(result.docs)
      setUnreadCount(result.unreadCount)
      setUnseenCount(result.unseenCount)
      enqueueOrderNotices(result.docs)
    } catch (error) {
      console.error('[NotificationsContext] Failed to fetch notifications', error)
    } finally {
      if (requestId === notificationRequestRef.current) setIsLoading(false)
    }
  }, [enqueueOrderNotices, userId])

  useEffect(() => {
    notificationVersionRef.current += 1
    notificationRequestRef.current += 1
    setNotifications([])
    setUnreadCount(0)
    setUnseenCount(0)
    setOrderNoticeQueue([])
    setPendingPaidOrderIds([])
    setHiddenOrderNoticeIds(new Set())
    orderNoticeIdsRef.current = new Set()
    failedOrderStatusIdsRef.current = new Set()
    pendingPaidOrdersRequestFailedRef.current = false
    pendingPaidOrdersRequestRef.current += 1
    setOrderSoundError(null)
    setOrderStatusError(null)
    setOrderAcknowledgementError(null)
    setOrderSoundReady(orderAlertSound.isReady)
    orderAlertSound.stop()
  }, [userId])

  useEffect(() => {
    const onSoundReady = () => {
      setOrderSoundReady(orderAlertSound.isReady)
      setOrderSoundError(null)
    }
    const onSoundError = () => {
      setOrderSoundReady(false)
      orderAlertSound.stop()
      if (!orderSoundMuted && pendingPaidOrderIds.length) {
        setOrderSoundError('Order alert audio could not start. Click or press a key to retry.')
      }
    }
    const onSoundStateChange = () => {
      const ready = orderAlertSound.isReady
      setOrderSoundReady(ready)
      if (ready) {
        setOrderSoundError(null)
      } else if (!orderSoundMuted && pendingPaidOrderIds.length) {
        orderAlertSound.stop()
        setOrderSoundError('The browser paused order alert audio. Click or press a key to resume it.')
      }
    }
    window.addEventListener(ORDER_ALERT_SOUND_READY_EVENT, onSoundReady)
    window.addEventListener(ORDER_ALERT_SOUND_ERROR_EVENT, onSoundError)
    window.addEventListener(ORDER_ALERT_SOUND_STATE_EVENT, onSoundStateChange)
    return () => {
      window.removeEventListener(ORDER_ALERT_SOUND_READY_EVENT, onSoundReady)
      window.removeEventListener(ORDER_ALERT_SOUND_ERROR_EVENT, onSoundError)
      window.removeEventListener(ORDER_ALERT_SOUND_STATE_EVENT, onSoundStateChange)
    }
  }, [orderSoundMuted, pendingPaidOrderIds.length])

  useEffect(() => { void fetchNotifications() }, [fetchNotifications])

  useEffect(() => {
    if (!userId) return
    const refresh = () => { void fetchNotifications() }
    const interval = window.setInterval(refresh, 30000)
    window.addEventListener('focus', refresh)
    return () => { window.clearInterval(interval); window.removeEventListener('focus', refresh) }
  }, [fetchNotifications, userId])

  const refreshPendingPaidOrders = useCallback(async () => {
    if (!userId || document.visibilityState !== 'visible') return
    const requestId = ++pendingPaidOrdersRequestRef.current
    try {
      const response = await fetch('/api/orders/active-pending', { cache: 'no-store' })
      if (!response.ok) throw new Error(`Pending paid orders request failed (${response.status})`)
      const result = await response.json() as { orderIds?: unknown }
      if (!Array.isArray(result.orderIds) || !result.orderIds.every((id) => typeof id === 'string')) {
        throw new Error('Pending paid orders response was invalid')
      }
      if (requestId !== pendingPaidOrdersRequestRef.current) return
      pendingPaidOrdersRequestFailedRef.current = false
      const nextOrderIds = result.orderIds as string[]
      setPendingPaidOrderIds((current) => (
        current.length === nextOrderIds.length &&
        current.every((id, index) => id === nextOrderIds[index])
          ? current
          : nextOrderIds
      ))
    } catch (error) {
      if (requestId === pendingPaidOrdersRequestRef.current && !pendingPaidOrdersRequestFailedRef.current) {
        console.error('[NotificationsContext] Failed to refresh paid pending orders', error)
        pendingPaidOrdersRequestFailedRef.current = true
      }
    }
  }, [userId])

  useEffect(() => {
    if (!userId) return
    const refreshWhenVisible = () => { void refreshPendingPaidOrders() }
    void refreshPendingPaidOrders()
    const interval = window.setInterval(refreshWhenVisible, 3000)
    window.addEventListener('focus', refreshWhenVisible)
    document.addEventListener('visibilitychange', refreshWhenVisible)
    return () => {
      pendingPaidOrdersRequestRef.current += 1
      window.clearInterval(interval)
      window.removeEventListener('focus', refreshWhenVisible)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [refreshPendingPaidOrders, userId])

  useEffect(() => {
    if (!userId) {
      setRealtimeStatus('disabled')
      return
    }
    const url = process.env.NEXT_PUBLIC_CALSITER_SUPABASE_URL
    const key = process.env.NEXT_PUBLIC_CALSITER_SUPABASE_ANON_KEY
    if (!url || !key) {
      setRealtimeStatus('disabled')
      return
    }

    setRealtimeStatus('connecting')
    const supabase = createClient(url, key)
    const channel = supabase.channel(`notifications:user:${userId}`, { config: { broadcast: { self: true } } })
      .on('broadcast', { event: 'new_notification' }, (payload) => {
        const outer = record(payload)
        const nested = record(outer?.payload)
        const notification = mapBroadcastNotification(outer?.notification ?? nested?.notification)
        if (notification) {
          enqueueOrderNotices([notification])
          if (notification.domain === 'order') {
            window.dispatchEvent(new Event(ORDER_DATA_CHANGED_EVENT))
            void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
            void refreshPendingPaidOrders()
          }
        }
        void fetchNotifications()
      })
      .on('broadcast', { event: 'notification_read' }, () => { void fetchNotifications() })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setRealtimeStatus('connected')
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          setRealtimeStatus('disconnected')
        } else {
          setRealtimeStatus('connecting')
        }
      })
    channelRef.current = channel
    supabaseRef.current = supabase
    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current)
      channelRef.current = null
      supabaseRef.current = null
    }
  }, [enqueueOrderNotices, fetchNotifications, queryClient, refreshPendingPaidOrders, userId])

  useEffect(() => {
    if (!userId || realtimeStatus === 'connected') return
    const refreshVisibleOrders = () => {
      if (document.visibilityState !== 'visible') return
      window.dispatchEvent(new Event(ORDER_DATA_CHANGED_EVENT))
      void queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] })
      void refreshPendingPaidOrders()
    }
    const interval = window.setInterval(refreshVisibleOrders, 5000)
    return () => window.clearInterval(interval)
  }, [queryClient, realtimeStatus, refreshPendingPaidOrders, userId])

  useEffect(() => {
    if (!userId) return
    const seenKey = seenNotificationsKey(userId)
    const onStorage = (event: StorageEvent) => {
      if (event.key !== seenKey || !event.newValue) return
      try {
        const update = JSON.parse(event.newValue) as { ids?: unknown; seenAt?: unknown }
        if (!Array.isArray(update.ids) || typeof update.seenAt !== 'string') return
        const ids = new Set(update.ids.filter((id): id is string => typeof id === 'string'))
        if (!ids.size) return
        const seenAt = update.seenAt

        notificationVersionRef.current += 1
        notificationRequestRef.current += 1
        setNotifications((items) => items.map((item) => (
          ids.has(String(item.id)) ? { ...item, seenAt } : item
        )))
        setOrderNoticeQueue((items) => items.filter((item) => !ids.has(String(item.id))))
        void fetchNotifications()
      } catch (error) {
        console.error('[NotificationsContext] Failed to sync seen notifications across tabs', error)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [fetchNotifications, userId])

  const markAsRead = useCallback(async (id: number | string) => {
    notificationVersionRef.current += 1
    notificationRequestRef.current += 1
    await updateMyNotification(id, { status: 'read', readAt: new Date().toISOString() })
    setNotifications((items) => items.map((item) => item.id === id ? { ...item, status: 'read', readAt: new Date().toISOString() } : item))
    setUnreadCount((count) => Math.max(0, count - 1))
  }, [])

  const markAsUnread = useCallback(async (id: number | string) => {
    notificationVersionRef.current += 1
    notificationRequestRef.current += 1
    await updateMyNotification(id, { status: 'unread', readAt: null })
    setNotifications((items) => items.map((item) => item.id === id ? { ...item, status: 'unread', readAt: null } : item))
    setUnreadCount((count) => count + 1)
  }, [])

  const markAllAsRead = useCallback(async () => {
    if (!unreadCount) return
    notificationVersionRef.current += 1
    notificationRequestRef.current += 1
    await markAllMyNotifications({ status: 'read' })
    setNotifications((items) => items.map((item) => ({ ...item, status: 'read', readAt: item.readAt || new Date().toISOString() })))
    setUnreadCount(0)
  }, [unreadCount])

  const markAllAsSeen = useCallback(async () => {
    const unseenNonAlertIds = notifications
      .filter((item) => !item.seenAt && item.typeKey !== 'order.paid')
      .map((item) => String(item.id))
    if (!unseenNonAlertIds.length) return
    const seenAt = new Date().toISOString()
    notificationVersionRef.current += 1
    notificationRequestRef.current += 1
    setNotifications((items) => items.map((item) => (
      item.typeKey !== 'order.paid' ? { ...item, seenAt: item.seenAt || seenAt } : item
    )))
    setUnseenCount((count) => Math.max(0, count - unseenNonAlertIds.length))
    try {
      const result = await markAllNonAlertNotificationsSeen(seenAt)
      if (!result) throw new Error('Unable to mark notifications as seen')
      if (userId) announceNotificationsSeen(userId, unseenNonAlertIds, seenAt)
    } catch (error) {
      console.error('[NotificationsContext] Error marking all seen:', error)
      await fetchNotifications()
    }
  }, [fetchNotifications, notifications, userId])

  const deleteNotification = useCallback(async (id: number | string) => {
    if (!await deleteMyNotification(id)) return
    notificationVersionRef.current += 1
    notificationRequestRef.current += 1
    const deleted = notifications.find((item) => item.id === id)
    setNotifications((items) => items.filter((item) => item.id !== id))
    if (deleted?.status === 'unread') setUnreadCount((count) => Math.max(0, count - 1))
    if (deleted && !deleted.seenAt) setUnseenCount((count) => Math.max(0, count - 1))
  }, [notifications])

  const hideActiveOrderNotice = useCallback(() => {
    const active = pendingPaidOrderIds.find((id) => !hiddenOrderNoticeIds.has(id))
    if (active) {
      setHiddenOrderNoticeIds((ids) => new Set(ids).add(active))
    }
  }, [hiddenOrderNoticeIds, pendingPaidOrderIds])

  const clearAcceptedOrderAlerts = useCallback((orderIds: string[]) => {
    const acceptedOrderIds = new Set(orderIds)
    setPendingPaidOrderIds((ids) => ids.filter((id) => !acceptedOrderIds.has(id)))
    setOrderStatusError(null)

    const acceptedNotices = orderNoticeQueue.filter((notice) => {
      const orderId = notificationOrderId(notice)
      return orderId !== null && acceptedOrderIds.has(orderId)
    })
    const acceptedNotificationIds = new Set(acceptedNotices.map((notice) => String(notice.id)))
    setOrderNoticeQueue((items) => items.filter((item) => !acceptedNotificationIds.has(String(item.id))))
    setHiddenOrderNoticeIds((ids) => new Set(
      [...ids].filter((id) => !acceptedOrderIds.has(id)),
    ))

    const unseenNotices = acceptedNotices.filter((notice) => !notice.seenAt)
    if (!unseenNotices.length) return

    const seenAt = new Date().toISOString()
    const unseenIds = new Set(unseenNotices.map((notice) => String(notice.id)))
    const previouslyUnseenIds = new Set(
      notifications
        .filter((item) => unseenIds.has(String(item.id)) && !item.seenAt)
        .map((item) => String(item.id)),
    )
    notificationVersionRef.current += 1
    notificationRequestRef.current += 1
    setNotifications((items) => items.map((item) => (
      unseenIds.has(String(item.id)) ? { ...item, seenAt } : item
    )))
    setUnseenCount((count) => Math.max(0, count - previouslyUnseenIds.size))

    void Promise.all(unseenNotices.map((notice) =>
      updateMyNotification(notice.id, { seenAt }),
    )).then((updates) => {
      if (updates.some((result) => !result)) throw new Error('Unable to mark accepted order alerts as seen')
      if (userId) announceNotificationsSeen(userId, [...unseenIds], seenAt)
      setOrderAcknowledgementError(null)
    }).catch((error) => {
      console.error('[NotificationsContext] Failed to mark accepted order alerts as seen', error)
      setOrderAcknowledgementError('The order was accepted, but its alert could not be marked seen.')
    })
  }, [notifications, orderNoticeQueue, userId])

  useEffect(() => {
    const orderIds = Array.from(new Set(
      orderNoticeQueue
        .map(notificationOrderId)
        .filter((id): id is string => id !== null),
    ))
    if (!orderIds.length) {
      setOrderStatusError(null)
      return
    }

    let cancelled = false
    let checking = false
    const checkOrderStatuses = async () => {
      if (checking) return
      checking = true
      try {
        const checks = await Promise.all(orderIds.map(async (orderId) => {
          try {
            const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, { cache: 'no-store' })
            if (!response.ok) throw new Error(`Order status request failed (${response.status})`)
            const result = await response.json() as { doc?: { status?: unknown } }
            if (typeof result.doc?.status !== 'string') throw new Error('Order status response was invalid')
            failedOrderStatusIdsRef.current.delete(orderId)
            return { orderId, status: result.doc.status.toLowerCase() }
          } catch (error) {
            if (!failedOrderStatusIdsRef.current.has(orderId)) {
              console.error(`[NotificationsContext] Failed to check acceptance status for order ${orderId}`, error)
              failedOrderStatusIdsRef.current.add(orderId)
            }
            return { orderId, status: null }
          }
        }))
        if (cancelled) return

        const hasStatusError = checks.some((check) => check.status === null)
        setOrderStatusError(hasStatusError
          ? 'Could not verify an order status. Its sound alert will continue until acceptance is confirmed.'
          : null)

        const acceptedOrderIds = checks
          .filter((check) => check.status === 'accepted')
          .map((check) => check.orderId)
        if (acceptedOrderIds.length) clearAcceptedOrderAlerts(acceptedOrderIds)
      } finally {
        checking = false
      }
    }

    void checkOrderStatuses()
    const interval = window.setInterval(() => { void checkOrderStatuses() }, 3000)
    return () => {
      cancelled = true
      window.clearInterval(interval)
    }
  }, [clearAcceptedOrderAlerts, notifications, orderNoticeQueue, pendingPaidOrderIds, userId])

  useEffect(() => {
    if (pendingPaidOrderIds.length === 0) {
      orderAlertSound.stop()
      return
    }
    if (orderSoundMuted) {
      orderAlertSound.stop()
      return
    }

    const ring = () => {
      if (!orderAlertSound.playBell()) {
        orderAlertSound.stop()
        setOrderSoundReady(false)
        setOrderSoundError('Order alert audio stopped. Click or press a key to resume it.')
        return
      }
    }
    const resumeOnReturn = () => {
      if (document.visibilityState !== 'visible' || orderAlertSound.isReady) return
      void orderAlertSound.unlock()
        .then(() => window.dispatchEvent(new Event(ORDER_ALERT_SOUND_READY_EVENT)))
        .catch((error: unknown) => {
          console.error('[NotificationsContext] Failed to resume order alert audio', error)
          window.dispatchEvent(new Event(ORDER_ALERT_SOUND_ERROR_EVENT))
        })
    }

    const interval = orderSoundReady ? window.setInterval(ring, 2800) : null
    if (orderSoundReady) ring()
    else resumeOnReturn()
    window.addEventListener('focus', resumeOnReturn)
    document.addEventListener('visibilitychange', resumeOnReturn)
    return () => {
      if (interval !== null) window.clearInterval(interval)
      window.removeEventListener('focus', resumeOnReturn)
      document.removeEventListener('visibilitychange', resumeOnReturn)
    }
  }, [orderSoundMuted, orderSoundReady, pendingPaidOrderIds.length])

  const activeOrderNotice = useMemo(
    () => pendingPaidOrderIds.find((id) => !hiddenOrderNoticeIds.has(id)) ?? null,
    [hiddenOrderNoticeIds, pendingPaidOrderIds],
  )
  const ringingOrderIds = useMemo(
    () => Array.from(new Set(pendingPaidOrderIds)),
    [pendingPaidOrderIds],
  )

  return <NotificationsContext.Provider value={{
    notifications,
    unreadCount,
    unseenCount,
    isLoading,
    activeOrderNotice,
    activeOrderAlertCount: ringingOrderIds.length,
    ringingOrderIds,
    orderSoundReady,
    orderSoundMuted,
    orderSoundError,
    orderStatusError,
    orderAcknowledgementError,
    fetchNotifications,
    markAsRead,
    markAsUnread,
    markAllAsRead,
    markAllAsSeen,
    deleteNotification,
    hideActiveOrderNotice,
    clearAcceptedOrderAlerts,
    toggleOrderSoundMuted,
  }}>{children}</NotificationsContext.Provider>
}

export function useNotifications() {
  return useContext(NotificationsContext)
}

export function getNotificationIcon(typeKey: string) {
  if (typeKey.startsWith('order.')) return 'fa-shopping-bag'
  if (typeKey.startsWith('vendor.')) return 'fa-building'
  if (typeKey.startsWith('merchant.')) return 'fa-store'
  if (typeKey.startsWith('customer.')) return 'fa-user'
  if (typeKey.startsWith('payment.')) return 'fa-credit-card'
  if (typeKey.startsWith('delivery.')) return 'fa-truck'
  if (typeKey.startsWith('security.')) return 'fa-shield'
  return 'fa-bell'
}

export function getNotificationPath(notification: AdminNotification) {
  if (notification.typeKey.startsWith('order.')) {
    const orderId = notification.metadata?.orderId ?? notification.sourceEntityId
    if (typeof orderId !== 'number' && typeof orderId !== 'string') return null
    return `/orders/${encodeURIComponent(String(orderId))}`
  }
  if (notification.typeKey.startsWith('vendor.')) {
    const vendorId = notification.metadata?.vendorId ?? notification.sourceEntityId
    if (typeof vendorId !== 'number' && typeof vendorId !== 'string') return null
    return `/vendors/${encodeURIComponent(String(vendorId))}`
  }
  if (notification.typeKey.startsWith('merchant.')) {
    const merchantId = notification.metadata?.merchantId ?? notification.sourceEntityId
    if (typeof merchantId !== 'number' && typeof merchantId !== 'string') return null
    const vendorId = notification.metadata?.vendorId
    if (typeof vendorId !== 'number' && typeof vendorId !== 'string') return '/vendors'
    return `/vendors/${encodeURIComponent(String(vendorId))}/merchants/${encodeURIComponent(String(merchantId))}`
  }
  return null
}

export function getTimeAgo(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const minutes = Math.floor((Date.now() - date.getTime()) / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`
  return date.toLocaleDateString()
}