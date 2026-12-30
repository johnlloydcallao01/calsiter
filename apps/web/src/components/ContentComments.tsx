'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, LogOut, MessageCircle, Send } from 'lucide-react';
import {
  notifyMemberIdentityChange,
  type CommentContentType,
  type MemberIdentity,
  type PublicComment,
} from '@/lib/memberAuth';

type ContentCommentsProps = {
  contentType: CommentContentType;
  contentId: number;
  returnPath: string;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

async function readResponse(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    throw new Error('The server returned an invalid response.');
  }
}

function getErrorMessage(value: unknown, fallback: string): string {
  const message = asRecord(value)?.error;
  return typeof message === 'string' ? message : fallback;
}

function isMemberIdentity(value: unknown): value is MemberIdentity {
  const user = asRecord(value);
  return Boolean(
    user &&
      typeof user.id === 'number' &&
      typeof user.firstName === 'string' &&
      typeof user.lastName === 'string' &&
      typeof user.email === 'string' &&
      user.role === 'member',
  );
}

function isPublicComment(value: unknown): value is PublicComment {
  const comment = asRecord(value);
  return Boolean(
    comment &&
      typeof comment.id === 'number' &&
      typeof comment.content === 'string' &&
      typeof comment.authorName === 'string' &&
      typeof comment.createdAt === 'string',
  );
}

function formatCommentDate(value: string): string | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(date);
}

export function ContentComments({ contentType, contentId, returnPath }: ContentCommentsProps) {
  const [comments, setComments] = useState<PublicComment[]>([]);
  const [member, setMember] = useState<MemberIdentity | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSessionLoading, setIsSessionLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [sessionError, setSessionError] = useState('');
  const [commentError, setCommentError] = useState('');
  const [commentText, setCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const returnTo = `${returnPath}#comments`;
  const signInHref = `/signin?redirect=${encodeURIComponent(returnTo)}`;
  const signUpHref = `/signup?redirect=${encodeURIComponent(returnTo)}`;

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadComments() {
      try {
        const query = new URLSearchParams({
          contentType,
          contentId: String(contentId),
        });
        const response = await fetch(`/api/content-comments?${query.toString()}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        const body = await readResponse(response);
        if (!response.ok) {
          throw new Error(getErrorMessage(body, 'Comments could not be loaded.'));
        }

        const docs = asRecord(body)?.comments;
        if (!Array.isArray(docs) || !docs.every(isPublicComment)) {
          throw new Error('The comments response was invalid.');
        }
        if (active) setComments(docs);
      } catch (error: unknown) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        if (active) {
          setLoadError(error instanceof Error ? error.message : 'Comments could not be loaded.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    async function loadMemberSession() {
      try {
        const response = await fetch('/api/member-auth/session', {
          cache: 'no-store',
          signal: controller.signal,
        });
        const body = await readResponse(response);
        if (!response.ok) {
          throw new Error(getErrorMessage(body, 'Member sign-in status could not be checked.'));
        }

        const user = asRecord(body)?.user;
        if (user !== null && !isMemberIdentity(user)) {
          throw new Error('The member session response was invalid.');
        }
        if (active) setMember(user);
      } catch (error: unknown) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        if (active) {
          setSessionError(
            error instanceof Error ? error.message : 'Member sign-in status could not be checked.',
          );
        }
      } finally {
        if (active) setIsSessionLoading(false);
      }
    }

    void Promise.all([loadComments(), loadMemberSession()]);
    return () => {
      active = false;
      controller.abort();
    };
  }, [contentId, contentType]);

  async function submitComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCommentError('');
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/content-comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contentType, contentId, content: commentText }),
      });
      const body = await readResponse(response);
      if (!response.ok) {
        if (response.status === 401) {
          setMember(null);
          notifyMemberIdentityChange(null);
        }
        throw new Error(getErrorMessage(body, 'Your comment could not be posted.'));
      }

      const comment = asRecord(body)?.comment;
      if (!isPublicComment(comment)) {
        throw new Error('The server returned an invalid comment.');
      }
      setComments((current) => [comment, ...current]);
      setCommentText('');
    } catch (error: unknown) {
      setCommentError(error instanceof Error ? error.message : 'Your comment could not be posted.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function signOut() {
    setSessionError('');
    setIsSigningOut(true);
    try {
      const response = await fetch('/api/member-auth/logout', { method: 'POST' });
      const body = await readResponse(response);
      if (!response.ok) {
        throw new Error(getErrorMessage(body, 'Sign out could not be completed.'));
      }
      setMember(null);
      notifyMemberIdentityChange(null);
      setCommentText('');
    } catch (error: unknown) {
      setSessionError(error instanceof Error ? error.message : 'Sign out could not be completed.');
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <section
      id="comments"
      aria-labelledby="comments-title"
      className="mt-10 w-full px-[10px] pb-8"
    >
      <div className="border-t border-gray-200 pt-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-rose-50 text-rose-700">
            <MessageCircle aria-hidden="true" size={19} />
          </span>
          <div>
            <h2 id="comments-title" className="text-xl font-bold text-gray-950 sm:text-2xl">
              Comments
            </h2>
            <p className="text-sm text-gray-600">
              {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
            </p>
          </div>
        </div>

        {isSessionLoading ? (
          <div className="mb-6 flex items-center gap-2 text-sm text-gray-500" role="status">
            <Loader2 aria-hidden="true" className="animate-spin" size={16} />
            Checking member sign-in…
          </div>
        ) : member ? (
          <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-gray-700">
                Commenting as{' '}
                <span className="font-semibold text-gray-950">
                  {[member.firstName, member.lastName].filter(Boolean).join(' ')}
                </span>
              </p>
              <button
                type="button"
                onClick={signOut}
                disabled={isSigningOut}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 transition hover:text-rose-700 disabled:opacity-60"
              >
                {isSigningOut ? (
                  <Loader2 aria-hidden="true" className="animate-spin" size={15} />
                ) : (
                  <LogOut aria-hidden="true" size={15} />
                )}
                Sign out
              </button>
            </div>
            <form onSubmit={submitComment}>
              <label htmlFor="content-comment" className="sr-only">
                Write a comment
              </label>
              <textarea
                id="content-comment"
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                rows={4}
                maxLength={2000}
                required
                placeholder="Share your thoughts…"
                className="w-full resize-y rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-100"
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-gray-500">{commentText.length}/2000</span>
                <button
                  type="submit"
                  disabled={isSubmitting || !commentText.trim()}
                  className="inline-flex items-center gap-2 rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {isSubmitting ? (
                    <Loader2 aria-hidden="true" className="animate-spin" size={16} />
                  ) : (
                    <Send aria-hidden="true" size={15} />
                  )}
                  Post comment
                </button>
              </div>
              {commentError && (
                <p className="mt-3 text-sm text-red-700" role="alert">
                  {commentError}
                </p>
              )}
            </form>
          </div>
        ) : (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rose-100 bg-rose-50/70 p-4 sm:p-5">
            <div>
              <p className="font-semibold text-gray-900">Join the conversation</p>
              <p className="mt-1 text-sm text-gray-600">
                Sign in or create a member account to leave a comment.
              </p>
              {sessionError && (
                <p className="mt-2 text-sm text-red-700" role="alert">
                  {sessionError}
                </p>
              )}
            </div>
            <div className="flex shrink-0 gap-2">
              <Link
                href={signInHref}
                className="rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm font-semibold text-gray-800 transition hover:border-rose-300 hover:text-rose-700"
              >
                Sign in
              </Link>
              <Link
                href={signUpHref}
                className="rounded-lg bg-rose-700 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-rose-800"
              >
                Sign up
              </Link>
            </div>
          </div>
        )}

        {loadError && (
          <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
            {loadError}
          </p>
        )}

        {isLoading ? (
          <div className="space-y-3" aria-label="Loading comments">
            <div className="h-20 animate-pulse rounded-xl bg-gray-100" />
            <div className="h-20 animate-pulse rounded-xl bg-gray-100" />
          </div>
        ) : comments.length > 0 ? (
          <ol className="space-y-3">
            {comments.map((comment) => (
              <li key={comment.id} className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-gray-900">{comment.authorName}</span>
                  {formatCommentDate(comment.createdAt) && (
                    <time
                      dateTime={comment.createdAt}
                      className="text-xs text-gray-500"
                    >
                      {formatCommentDate(comment.createdAt)}
                    </time>
                  )}
                </div>
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-700">
                  {comment.content}
                </p>
              </li>
            ))}
          </ol>
        ) : !loadError ? (
          <p className="rounded-xl border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-600">
            No comments yet. Be the first to share your thoughts.
          </p>
        ) : null}
      </div>
    </section>
  );
}
