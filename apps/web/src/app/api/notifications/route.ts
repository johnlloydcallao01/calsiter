import { NextResponse } from 'next/server';
import { getCmsApiUrl, getCmsHeaders } from '@/lib/cmsApi';

export const dynamic = 'force-dynamic';

export async function GET() {
  const params = new URLSearchParams({
    limit: '50',
    depth: '0',
    sort: '-publishedAt',
    'where[status][equals]': 'published',
  });

  try {
    const response = await fetch(`${getCmsApiUrl()}/public-notifications?${params.toString()}`, {
      headers: getCmsHeaders(),
      cache: 'no-store',
    });
    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to load notifications' }, { status: 502 });
    }

    const data = await response.json() as { docs?: Array<Record<string, unknown>> };
    const now = Date.now();
    const docs = (data.docs ?? []).filter((notification) => {
      const publishedAt = notification.publishedAt ? Date.parse(String(notification.publishedAt)) : 0;
      const expiresAt = notification.expiresAt ? Date.parse(String(notification.expiresAt)) : null;
      return !notification.dismissedAt &&
        (!publishedAt || publishedAt <= now) &&
        (!expiresAt || expiresAt > now);
    });

    return NextResponse.json({ notifications: docs });
  } catch (error) {
    console.error('[notifications] Failed to load public notifications', error);
    return NextResponse.json({ error: 'Failed to reach CMS' }, { status: 502 });
  }
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null) as
    | { id?: string | number; action?: 'read' | 'read-all' | 'dismiss' | 'seen' }
    | null;

  if (!body?.action) {
    return NextResponse.json({ error: 'Invalid notification action' }, { status: 400 });
  }

  const now = new Date().toISOString();
  try {
    if (body.action === 'seen') {
      const listResponse = await fetch(
        `${getCmsApiUrl()}/public-notifications?limit=100&where[status][equals]=published&depth=0`,
        { headers: getCmsHeaders(), cache: 'no-store' },
      );
      if (!listResponse.ok) {
        return NextResponse.json({ error: 'Failed to load notifications' }, { status: 502 });
      }
      const list = await listResponse.json() as { docs?: Array<{ id: string | number }> };
      await Promise.all((list.docs ?? []).map((item) =>
        fetch(`${getCmsApiUrl()}/public-notifications/${item.id}`, {
          method: 'PATCH',
          headers: { ...getCmsHeaders(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ seenAt: now }),
        }),
      ));
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'read-all') {
      const listResponse = await fetch(
        `${getCmsApiUrl()}/public-notifications?limit=100&where[status][equals]=published&depth=0`,
        { headers: getCmsHeaders(), cache: 'no-store' },
      );
      if (!listResponse.ok) {
        return NextResponse.json({ error: 'Failed to load notifications' }, { status: 502 });
      }
      const list = await listResponse.json() as { docs?: Array<{ id: string | number }> };
      await Promise.all((list.docs ?? []).map((item) =>
        fetch(`${getCmsApiUrl()}/public-notifications/${item.id}`, {
          method: 'PATCH',
          headers: { ...getCmsHeaders(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ readAt: now }),
        }),
      ));
      return NextResponse.json({ ok: true });
    }

    if (!body.id) {
      return NextResponse.json({ error: 'Notification id is required' }, { status: 400 });
    }

    const payload = body.action === 'dismiss' ? { dismissedAt: now } : { readAt: now };
    const response = await fetch(`${getCmsApiUrl()}/public-notifications/${body.id}`, {
      method: 'PATCH',
      headers: { ...getCmsHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to update notification' }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[notifications] Failed to update public notification', error);
    return NextResponse.json({ error: 'Failed to reach CMS' }, { status: 502 });
  }
}
