import {
  memberAuthJson,
  refreshMemberSession,
  setMemberAuthCookie,
} from '@/lib/memberAuthServer';

export async function GET() {
  try {
    const session = await refreshMemberSession();
    const response = memberAuthJson({ user: session?.user ?? null });
    if (session) setMemberAuthCookie(response, session.token);
    return response;
  } catch (error: unknown) {
    console.error('[member-auth/session] Could not verify member session:', error);
    return memberAuthJson({ error: 'Member sign-in is temporarily unavailable.' }, 502);
  }
}
