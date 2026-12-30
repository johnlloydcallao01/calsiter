import { getCmsApiUrl } from '@/lib/cmsApi';
import {
  authenticateMember,
  isCrossOriginRequest,
  memberAuthJson,
  memberRegistrationSchema,
  MemberRequestBodyError,
  readMemberRequestBody,
  readCmsJson,
  setMemberAuthCookie,
} from '@/lib/memberAuthServer';

export async function POST(request: Request) {
  if (isCrossOriginRequest(request)) {
    return memberAuthJson({ error: 'Cross-origin registration requests are not allowed.' }, 403);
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

  const parsed = memberRegistrationSchema.safeParse(body);
  if (!parsed.success) {
    return memberAuthJson(
      { error: 'Enter a valid name and email, and a password of at least 8 characters.' },
      400,
    );
  }

  try {
    const registration = await fetch(`${getCmsApiUrl()}/member-register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed.data),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });

    if (registration.status === 400) {
      return memberAuthJson({ error: 'Enter a valid name and email, and a password of at least 8 characters.' }, 400);
    }
    if (registration.status === 409) {
      return memberAuthJson({ error: 'An account with this email already exists. Sign in instead.' }, 409);
    }
    if (!registration.ok) {
      console.error('[member-auth/register] CMS registration failed:', registration.status);
      return memberAuthJson({ error: 'Registration is temporarily unavailable. Please try again.' }, 502);
    }

    await readCmsJson(registration);
    const result = await authenticateMember(parsed.data);
    if (!result.ok) {
      console.error('[member-auth/register] Account was created but automatic sign-in failed.');
      return memberAuthJson(
        { error: 'Your account was created, but automatic sign-in failed. Please sign in to continue.' },
        502,
      );
    }

    const response = memberAuthJson({ user: result.user }, 201);
    setMemberAuthCookie(response, result.token);
    return response;
  } catch (error: unknown) {
    console.error('[member-auth/register] Registration request failed:', error);
    return memberAuthJson({ error: 'Registration is temporarily unavailable. Please try again.' }, 502);
  }
}
