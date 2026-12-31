'use client';

import { useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react';

type ForgotPasswordResponse = {
  error?: unknown;
  message?: unknown;
};

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/member-auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      let result: ForgotPasswordResponse;
      try {
        result = await response.json() as ForgotPasswordResponse;
      } catch {
        throw new Error('The password reset service returned an invalid response.');
      }

      if (!response.ok) {
        throw new Error(
          typeof result.error === 'string'
            ? result.error
            : 'Password reset is temporarily unavailable. Please try again.',
        );
      }

      setMessage(
        typeof result.message === 'string'
          ? result.message
          : 'If an account exists for that email, we’ll send a password reset link.',
      );
      setEmail('');
    } catch (submitError: unknown) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Password reset is temporarily unavailable. Please try again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <Link
          href="/signin"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-600 transition hover:text-rose-700"
        >
          <ArrowLeft aria-hidden="true" size={17} />
          Back to sign in
        </Link>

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
            Forgot your password?
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            Enter your member account email and we’ll send a reset link if an account exists.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">
            {error}
          </div>
        )}
        {message && (
          <div className="mb-5 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800" role="status">
            <CheckCircle2 aria-hidden="true" className="mt-0.5 shrink-0" size={17} />
            <p>{message}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="reset-email" className="mb-1.5 block text-sm font-medium text-gray-700">
              Email address
            </label>
            <div className="relative">
              <Mail aria-hidden="true" size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                id="reset-email"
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

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-rose-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting && <Loader2 aria-hidden="true" className="animate-spin" size={17} />}
            {isSubmitting ? 'Sending reset link…' : 'Send reset link'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-600">
          Remembered your password?{' '}
          <Link href="/signin" className="font-semibold text-rose-700 hover:text-rose-800">
            Sign in
          </Link>
        </p>
      </section>
    </main>
  );
}
