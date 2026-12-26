'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';

type PublicNotification = {
  id: string | number;
  title: string;
  body: string;
  priority?: 'info' | 'warning' | 'critical';
  publishedAt?: string | null;
  actionUrl?: string | null;
  actionLabel?: string | null;
};

export default function PublicNotificationDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [notification, setNotification] = useState<PublicNotification | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch('/api/notifications', { cache: 'no-store' });
        if (!response.ok) throw new Error('Failed to load notifications');
        const data = await response.json() as { notifications?: PublicNotification[] };
        const match = (data.notifications ?? []).find((item) => String(item.id) === String(params.id));
        if (!active) return;
        if (!match) {
          setNotFound(true);
        } else {
          setNotification(match);
          await fetch('/api/notifications', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: match.id, action: 'read' }),
          }).catch(() => undefined);
        }
      } catch {
        if (active) setNotFound(true);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => { active = false; };
  }, [params.id]);

  const priorityLabel = notification?.priority ? notification.priority[0].toUpperCase() + notification.priority.slice(1) : 'Info';
  const priorityClasses = {
    info: 'bg-blue-50 text-blue-700',
    warning: 'bg-amber-50 text-amber-700',
    critical: 'bg-red-50 text-red-700',
  }[notification?.priority ?? 'info'];

  return (
    <div className="m-[10px]">
      <button
        type="button"
        onClick={() => router.push('/')}
        className="mb-4 inline-flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      {isLoading ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="h-5 w-40 animate-pulse rounded bg-gray-200" />
          <div className="mt-6 h-32 animate-pulse rounded bg-gray-100" />
        </div>
      ) : notFound || !notification ? (
        <div className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center shadow-sm">
          <h1 className="text-xl font-bold text-gray-900">Notification unavailable</h1>
          <p className="mt-2 text-sm text-gray-500">It may have expired, been dismissed, or no longer be published.</p>
        </div>
      ) : (
        <article className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <header className="border-b border-gray-200 px-5 py-5 sm:px-8">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${priorityClasses}`}>{priorityLabel}</span>
              {notification.publishedAt && (
                <time className="text-xs text-gray-500" dateTime={notification.publishedAt}>
                  {new Intl.DateTimeFormat(undefined, { dateStyle: 'long', timeStyle: 'short' }).format(new Date(notification.publishedAt))}
                </time>
              )}
            </div>
            <h1 className="mt-3 text-2xl font-bold leading-tight text-gray-900 sm:text-3xl">{notification.title}</h1>
          </header>
          <div className="px-5 py-6 sm:px-8">
            <p className="whitespace-pre-wrap text-base leading-7 text-gray-700">{notification.body}</p>
            {notification.actionUrl && (
              <a
                href={notification.actionUrl}
                target={/^https?:\/\//i.test(notification.actionUrl) ? '_blank' : undefined}
                rel={/^https?:\/\//i.test(notification.actionUrl) ? 'noopener noreferrer' : undefined}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#d71c1a] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#bd1917]"
              >
                {notification.actionLabel || 'View'}
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>
        </article>
      )}
    </div>
  );
}
