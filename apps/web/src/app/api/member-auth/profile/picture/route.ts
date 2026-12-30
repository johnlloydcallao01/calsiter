import { getCmsApiUrl } from '@/lib/cmsApi';
import {
  clearMemberAuthCookie,
  getMemberSession,
  isCrossOriginRequest,
  memberAuthJson,
  readCmsJson,
} from '@/lib/memberAuthServer';
import { toActiveMemberIdentity } from '@/lib/memberAuth';

const MAX_UPLOAD_SIZE = 5 * 1024 * 1024;
const MAX_REQUEST_SIZE = MAX_UPLOAD_SIZE + 64 * 1024;
const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function unauthorizedResponse() {
  const response = memberAuthJson(
    { error: 'Sign in with an active member account to update your profile picture.' },
    401,
  );
  clearMemberAuthCookie(response);
  return response;
}

async function updateMemberPicture(
  token: string,
  userId: number,
  profilePicture: number | null,
) {
  return fetch(`${getCmsApiUrl()}/users/${userId}?depth=1`, {
    method: 'PATCH',
    headers: {
      Authorization: `JWT ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ profilePicture }),
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });
}

export async function POST(request: Request) {
  if (isCrossOriginRequest(request)) {
    return memberAuthJson({ error: 'Cross-origin profile updates are not allowed.' }, 403);
  }

  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_SIZE) {
    return memberAuthJson({ error: 'Profile pictures must be 5 MB or smaller.' }, 413);
  }

  try {
    const session = await getMemberSession();
    if (!session) {
      return memberAuthJson(
        { error: 'Sign in with an active member account to update your profile picture.' },
        401,
      );
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return memberAuthJson({ error: 'Choose a valid image file and try again.' }, 400);
    }

    const file = formData.get('file');
    if (!(file instanceof File) || file.size === 0) {
      return memberAuthJson({ error: 'Choose an image file to upload.' }, 400);
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return memberAuthJson({ error: 'Use a JPG, PNG, WebP, GIF, or AVIF image.' }, 400);
    }
    if (file.size > MAX_UPLOAD_SIZE) {
      return memberAuthJson({ error: 'Profile pictures must be 5 MB or smaller.' }, 413);
    }

    const cmsFormData = new FormData();
    cmsFormData.append('file', file, file.name);
    cmsFormData.append(
      'alt',
      `${session.user.firstName} ${session.user.lastName} profile picture`,
    );
    const uploadResponse = await fetch(`${getCmsApiUrl()}/media`, {
      method: 'POST',
      headers: { Authorization: `JWT ${session.token}` },
      body: cmsFormData,
      cache: 'no-store',
      signal: AbortSignal.timeout(30000),
    });

    if (uploadResponse.status === 401 || uploadResponse.status === 403) {
      return unauthorizedResponse();
    }
    if (!uploadResponse.ok) {
      console.error('[member-auth/profile/picture] CMS media upload failed:', uploadResponse.status);
      return memberAuthJson({ error: 'Your profile picture could not be uploaded. Please try again.' }, 502);
    }

    const uploadBody = record(await readCmsJson(uploadResponse));
    const mediaId = record(uploadBody?.doc)?.id;
    if (typeof mediaId !== 'number' || !Number.isSafeInteger(mediaId) || mediaId < 1) {
      throw new Error('CMS returned an invalid uploaded media record.');
    }

    const updateResponse = await updateMemberPicture(session.token, session.user.id, mediaId);
    if (updateResponse.status === 401 || updateResponse.status === 403) {
      return unauthorizedResponse();
    }
    if (!updateResponse.ok) {
      console.error('[member-auth/profile/picture] CMS profile update failed:', updateResponse.status);
      return memberAuthJson({ error: 'The image uploaded, but could not be linked to your profile.' }, 502);
    }

    const updatedBody = record(await readCmsJson(updateResponse));
    const user = toActiveMemberIdentity(updatedBody?.doc);
    if (!user) {
      throw new Error('CMS returned an invalid member profile after picture upload.');
    }

    return memberAuthJson({ user });
  } catch (error: unknown) {
    console.error('[member-auth/profile/picture] Picture upload failed:', error);
    return memberAuthJson({ error: 'Your profile picture could not be uploaded. Please try again.' }, 502);
  }
}

export async function DELETE(request: Request) {
  if (isCrossOriginRequest(request)) {
    return memberAuthJson({ error: 'Cross-origin profile updates are not allowed.' }, 403);
  }

  try {
    const session = await getMemberSession();
    if (!session) {
      return memberAuthJson(
        { error: 'Sign in with an active member account to update your profile picture.' },
        401,
      );
    }

    const response = await updateMemberPicture(session.token, session.user.id, null);
    if (response.status === 401 || response.status === 403) {
      return unauthorizedResponse();
    }
    if (!response.ok) {
      console.error('[member-auth/profile/picture] CMS profile picture removal failed:', response.status);
      return memberAuthJson({ error: 'Your profile picture could not be removed. Please try again.' }, 502);
    }

    const body = record(await readCmsJson(response));
    const user = toActiveMemberIdentity(body?.doc);
    if (!user) {
      throw new Error('CMS returned an invalid member profile after picture removal.');
    }

    return memberAuthJson({ user });
  } catch (error: unknown) {
    console.error('[member-auth/profile/picture] Picture removal failed:', error);
    return memberAuthJson({ error: 'Your profile picture could not be removed. Please try again.' }, 502);
  }
}
