'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Pencil } from 'lucide-react';
import {
  notifyMemberIdentityChange,
  toMemberIdentity,
  type MemberIdentity,
} from '@/lib/memberAuth';
import type { SiteLanguage } from '@/lib/site-preferences';

const copy = {
  en: {
    title: 'Member profile',
    description: 'Manage the personal details associated with your member account.',
    loading: 'Loading your profile…',
    loadError: 'Your profile could not be loaded. Please try again.',
    retry: 'Try again',
    signInTitle: 'Sign in to manage your profile',
    signInDescription: 'Your member profile details are available after you sign in.',
    signIn: 'Sign in',
    signUp: 'Create a member account',
    firstName: 'First name',
    lastName: 'Last name',
    email: 'Email address',
    emailNote: 'Your email is used to sign in and cannot be changed here.',
    phone: 'Phone number',
    phoneOptional: 'Optional',
    pictureChoose: 'Change profile picture',
    pictureUploading: 'Uploading picture…',
    pictureRemove: 'Remove picture',
    pictureRemoving: 'Removing picture…',
    pictureHelp: 'JPG, PNG, WebP, GIF, or AVIF, up to 5 MB.',
    pictureTypeError: 'Use a JPG, PNG, WebP, GIF, or AVIF image.',
    pictureSizeError: 'Profile pictures must be 5 MB or smaller.',
    pictureUploaded: 'Your profile picture was updated.',
    pictureUploadError: 'Your profile picture could not be uploaded. Please try again.',
    pictureRemoved: 'Your profile picture was removed.',
    pictureRemoveError: 'Your profile picture could not be removed. Please try again.',
    save: 'Save profile',
    saving: 'Saving…',
    saved: 'Your profile was saved.',
    saveError: 'Your profile could not be saved. Please try again.',
  },
  tl: {
    title: 'Profile ng miyembro',
    description: 'Pamahalaan ang personal na detalye ng iyong member account.',
    loading: 'Kinukuha ang iyong profile…',
    loadError: 'Hindi makuha ang iyong profile. Subukan muli.',
    retry: 'Subukan muli',
    signInTitle: 'Mag-sign in para pamahalaan ang iyong profile',
    signInDescription: 'Makikita ang detalye ng iyong member profile pagkatapos mag-sign in.',
    signIn: 'Mag-sign in',
    signUp: 'Gumawa ng member account',
    firstName: 'Pangalan',
    lastName: 'Apelyido',
    email: 'Email address',
    emailNote: 'Ginagamit ang email para mag-sign in at hindi ito mababago rito.',
    phone: 'Numero ng telepono',
    phoneOptional: 'Opsyonal',
    pictureChoose: 'Palitan ang profile picture',
    pictureUploading: 'Ina-upload ang larawan…',
    pictureRemove: 'Alisin ang larawan',
    pictureRemoving: 'Inaalis ang larawan…',
    pictureHelp: 'JPG, PNG, WebP, GIF, o AVIF, hanggang 5 MB.',
    pictureTypeError: 'Gumamit ng JPG, PNG, WebP, GIF, o AVIF na larawan.',
    pictureSizeError: 'Dapat 5 MB o mas maliit ang profile picture.',
    pictureUploaded: 'Na-update ang profile picture mo.',
    pictureUploadError: 'Hindi na-upload ang profile picture. Subukan muli.',
    pictureRemoved: 'Naalis ang profile picture mo.',
    pictureRemoveError: 'Hindi naalis ang profile picture. Subukan muli.',
    save: 'I-save ang profile',
    saving: 'Sine-save…',
    saved: 'Na-save ang iyong profile.',
    saveError: 'Hindi na-save ang iyong profile. Subukan muli.',
  },
} as const;

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

function ProfileSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="mt-5 space-y-4">
      <span className="sr-only">{label}</span>
      <div className="flex items-center gap-4">
        <div aria-hidden="true" className="h-20 w-20 animate-pulse rounded-full bg-gray-200" />
        <div aria-hidden="true" className="h-4 w-36 animate-pulse rounded bg-gray-200" />
      </div>
      <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <div className="h-4 w-20 animate-pulse rounded bg-gray-200" />
          <div className="h-11 animate-pulse rounded-lg bg-gray-100" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-20 animate-pulse rounded bg-gray-200" />
          <div className="h-11 animate-pulse rounded-lg bg-gray-100" />
        </div>
      </div>
      <div className="space-y-2">
        <div aria-hidden="true" className="h-4 w-28 animate-pulse rounded bg-gray-200" />
        <div aria-hidden="true" className="h-11 animate-pulse rounded-lg bg-gray-100" />
        <div aria-hidden="true" className="h-3 w-64 max-w-full animate-pulse rounded bg-gray-100" />
      </div>
      <div className="space-y-2">
        <div aria-hidden="true" className="h-4 w-28 animate-pulse rounded bg-gray-200" />
        <div aria-hidden="true" className="h-11 animate-pulse rounded-lg bg-gray-100" />
      </div>
      <div aria-hidden="true" className="h-10 w-32 animate-pulse rounded-lg bg-gray-200" />
    </div>
  );
}

const inputClassName =
  'w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-rose-500 focus:ring-2 focus:ring-rose-100 disabled:bg-gray-100';

export function MemberProfileSettings({ language }: { language: SiteLanguage }) {
  const text = copy[language];
  const [profile, setProfile] = useState<MemberIdentity | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPicture, setIsUploadingPicture] = useState(false);
  const [isRemovingPicture, setIsRemovingPicture] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const pictureInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      setIsLoading(true);
      setLoadError(false);
      try {
        const response = await fetch('/api/member-auth/session', { cache: 'no-store' });
        const body: unknown = await response.json();
        if (!response.ok) {
          const message = record(body)?.error;
          throw new Error(typeof message === 'string' ? message : text.loadError);
        }
        if (!cancelled) {
          const user = toMemberIdentity(record(body)?.user);
          setProfile(user);
          notifyMemberIdentityChange(user);
        }
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadProfile();
    return () => {
      cancelled = true;
    };
  }, [loadAttempt, text.loadError]);

  async function updatePicture(file: File | null) {
    if (!file) return;

    const allowedTypes = new Set([
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'image/avif',
    ]);
    if (!allowedTypes.has(file.type)) {
      setFeedback({ kind: 'error', text: text.pictureTypeError });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ kind: 'error', text: text.pictureSizeError });
      return;
    }

    setIsUploadingPicture(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/member-auth/profile/picture', {
        method: 'POST',
        body: formData,
      });
      const body: unknown = await response.json();
      const payload = record(body);
      if (!response.ok) {
        const message = payload?.error;
        throw new Error(typeof message === 'string' ? message : text.pictureUploadError);
      }

      const updatedProfile = toMemberIdentity(payload?.user);
      if (!updatedProfile) throw new Error(text.pictureUploadError);
      setProfile(updatedProfile);
      notifyMemberIdentityChange(updatedProfile);
      setFeedback({ kind: 'success', text: text.pictureUploaded });
    } catch (error: unknown) {
      setFeedback({
        kind: 'error',
        text: error instanceof Error ? error.message : text.pictureUploadError,
      });
    } finally {
      setIsUploadingPicture(false);
    }
  }

  async function removePicture() {
    setIsRemovingPicture(true);
    setFeedback(null);
    try {
      const response = await fetch('/api/member-auth/profile/picture', { method: 'DELETE' });
      const body: unknown = await response.json();
      const payload = record(body);
      if (!response.ok) {
        const message = payload?.error;
        throw new Error(typeof message === 'string' ? message : text.pictureRemoveError);
      }

      const updatedProfile = toMemberIdentity(payload?.user);
      if (!updatedProfile) throw new Error(text.pictureRemoveError);
      setProfile(updatedProfile);
      notifyMemberIdentityChange(updatedProfile);
      setFeedback({ kind: 'success', text: text.pictureRemoved });
    } catch (error: unknown) {
      setFeedback({
        kind: 'error',
        text: error instanceof Error ? error.message : text.pictureRemoveError,
      });
    } finally {
      setIsRemovingPicture(false);
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;

    setIsSaving(true);
    setFeedback(null);
    try {
      const response = await fetch('/api/member-auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: profile.firstName,
          lastName: profile.lastName,
          phone: profile.phone,
        }),
      });
      const body: unknown = await response.json();
      const payload = record(body);
      if (!response.ok) {
        const message = payload?.error;
        throw new Error(typeof message === 'string' ? message : text.saveError);
      }

      const updatedProfile = toMemberIdentity(payload?.user);
      if (!updatedProfile) {
        throw new Error(text.saveError);
      }
      setProfile(updatedProfile);
      notifyMemberIdentityChange(updatedProfile);
      setFeedback({ kind: 'success', text: text.saved });
    } catch (error: unknown) {
      setFeedback({
        kind: 'error',
        text: error instanceof Error ? error.message : text.saveError,
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section
      aria-labelledby="member-profile-heading"
      aria-busy={isLoading || isSaving || isUploadingPicture || isRemovingPicture}
      className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <h2 id="member-profile-heading" className="text-lg font-semibold text-gray-950">
        {text.title}
      </h2>
      <p className="mt-2 text-sm leading-6 text-gray-600">{text.description}</p>

      {isLoading ? (
        <ProfileSkeleton label={text.loading} />
      ) : loadError ? (
        <div className="mt-5">
          <p className="text-sm text-red-700" role="alert">{text.loadError}</p>
          <button
            type="button"
            onClick={() => setLoadAttempt((attempt) => attempt + 1)}
            className="mt-3 rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50"
          >
            {text.retry}
          </button>
        </div>
      ) : profile ? (
        <form onSubmit={saveProfile} className="mt-5 space-y-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              aria-label={isUploadingPicture ? text.pictureUploading : text.pictureChoose}
              aria-busy={isUploadingPicture}
              title={isUploadingPicture ? text.pictureUploading : text.pictureChoose}
              disabled={isUploadingPicture || isRemovingPicture || isSaving}
              onClick={() => pictureInputRef.current?.click()}
              className="group relative h-20 w-20 shrink-0 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-wait"
            >
              {profile.profilePicture ? (
                <Image
                  src={profile.profilePicture.url}
                  alt=""
                  width={80}
                  height={80}
                  unoptimized
                  className="h-20 w-20 rounded-full border border-gray-200 object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="grid h-20 w-20 place-items-center rounded-full border border-gray-200 bg-gray-100 text-xl font-semibold text-gray-500"
                >
                  {profile.firstName.slice(0, 1).toUpperCase()}
                  {profile.lastName.slice(0, 1).toUpperCase()}
                </span>
              )}
              <span className="absolute bottom-0 right-0 grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-gray-800 text-white transition group-hover:bg-rose-700">
                <Pencil aria-hidden="true" size={13} />
              </span>
            </button>
            <p className="text-sm text-gray-600">
              {profile.profilePicture?.alt ?? `${profile.firstName} ${profile.lastName}`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={pictureInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              className="sr-only"
              disabled={isUploadingPicture || isRemovingPicture || isSaving}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0] ?? null;
                event.currentTarget.value = '';
                void updatePicture(file);
              }}
            />
            {profile.profilePicture && (
              <button
                type="button"
                onClick={removePicture}
                disabled={isUploadingPicture || isRemovingPicture || isSaving}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isRemovingPicture ? text.pictureRemoving : text.pictureRemove}
              </button>
            )}
            <span
              role={isUploadingPicture || isRemovingPicture ? 'status' : undefined}
              className="text-xs text-gray-500"
            >
              {isUploadingPicture
                ? text.pictureUploading
                : isRemovingPicture
                  ? text.pictureRemoving
                  : text.pictureHelp}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="member-profile-first-name" className="mb-1.5 block text-sm font-medium text-gray-700">
                {text.firstName}
              </label>
              <input
                id="member-profile-first-name"
                autoComplete="given-name"
                required
                maxLength={80}
                value={profile.firstName}
                onChange={(event) => setProfile({ ...profile, firstName: event.target.value })}
                disabled={isSaving}
                className={inputClassName}
              />
            </div>
            <div>
              <label htmlFor="member-profile-last-name" className="mb-1.5 block text-sm font-medium text-gray-700">
                {text.lastName}
              </label>
              <input
                id="member-profile-last-name"
                autoComplete="family-name"
                required
                maxLength={80}
                value={profile.lastName}
                onChange={(event) => setProfile({ ...profile, lastName: event.target.value })}
                disabled={isSaving}
                className={inputClassName}
              />
            </div>
          </div>

          <div>
            <label htmlFor="member-profile-email" className="mb-1.5 block text-sm font-medium text-gray-700">
              {text.email}
            </label>
            <input
              id="member-profile-email"
              type="email"
              value={profile.email}
              readOnly
              className={`${inputClassName} bg-gray-50 text-gray-600`}
            />
            <p className="mt-1.5 text-xs text-gray-500">{text.emailNote}</p>
          </div>

          <div>
            <label htmlFor="member-profile-phone" className="mb-1.5 block text-sm font-medium text-gray-700">
              {text.phone} <span className="font-normal text-gray-500">({text.phoneOptional})</span>
            </label>
            <input
              id="member-profile-phone"
              type="tel"
              autoComplete="tel"
              maxLength={40}
              value={profile.phone}
              onChange={(event) => setProfile({ ...profile, phone: event.target.value })}
              disabled={isSaving}
              className={inputClassName}
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? text.saving : text.save}
            </button>
            {feedback && (
              <p
                role={feedback.kind === 'error' ? 'alert' : 'status'}
                className={`text-sm ${feedback.kind === 'error' ? 'text-red-700' : 'text-green-700'}`}
              >
                {feedback.text}
              </p>
            )}
          </div>
        </form>
      ) : (
        <div className="mt-5 rounded-xl bg-gray-50 p-4">
          <p className="font-medium text-gray-900">{text.signInTitle}</p>
          <p className="mt-1 text-sm text-gray-600">{text.signInDescription}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href="/signin?redirect=%2Fsettings"
              className="rounded-lg bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-800"
            >
              {text.signIn}
            </Link>
            <Link
              href="/signup?redirect=%2Fsettings"
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-white"
            >
              {text.signUp}
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
