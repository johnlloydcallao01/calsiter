'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react';
import {
  notifyMemberIdentityChange,
  safeInternalRedirect,
  toMemberIdentity,
} from '@/lib/memberAuth';

type MemberAuthFormProps = {
  mode: 'signin' | 'signup';
  redirectTo?: string;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

export function MemberAuthForm({ mode, redirectTo }: MemberAuthFormProps) {
  const router = useRouter();
  const isSignup = mode === 'signup';
  const hasReturnTo = Boolean(redirectTo);
  const returnTo = safeInternalRedirect(redirectTo);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const switchHref = `${isSignup ? '/signin' : '/signup'}?redirect=${encodeURIComponent(returnTo)}`;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (isSignup && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/member-auth/${isSignup ? 'register' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isSignup ? { firstName, lastName } : {}),
          email,
          password,
        }),
      });

      let body: unknown;
      try {
        body = (await response.json()) as unknown;
      } catch {
        throw new Error('The sign-in service returned an invalid response.');
      }

      if (!response.ok) {
        const message = asRecord(body)?.error;
        throw new Error(typeof message === 'string' ? message : 'Authentication could not be completed.');
      }

      const user = toMemberIdentity(asRecord(body)?.user);
      if (!user) {
        throw new Error('The sign-in service returned an invalid member profile.');
      }
      notifyMemberIdentityChange(user);
      router.replace(returnTo);
    } catch (submitError: unknown) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Authentication could not be completed. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10">
      <div className="w-full max-w-md">
        <Link
          href={returnTo}
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-600 transition hover:text-rose-700"
        >
          <ArrowLeft aria-hidden="true" size={17} />
          {hasReturnTo ? 'Back to article' : 'Back to Calsiter'}
        </Link>

        <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 text-center">
            <Image
              src="/logo.png?v=6ab0628a905f"
              alt="Calsiter"
              width={56}
              height={56}
              className="mx-auto mb-3 object-contain"
              priority
            />
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rose-700">
              Calsiter community
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-gray-950">
              {isSignup ? 'Create your member account' : 'Welcome back'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">
              {isSignup
                ? 'Join the conversation on articles that matter to your business.'
                : 'Sign in with your member account to comment on this article.'}
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="first-name" className="mb-1.5 block text-sm font-medium text-gray-700">
                    First name
                  </label>
                  <div className="relative">
                    <User aria-hidden="true" size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      id="first-name"
                      value={firstName}
                      onChange={(event) => setFirstName(event.target.value)}
                      autoComplete="given-name"
                      maxLength={80}
                      required
                      disabled={isSubmitting}
                      className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-9 pr-3 text-sm text-gray-900 outline-none transition focus:border-rose-500 focus:ring-2 focus:ring-rose-100 disabled:bg-gray-100"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="last-name" className="mb-1.5 block text-sm font-medium text-gray-700">
                    Last name
                  </label>
                  <input
                    id="last-name"
                    value={lastName}
                    onChange={(event) => setLastName(event.target.value)}
                    autoComplete="family-name"
                    maxLength={80}
                    required
                    disabled={isSubmitting}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-rose-500 focus:ring-2 focus:ring-rose-100 disabled:bg-gray-100"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="member-email" className="mb-1.5 block text-sm font-medium text-gray-700">
                Email address
              </label>
              <div className="relative">
                <Mail aria-hidden="true" size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  id="member-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  maxLength={254}
                  required
                  disabled={isSubmitting}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-9 pr-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-rose-500 focus:ring-2 focus:ring-rose-100 disabled:bg-gray-100"
                />
              </div>
            </div>

            <div>
              <label htmlFor="member-password" className="mb-1.5 block text-sm font-medium text-gray-700">
                Password
              </label>
              <div className="relative">
                <Lock aria-hidden="true" size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  id="member-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  minLength={isSignup ? 8 : 1}
                  maxLength={128}
                  required
                  disabled={isSubmitting}
                  className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-9 pr-11 text-sm text-gray-900 outline-none transition focus:border-rose-500 focus:ring-2 focus:ring-rose-100 disabled:bg-gray-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 transition hover:text-gray-800"
                >
                  {showPassword ? <EyeOff aria-hidden="true" size={17} /> : <Eye aria-hidden="true" size={17} />}
                </button>
              </div>
              {isSignup && <p className="mt-1.5 text-xs text-gray-500">Use at least 8 characters.</p>}
            </div>

            {isSignup && (
              <div>
                <label htmlFor="confirm-password" className="mb-1.5 block text-sm font-medium text-gray-700">
                  Confirm password
                </label>
                <input
                  id="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  required
                  disabled={isSubmitting}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-rose-500 focus:ring-2 focus:ring-rose-100 disabled:bg-gray-100"
                />
              </div>
            )}

            {!isSignup && (
            <div className="-mt-1 text-right">
              <Link
                href="/signin/forgot-password"
                className="text-sm font-medium text-rose-700 hover:text-rose-800"
              >
                Forgot password?
              </Link>
            </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-rose-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && <Loader2 aria-hidden="true" className="animate-spin" size={17} />}
              {isSubmitting ? 'Please wait…' : isSignup ? 'Create account' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-600">
            {isSignup ? 'Already a member?' : 'New to the community?'}{' '}
            <Link href={switchHref} className="font-semibold text-rose-700 hover:text-rose-800">
              {isSignup ? 'Sign in' : 'Create an account'}
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
