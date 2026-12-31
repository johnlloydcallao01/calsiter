import { z } from 'zod';
import { getCmsApiUrl } from '@/lib/cmsApi';
import {
  isCrossOriginRequest,
  memberAuthJson,
  MemberRequestBodyError,
  readCmsJson,
  readMemberRequestBody,
} from '@/lib/memberAuthServer';

const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
}).strict();

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null
    ? value as Record<string, unknown>
    : null;
}

export async function POST(request: Request) {
  if (isCrossOriginRequest(request)) {
    return memberAuthJson({ error: 'Cross-origin password reset requests are not allowed.' }, 403);
  }

  let body: unknown;
  try {
    body = await readMemberRequestBody(request);
  } catch (error: unknown) {
    if (error instanceof MemberRequestBodyError) {
      return memberAuthJson({ error: error.message }, error.status);
    }
    throw error;
  }

  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return memberAuthJson({ error: 'Enter a valid email address.' }, 400);
  }

  try {
    const response = await fetch(`${getCmsApiUrl()}/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...parsed.data,
        app: 'customer',
        origin: request.headers.get('origin') || new URL(request.url).origin,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    const result = asRecord(await readCmsJson(response));

    if (response.status === 429) {
      return memberAuthJson({
        error: typeof result?.error === 'string'
          ? result.error
          : 'Too many requests. Please try again later.',
      }, 429);
    }
    if (!response.ok) {
      console.error('[member-auth/forgot-password] CMS request failed:', response.status);
      return memberAuthJson(
        { error: 'Password reset is temporarily unavailable. Please try again.' },
        502,
      );
    }

    return memberAuthJson({
      success: true,
      message: 'If an account exists for that email, we’ll send a password reset link.',
    });
  } catch (error: unknown) {
    console.error('[member-auth/forgot-password] Request failed:', error);
    return memberAuthJson(
      { error: 'Password reset is temporarily unavailable. Please try again.' },
      502,
    );
  }
}
