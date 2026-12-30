import {
  authenticateMember,
  isCrossOriginRequest,
  memberAuthJson,
  memberLoginSchema,
  MemberRequestBodyError,
  readMemberRequestBody,
  setMemberAuthCookie,
} from '@/lib/memberAuthServer';

export async function POST(request: Request) {
  if (isCrossOriginRequest(request)) {
    return memberAuthJson({ error: 'Cross-origin sign-in requests are not allowed.' }, 403);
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

  const parsed = memberLoginSchema.safeParse(body);
  if (!parsed.success) {
    return memberAuthJson({ error: 'Enter a valid email and password.' }, 400);
  }

  try {
    const result = await authenticateMember(parsed.data);
    if (!result.ok) return memberAuthJson({ error: result.error }, result.status);

    const response = memberAuthJson({ user: result.user });
    setMemberAuthCookie(response, result.token);
    return response;
  } catch (error: unknown) {
    console.error('[member-auth/login] Sign-in request failed:', error);
    return memberAuthJson({ error: 'Sign in is temporarily unavailable. Please try again.' }, 502);
  }
}
