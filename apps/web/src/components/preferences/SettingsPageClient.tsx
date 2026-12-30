'use client';

import { useState } from 'react';
import { Settings2 } from 'lucide-react';
import { useSitePreferences } from './SitePreferencesProvider';
import { MemberProfileSettings } from './MemberProfileSettings';
import type {
  MotionPreference,
  SiteLanguage,
  SitePreferences,
  SiteTheme,
} from '@/lib/site-preferences';

const copy = {
  en: {
    eyebrow: 'YOUR EXPERIENCE',
    title: 'Settings',
    description: 'Manage the preferences saved in this browser.',
    privacy: 'Privacy and cookies',
    privacyDescription:
      'Optional analytics and marketing storage are off unless you choose to allow them. Calsiter currently does not load analytics or advertising trackers on these public pages.',
    analytics: 'Optional analytics',
    analyticsDescription: 'Allow analytics storage and measurement when available.',
    marketing: 'Optional marketing',
    marketingDescription: 'Allow advertising or marketing storage when available.',
    unavailable: 'No optional analytics or marketing trackers are currently active.',
    appearance: 'Appearance',
    theme: 'Color theme',
    system: 'Use device setting',
    light: 'Light',
    dark: 'Dark',
    accessibility: 'Accessibility',
    motion: 'Motion',
    motionSystem: 'Follow device setting',
    motionReduce: 'Always reduce motion',
    motionNote:
      'The site always honors your device’s reduced-motion setting. You can also choose to reduce motion on every device.',
    language: 'Language',
    languageDescription:
      'This settings screen is available in English and Tagalog. Other public pages and published content are currently in English.',
    english: 'English',
    tagalog: 'Tagalog',
    reset: 'Reset preferences',
    resetDescription:
      'Restore defaults for this site in this browser. This does not clear sign-in data or other browser storage.',
    resetButton: 'Restore defaults',
    saved: 'Preference saved in this browser.',
    resetDone: 'Preferences restored to defaults.',
    saveError: 'The preference could not be saved.',
    confirmReset: 'Reset all site preferences to their defaults?',
  },
  tl: {
    eyebrow: 'IYONG KARANASAN',
    title: 'Mga Setting',
    description: 'Pamahalaan ang mga kagustuhang naka-save sa browser na ito.',
    privacy: 'Privacy at cookies',
    privacyDescription:
      'Naka-off ang opsyonal na analytics at marketing storage maliban kung papayagan mo. Sa ngayon, walang analytics o advertising tracker na nilo-load sa mga pampublikong pahinang ito.',
    analytics: 'Opsyonal na analytics',
    analyticsDescription: 'Payagan ang analytics storage at pagsukat kapag mayroon na nito.',
    marketing: 'Opsyonal na marketing',
    marketingDescription: 'Payagan ang advertising o marketing storage kapag mayroon na nito.',
    unavailable: 'Wala pang aktibong opsyonal na analytics o marketing tracker.',
    appearance: 'Hitsura',
    theme: 'Tema ng kulay',
    system: 'Sundin ang setting ng device',
    light: 'Maliwanag',
    dark: 'Madilim',
    accessibility: 'Accessibility',
    motion: 'Galaw',
    motionSystem: 'Sundin ang setting ng device',
    motionReduce: 'Palaging bawasan ang galaw',
    motionNote:
      'Palaging sinusunod ng site ang setting ng device mo para bawasan ang galaw. Maaari mo ring piliing bawasan ito sa lahat ng device.',
    language: 'Wika',
    languageDescription:
      'Available sa English at Tagalog ang pahina ng mga setting na ito. English pa sa ngayon ang ibang pampublikong pahina at inilathalang nilalaman.',
    english: 'English',
    tagalog: 'Tagalog',
    reset: 'I-reset ang mga kagustuhan',
    resetDescription:
      'Ibalik sa default ang mga setting ng site na ito sa browser na ito. Hindi nito buburahin ang data sa pag-sign in o ibang browser storage.',
    resetButton: 'Ibalik sa default',
    saved: 'Na-save ang kagustuhan sa browser na ito.',
    resetDone: 'Naibalik sa default ang mga kagustuhan.',
    saveError: 'Hindi na-save ang kagustuhan.',
    confirmReset: 'I-reset sa default ang lahat ng kagustuhan sa site?',
  },
} as const;

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 ${
        checked ? 'bg-red-700' : 'bg-gray-300'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
    </button>
  );
}

function Choice<T extends string>({
  name,
  value,
  options,
  onChange,
}: {
  name: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={name}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`rounded-lg border px-3 py-2 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 ${
            value === option.value
              ? 'border-red-700 bg-red-50 text-red-800'
              : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function PreferenceRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-5 py-4">
      <div>
        <h3 className="font-semibold text-gray-900">{title}</h3>
        <p className="mt-1 text-sm leading-6 text-gray-600">{description}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} label={title} />
    </div>
  );
}

export function SettingsPageClient() {
  const { preferences, ready, savePreferences, resetPreferences, storageError } =
    useSitePreferences();
  const [message, setMessage] = useState('');
  const language = preferences.language;
  const text = copy[language];

  const update = (patch: Partial<SitePreferences>, savedMessage = text.saved) => {
    setMessage('');
    try {
      savePreferences({ ...preferences, ...patch });
      setMessage(savedMessage);
    } catch {
      setMessage(text.saveError);
    }
  };

  const reset = () => {
    if (!window.confirm(text.confirmReset)) return;
    setMessage('');
    try {
      resetPreferences();
      setMessage(text.resetDone);
    } catch {
      setMessage(text.saveError);
    }
  };

  return (
    <div className="m-[15px]">
      <header className="relative isolate mb-8 overflow-hidden rounded-3xl bg-gray-950 p-6 text-white shadow-sm sm:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-rose-700/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-44 left-1/3 h-72 w-72 rounded-full bg-indigo-500/10 blur-3xl"
        />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-rose-200">
            <Settings2 aria-hidden="true" size={14} />
            {text.eyebrow}
          </span>
          <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
            {text.title}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-gray-300 sm:text-base">
            {text.description}
          </p>
        </div>
      </header>

      <div className="space-y-5">
        <MemberProfileSettings language={language} />

        <section
          aria-labelledby="privacy-preferences-heading"
          className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <h2 id="privacy-preferences-heading" className="text-lg font-semibold text-gray-950">
            {text.privacy}
          </h2>
          <p className="mt-2 text-sm leading-6 text-gray-600">{text.privacyDescription}</p>
          <div className="mt-3 divide-y divide-gray-100">
            <PreferenceRow
              title={text.analytics}
              description={text.analyticsDescription}
              checked={preferences.analyticsConsent}
              onChange={() => update({ analyticsConsent: !preferences.analyticsConsent })}
            />
            <PreferenceRow
              title={text.marketing}
              description={text.marketingDescription}
              checked={preferences.marketingConsent}
              onChange={() => update({ marketingConsent: !preferences.marketingConsent })}
            />
          </div>
          <p className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-600">
            {text.unavailable}
          </p>
        </section>

        <section
          aria-labelledby="appearance-heading"
          className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <h2 id="appearance-heading" className="text-lg font-semibold text-gray-950">
            {text.appearance}
          </h2>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="font-medium text-gray-800">{text.theme}</h3>
            <Choice<SiteTheme>
              name={text.theme}
              value={preferences.theme}
              onChange={(theme) => update({ theme })}
              options={[
                { value: 'system', label: text.system },
                { value: 'light', label: text.light },
                { value: 'dark', label: text.dark },
              ]}
            />
          </div>
        </section>

        <section
          aria-labelledby="accessibility-heading"
          className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <h2 id="accessibility-heading" className="text-lg font-semibold text-gray-950">
            {text.accessibility}
          </h2>
          <p className="mt-2 text-sm leading-6 text-gray-600">{text.motionNote}</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="font-medium text-gray-800">{text.motion}</h3>
            <Choice<MotionPreference>
              name={text.motion}
              value={preferences.motion}
              onChange={(motion) => update({ motion })}
              options={[
                { value: 'system', label: text.motionSystem },
                { value: 'reduce', label: text.motionReduce },
              ]}
            />
          </div>
        </section>

        <section
          aria-labelledby="language-heading"
          className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <h2 id="language-heading" className="text-lg font-semibold text-gray-950">
            {text.language}
          </h2>
          <p className="mt-2 text-sm leading-6 text-gray-600">{text.languageDescription}</p>
          <div className="mt-4">
            <Choice<SiteLanguage>
              name={text.language}
              value={language}
              onChange={(language) => update({ language }, copy[language].saved)}
              options={[
                { value: 'en', label: text.english },
                { value: 'tl', label: text.tagalog },
              ]}
            />
          </div>
        </section>

        <section
          aria-labelledby="reset-heading"
          className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <h2 id="reset-heading" className="text-lg font-semibold text-gray-950">
            {text.reset}
          </h2>
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-xl text-sm leading-6 text-gray-600">{text.resetDescription}</p>
            <button
              type="button"
              onClick={reset}
              className="inline-flex shrink-0 items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
            >
              {text.resetButton}
            </button>
          </div>
        </section>
      </div>

      {(storageError || message) && (
        <p
          className={`mt-5 text-sm ${storageError ? 'text-red-700' : 'text-green-700'}`}
          role={storageError ? 'alert' : 'status'}
        >
          {storageError ?? message}
        </p>
      )}
      {!ready && <p className="sr-only" role="status">Loading saved preferences.</p>}
    </div>
  );
}
