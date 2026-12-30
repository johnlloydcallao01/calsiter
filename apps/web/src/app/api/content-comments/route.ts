import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCmsApiUrl } from '@/lib/cmsApi';
import { COMMENT_CONTENT_TYPES, type PublicComment } from '@/lib/memberAuth';
import {
  getMemberSession,
  isCrossOriginRequest,
  memberAuthJson,
  MemberRequestBodyError,
  readCmsJson,
  readMemberRequestBody,
  clearMemberAuthCookie,
} from '@/lib/memberAuthServer';

const contentIdSchema = z.coerce.number().int().positive().safe();
const commentSchema = z.object({
  id: z.number().int().positive(),
  content: z.string().min(1).max(2000),
  authorName: z.string().min(1).max(161),
  createdAt: z.string().min(1),
}).passthrough();
const commentSubmissionSchema = z.object({
  contentType: z.enum(COMMENT_CONTENT_TYPES),
  contentId: z.number().int().positive().safe(),
  content: z.string().trim().min(1).max(2000),
}).strict();

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function toPublicComment(value: unknown): PublicComment | null {
  const parsed = commentSchema.safeParse(value);
  if (!parsed.success) return null;

  return {
    id: parsed.data.id,
    content: parsed.data.content,
    authorName: parsed.data.authorName,
    createdAt: parsed.data.createdAt,
  };
}

export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const contentType = z.enum(COMMENT_CONTENT_TYPES).safeParse(searchParams.get('contentType'));
  const contentId = contentIdSchema.safeParse(searchParams.get('contentId'));
  if (!contentType.success || !contentId.success) {
    return memberAuthJson({ error: 'A valid contentType and contentId are required.' }, 400);
  }

  try {
    const query = new URLSearchParams({
      contentType: contentType.data,
      contentId: String(contentId.data),
    });
    const response = await fetch(`${getCmsApiUrl()}/public-comments?${query.toString()}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      if (response.status === 404) {
        try {
          const errorBody = record(await readCmsJson(response));
          if (errorBody?.code === 'PUBLISHED_CONTENT_NOT_FOUND') {
            return memberAuthJson({ error: 'Published content not found.' }, 404);
          }
        } catch {
          console.error('[content-comments] CMS returned an unreadable 404 response.');
        }
      }
      console.error('[content-comments] CMS read failed:', response.status);
      return memberAuthJson({ error: 'Comments could not be loaded. Please try again.' }, 502);
    }

    const body = record(await readCmsJson(response));
    const docs = body?.docs;
    if (!Array.isArray(docs)) {
      throw new Error('CMS returned an invalid comments response.');
    }

    const comments = docs.map(toPublicComment);
    if (comments.some((comment) => comment === null)) {
      throw new Error('CMS returned a malformed comment.');
    }

    return memberAuthJson({ comments });
  } catch (error: unknown) {
    console.error('[content-comments] Could not load comments:', error);
    return memberAuthJson({ error: 'Comments could not be loaded. Please try again.' }, 502);
  }
}

export async function POST(request: Request) {
  if (isCrossOriginRequest(request)) {
    return memberAuthJson({ error: 'Cross-origin comment requests are not allowed.' }, 403);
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

  const parsed = commentSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return memberAuthJson({ error: 'Write a comment of up to 2,000 characters.' }, 400);
  }

  try {
    const session = await getMemberSession();
    if (!session) {
      return memberAuthJson({ error: 'Sign in with an active member account to comment.' }, 401);
    }

    const response = await fetch(`${getCmsApiUrl()}/comments`, {
      method: 'POST',
      headers: {
        Authorization: `JWT ${session.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contentType: parsed.data.contentType,
        contentId: parsed.data.contentId,
        content: parsed.data.content,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });

    if (response.status === 401 || response.status === 403) {
      const unauthorized = memberAuthJson(
        { error: 'Sign in with an active member account to comment.' },
        401,
      );
      clearMemberAuthCookie(unauthorized);
      return unauthorized;
    }
    if (response.status === 400) {
      return memberAuthJson({ error: 'Comments can only be added to published content.' }, 400);
    }
    if (!response.ok) {
      console.error('[content-comments] CMS comment creation failed:', response.status);
      return memberAuthJson({ error: 'Your comment could not be posted. Please try again.' }, 502);
    }

    const bodyRecord = record(await readCmsJson(response));
    const comment = toPublicComment(bodyRecord?.doc ?? bodyRecord);
    if (!comment) {
      throw new Error('CMS returned a malformed created comment.');
    }

    return memberAuthJson({ comment }, 201);
  } catch (error: unknown) {
    console.error('[content-comments] Comment submission failed:', error);
    return memberAuthJson({ error: 'Your comment could not be posted. Please try again.' }, 502);
  }
}
