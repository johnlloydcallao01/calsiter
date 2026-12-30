import {
  getMemberSession,
  memberAuthJson,
} from '@/lib/memberAuthServer';

export async function GET() {
  try {
    const session = await getMemberSession();
    return memberAuthJson({ user: session?.user ?? null });
  } catch (error: unknown) {
    console.error('[member-auth/session] Could not verify member session:', error);
    return memberAuthJson({ error: 'Member sign-in is temporarily unavailable.' }, 502);
  }
}
