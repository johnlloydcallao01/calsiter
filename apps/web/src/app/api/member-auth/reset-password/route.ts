import { z } from 'zod';
import { getCmsApiUrl } from '@/lib/cmsApi';
import {
  isCrossOriginRequest,
  memberAuthJson,
  MemberRequestBodyError,
  readCmsJson,
  readMemberRequestBody,
} from '@/lib/memberAuthServer';

const resetPasswordSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/i),
  newPassword: z.string()
    .min(8)
    .max(40)
    .regex(/[A-Z]/)
    .regex(/[0-9]/)
    .regex(/[^A-Za-z0-9]/),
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

  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return memberAuthJson({
      error: 'Use 8–40 characters with an uppercase letter, a number, and a special character.',
    }, 400);
  }

  try {
    const response = await fetch(`${getCmsApiUrl()}/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed.data),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    const result = asRecord(await readCmsJson(response));

    if (response.status === 429) {
      return memberAuthJson({ error: 'Too many attempts. Please try again later.' }, 429);
    }
    if (!response.ok) {
      const errorCode = result?.errorCode;
      const error = errorCode === 'TOKEN_EXPIRED'
        ? 'This reset link has expired. Request a new one to continue.'
        : errorCode === 'TOKEN_INVALID'
          ? 'This reset link is invalid. Request a new one to continue.'
          : errorCode === 'PASSWORD_POLICY_FAILED'
            ? 'Use 8–40 characters with an uppercase letter, a number, and a special character.'
            : 'Your password could not be reset. Request a new link and try again.';
      return memberAuthJson({ error }, response.status < 500 ? response.status : 502);
    }

    return memberAuthJson({
      success: true,
      message: 'Your password has been reset. You can now sign in.',
    });
  } catch (error: unknown) {
    console.error('[member-auth/reset-password] Request failed:', error);
    return memberAuthJson(
      { error: 'Password reset is temporarily unavailable. Please try again.' },
      502,
    );
  }
}
