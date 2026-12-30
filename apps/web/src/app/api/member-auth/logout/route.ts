import {
  clearMemberAuthCookie,
  isCrossOriginRequest,
  memberAuthJson,
} from '@/lib/memberAuthServer';

export async function POST(request: Request) {
  if (isCrossOriginRequest(request)) {
    return memberAuthJson({ error: 'Cross-origin sign-out requests are not allowed.' }, 403);
  }

  const response = memberAuthJson({ success: true });
  clearMemberAuthCookie(response);
  return response;
}
