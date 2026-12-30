'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck, ExternalLink, X } from 'lucide-react';

type PublicNotification = {
  id: string | number;
  title: string;
  body: string;
  priority?: 'info' | 'warning' | 'critical';
  publishedAt?: string | null;
  readAt?: string | null;
  seenAt?: string | null;
  dismissedAt?: string | null;
  actionUrl?: string | null;
  actionLabel?: string | null;
};

export function PublicNotificationsBell() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const [notifications, setNotifications] = useState<PublicNotification[]>([]);
  const [open, setOpen] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const response = await fetch('/api/notifications', { cache: 'no-store' });
      if (!response.ok) return;
      const data = await response.json() as { notifications?: PublicNotification[] };
      setNotifications(data.notifications ?? []);
    } catch {
      // Keep the last successfully loaded notifications available.
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
    const interval = window.setInterval(loadNotifications, 60_000);
    const onFocus = () => void loadNotifications();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [loadNotifications]);

  useEffect(() => {
    const onMouseDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    const mediaQuery = window.matchMedia('(max-width: 1279px)');
    const previousOverflow = document.body.style.overflow;
    const updateScrollLock = () => {
      document.body.style.overflow = mediaQuery.matches ? 'hidden' : previousOverflow;
    };

    updateScrollLock();
    mediaQuery.addEventListener('change', updateScrollLock);
    return () => {
      mediaQuery.removeEventListener('change', updateScrollLock);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const visibleNotifications = notifications.filter((item) => !item.dismissedAt);
  const unreadNotifications = visibleNotifications.filter((item) => !item.seenAt);

  const toggleOpen = () => {
    if (!open) {
      const now = new Date().toISOString();
      setNotifications((items) => items.map((item) => ({ ...item, seenAt: item.seenAt || now })));
      void fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'seen' }),
      }).catch(() => undefined);
    }
    setOpen((current) => !current);
  };

  const markRead = async (id: string | number) => {
    setNotifications((current) => current.map((item) => String(item.id) === String(id) ? { ...item, readAt: new Date().toISOString() } : item));
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action: 'read' }),
    }).catch(() => undefined);
  };

  const markAllRead = async () => {
    const now = new Date().toISOString();
    setNotifications((current) => current.map((item) => ({ ...item, readAt: item.readAt || now })));
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'read-all' }),
    }).catch(() => undefined);
  };

  const dismiss = async (id: string | number) => {
    setNotifications((current) => current.filter((item) => String(item.id) !== String(id)));
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action: 'dismiss' }),
    }).catch(() => undefined);
  };

  const openNotification = (notification: PublicNotification) => {
    void markRead(notification.id);
    setOpen(false);
    router.push(`/notifications/${encodeURIComponent(String(notification.id))}`);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label="Notifications"
        aria-expanded={open}
        onClick={toggleOpen}
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-gray-100"
      >
        <Bell className="h-5 w-5" />
        {unreadNotifications.length > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unreadNotifications.length > 9 ? '9+' : unreadNotifications.length}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="notifications-title"
          data-theme-surface="notifications"
          className="fixed inset-0 z-[60] flex h-[100dvh] w-full flex-col overflow-hidden border-0 bg-white shadow-none xl:absolute xl:inset-auto xl:right-0 xl:top-full xl:mt-2 xl:h-auto xl:max-h-[calc(100dvh-5rem)] xl:w-[min(24rem,calc(100vw-1.5rem))] xl:rounded-xl xl:border xl:shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
            <div>
              <h3 id="notifications-title" className="font-bold text-gray-900">Notifications</h3>
              {unreadNotifications.length > 0 && (
                <p className="text-xs text-gray-500">{unreadNotifications.length} unread</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              {unreadNotifications.length > 0 && (
                <button type="button" onClick={markAllRead} className="flex items-center gap-1 whitespace-nowrap text-sm font-medium text-blue-600 hover:text-blue-700">
                  <CheckCheck className="h-4 w-4" />
                  Mark all read
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 xl:hidden"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto xl:max-h-[480px] xl:flex-none">
            {visibleNotifications.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <Bell className="mx-auto mb-3 h-8 w-8 text-gray-300" />
                <p className="text-sm font-medium text-gray-900">No notifications</p>
                <p className="mt-1 text-xs text-gray-500">You&apos;re all caught up.</p>
              </div>
            ) : visibleNotifications.map((notification) => {
              const id = String(notification.id);
              const unread = !notification.readAt;
              return (
                <div
                  key={id}
                  data-notification-unread={unread ? 'true' : 'false'}
                  className={`border-b border-gray-100 px-4 py-3 last:border-b-0 ${unread ? 'bg-blue-50/50' : 'bg-white'}`}
                >
                  <button type="button" onClick={() => openNotification(notification)} className="w-full text-left">
                    <div className="flex items-start gap-3">
                      <span
                        data-notification-indicator={notification.priority ?? 'info'}
                        className={`mt-1 h-2.5 w-2.5 flex-shrink-0 rounded-full ${notification.priority === 'critical' ? 'bg-red-600' : notification.priority === 'warning' ? 'bg-amber-500' : 'bg-blue-600'} ${unread ? '' : 'opacity-25'}`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-gray-900">{notification.title}</p>
                        <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-gray-600">{notification.body}</p>
                        {notification.actionUrl && (
                          <span className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-blue-600">
                            {notification.actionLabel || 'View'}
                            <ExternalLink className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                  <button type="button" onClick={() => dismiss(id)} className="mt-2 text-xs text-gray-400 hover:text-gray-700">Dismiss</button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
