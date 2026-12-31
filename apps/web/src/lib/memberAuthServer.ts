import 'server-only';

import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCmsApiUrl } from '@/lib/cmsApi';
import { toActiveMemberIdentity, type MemberIdentity } from '@/lib/memberAuth';

export const MEMBER_AUTH_COOKIE = 'Calsiter_member_token';
const MEMBER_AUTH_MAX_AGE = 30 * 24 * 60 * 60;
const MEMBER_AUTH_ERROR = 'Invalid email or password, or this account cannot use member comments.';

export const memberLoginSchema = z.object({
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(128),
}).strict();

export const memberRegistrationSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(8).max(128),
}).strict();

export class MemberRequestBodyError extends Error {
  constructor(message: string, readonly status: 400 | 413) {
    super(message);
  }
}

export async function readMemberRequestBody(
  request: Request,
  maxBytes = 16 * 1024,
): Promise<unknown> {
  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new MemberRequestBodyError('This request is too large.', 413);
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    throw new MemberRequestBodyError('The request body could not be read.', 400);
  }
  if (new TextEncoder().encode(rawBody).byteLength > maxBytes) {
    throw new MemberRequestBodyError('This request is too large.', 413);
  }

  try {
    return JSON.parse(rawBody) as unknown;
  } catch {
    throw new MemberRequestBodyError('The request body must be valid JSON.', 400);
  }
}

export function memberAuthJson(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export function isCrossOriginRequest(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;

  try {
    return new URL(origin).origin !== new URL(request.url).origin;
  } catch {
    return true;
  }
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

export async function readCmsJson(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    throw new Error(`CMS returned invalid JSON (${response.status}).`);
  }
}

export async function getMemberSession(options?: {
  clearInvalidCookie?: boolean;
}): Promise<{
  token: string;
  user: MemberIdentity;
} | null> {
  const clearInvalidCookie = options?.clearInvalidCookie ?? true;
  const cookieStore = await cookies();
  const token = cookieStore.get(MEMBER_AUTH_COOKIE)?.value;
  if (!token) return null;

  const response = await fetch(`${getCmsApiUrl()}/users/me?depth=1`, {
    headers: { Authorization: `JWT ${token}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });

  if (response.status === 401 || response.status === 403) {
    if (clearInvalidCookie) cookieStore.delete(MEMBER_AUTH_COOKIE);
    return null;
  }
  if (!response.ok) {
    throw new Error(`CMS member session check failed (${response.status}).`);
  }

  const body = asRecord(await readCmsJson(response));
  const user = toActiveMemberIdentity(body?.user);
  if (!user) {
    if (clearInvalidCookie) cookieStore.delete(MEMBER_AUTH_COOKIE);
    return null;
  }

  return { token, user };
}

export async function refreshMemberSession(options?: {
  clearInvalidCookie?: boolean;
}): Promise<{
  token: string;
  user: MemberIdentity;
} | null> {
  const clearInvalidCookie = options?.clearInvalidCookie ?? true;
  const cookieStore = await cookies();
  const token = cookieStore.get(MEMBER_AUTH_COOKIE)?.value;
  if (!token) return null;

  const response = await fetch(`${getCmsApiUrl()}/users/refresh-token`, {
    method: 'POST',
    headers: { Authorization: `JWT ${token}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });

  if (response.status === 401 || response.status === 403) {
    if (clearInvalidCookie) cookieStore.delete(MEMBER_AUTH_COOKIE);
    return null;
  }
  if (!response.ok) {
    throw new Error(`CMS member session refresh failed (${response.status}).`);
  }

  const body = asRecord(await readCmsJson(response));
  const user = toActiveMemberIdentity(body?.user);
  if (!user) {
    if (clearInvalidCookie) cookieStore.delete(MEMBER_AUTH_COOKIE);
    return null;
  }

  const refreshedToken = typeof body?.refreshedToken === 'string'
    ? body.refreshedToken
    : '';
  if (!refreshedToken) {
    throw new Error('CMS returned an invalid refreshed member session.');
  }

  return { token: refreshedToken, user };
}

export function setMemberAuthCookie(response: NextResponse, token: string): void {
  response.cookies.set(MEMBER_AUTH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MEMBER_AUTH_MAX_AGE,
  });
}

export function clearMemberAuthCookie(response: NextResponse): void {
  response.cookies.delete(MEMBER_AUTH_COOKIE);
}

export async function authenticateMember(credentials: {
  email: string;
  password: string;
}): Promise<
  | { ok: true; token: string; user: MemberIdentity }
  | { ok: false; status: number; error: string }
> {
  const response = await fetch(`${getCmsApiUrl()}/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    if (response.status === 423) {
      return { ok: false, status: 423, error: 'This account is temporarily locked. Try again later.' };
    }
    if (response.status >= 500) {
      return { ok: false, status: 502, error: 'Sign in is temporarily unavailable. Please try again.' };
    }
    return { ok: false, status: 401, error: MEMBER_AUTH_ERROR };
  }

  const body = asRecord(await readCmsJson(response));
  const user = toActiveMemberIdentity(body?.user);
  if (!user) {
    return { ok: false, status: 401, error: MEMBER_AUTH_ERROR };
  }

  const token = typeof body?.token === 'string' ? body.token : '';
  if (!token) {
    return { ok: false, status: 502, error: 'The sign-in service returned an invalid session.' };
  }

  return { ok: true, token, user };
}
