import { z } from 'zod';
import { getCmsApiUrl } from '@/lib/cmsApi';
import {
  clearMemberAuthCookie,
  getMemberSession,
  isCrossOriginRequest,
  memberAuthJson,
  MemberRequestBodyError,
  readCmsJson,
  readMemberRequestBody,
} from '@/lib/memberAuthServer';
import { toActiveMemberIdentity } from '@/lib/memberAuth';

const profileSchema = z.object({
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(40),
}).strict();

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

export async function PATCH(request: Request) {
  if (isCrossOriginRequest(request)) {
    return memberAuthJson({ error: 'Cross-origin profile updates are not allowed.' }, 403);
  }

  let body: unknown;
  try {
    body = await readMemberRequestBody(request, 8 * 1024);
  } catch (error: unknown) {
    if (error instanceof MemberRequestBodyError) {
      return memberAuthJson({ error: error.message }, error.status);
    }
    throw error;
  }

  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return memberAuthJson({ error: 'Enter a valid first name, last name, and phone number.' }, 400);
  }

  try {
    const session = await getMemberSession();
    if (!session) {
      return memberAuthJson({ error: 'Sign in with an active member account to update your profile.' }, 401);
    }

    const response = await fetch(`${getCmsApiUrl()}/users/${session.user.id}?depth=1`, {
      method: 'PATCH',
      headers: {
        Authorization: `JWT ${session.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(parsed.data),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });

    if (response.status === 401 || response.status === 403) {
      const unauthorized = memberAuthJson(
        { error: 'Sign in with an active member account to update your profile.' },
        401,
      );
      clearMemberAuthCookie(unauthorized);
      return unauthorized;
    }
    if (response.status === 400) {
      return memberAuthJson({ error: 'Check the profile details and try again.' }, 400);
    }
    if (!response.ok) {
      console.error('[member-auth/profile] CMS profile update failed:', response.status);
      return memberAuthJson({ error: 'Your profile could not be saved. Please try again.' }, 502);
    }

    const payload = record(await readCmsJson(response));
    const user = toActiveMemberIdentity(payload?.doc);
    if (!user) {
      throw new Error('CMS returned an invalid member profile.');
    }

    return memberAuthJson({ user });
  } catch (error: unknown) {
    console.error('[member-auth/profile] Profile update request failed:', error);
    return memberAuthJson({ error: 'Your profile could not be saved. Please try again.' }, 502);
  }
}
