'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, Loader2 } from 'lucide-react';

type PasswordResetFormProps = {
  token: string;
};

type ResetPasswordResponse = {
  error?: unknown;
  message?: unknown;
};

export function PasswordResetForm({ token }: PasswordResetFormProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [isComplete, setIsComplete] = useState(false);

  const requirements = useMemo(() => ({
    length: password.length >= 8 && password.length <= 40,
    uppercase: /[A-Z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
    matching: password.length > 0 && password === confirmPassword,
  }), [password, confirmPassword]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!token) {
      setError('This reset link is missing or invalid. Request a new link to continue.');
      return;
    }
    if (
      !requirements.length ||
      !requirements.uppercase ||
      !requirements.number ||
      !requirements.special ||
      !requirements.matching
    ) {
      setError('Check the password requirements and make sure both passwords match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/member-auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
      });

      let result: ResetPasswordResponse;
      try {
        result = await response.json() as ResetPasswordResponse;
      } catch {
        throw new Error('The password reset service returned an invalid response.');
      }
      if (!response.ok) {
        throw new Error(
          typeof result.error === 'string'
            ? result.error
            : 'Your password could not be reset. Request a new link and try again.',
        );
      }

      setMessage(
        typeof result.message === 'string'
          ? result.message
          : 'Your password has been reset. You can now sign in.',
      );
      setPassword('');
      setConfirmPassword('');
      setIsComplete(true);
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

  const requirementLabels: Array<[keyof typeof requirements, string]> = [
    ['length', '8–40 characters'],
    ['uppercase', 'At least one uppercase letter'],
    ['number', 'At least one number'],
    ['special', 'At least one special character'],
    ['matching', 'Passwords match'],
  ];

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
            Reset your password
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            Choose a new password for your member account.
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
        {!token && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">
            This reset link is missing or invalid. Request a new link to continue.
          </div>
        )}

        {isComplete ? (
          <Link
            href="/signin"
            className="inline-flex w-full items-center justify-center rounded-lg bg-rose-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-rose-800"
          >
            Sign in
          </Link>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="new-password" className="mb-1.5 block text-sm font-medium text-gray-700">
                New password
              </label>
              <div className="relative">
                <Lock aria-hidden="true" size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  id="new-password"
                  type={isPasswordVisible ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={40}
                  required
                  disabled={!token || isSubmitting}
                  className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-9 pr-11 text-sm text-gray-900 outline-none transition focus:border-rose-500 focus:ring-2 focus:ring-rose-100 disabled:bg-gray-100"
                />
                <button
                  type="button"
                  onClick={() => setIsPasswordVisible((visible) => !visible)}
                  aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
                  disabled={!token || isSubmitting}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 transition hover:text-gray-800 disabled:cursor-not-allowed"
                >
                  {isPasswordVisible
                    ? <EyeOff aria-hidden="true" size={17} />
                    : <Eye aria-hidden="true" size={17} />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirm-password" className="mb-1.5 block text-sm font-medium text-gray-700">
                Confirm new password
              </label>
              <input
                id="confirm-password"
                type={isPasswordVisible ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                minLength={8}
                maxLength={40}
                required
                disabled={!token || isSubmitting}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-rose-500 focus:ring-2 focus:ring-rose-100 disabled:bg-gray-100"
              />
            </div>

            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
              <p className="mb-2 text-xs font-medium text-gray-600">Password requirements</p>
              <ul className="space-y-1 text-xs">
                {requirementLabels.map(([requirement, label]) => (
                  <li
                    key={requirement}
                    className={requirements[requirement] ? 'text-emerald-700' : 'text-gray-500'}
                  >
                    {requirements[requirement] ? '✓' : '•'} {label}
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="submit"
              disabled={!token || isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-rose-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && <Loader2 aria-hidden="true" className="animate-spin" size={17} />}
              {isSubmitting ? 'Resetting password…' : 'Reset password'}
            </button>
          </form>
        )}

        {!token && !isComplete && (
          <p className="mt-5 text-center text-sm text-gray-600">
            <Link href="/signin/forgot-password" className="font-semibold text-rose-700 hover:text-rose-800">
              Request a new reset link
            </Link>
          </p>
        )}
      </section>
    </main>
  );
}
