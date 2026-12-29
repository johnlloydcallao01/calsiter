export type SiteLanguage = 'en' | 'tl';
export type SiteTheme = 'system' | 'light' | 'dark';
export type MotionPreference = 'system' | 'reduce';

export type SitePreferences = {
  language: SiteLanguage;
  theme: SiteTheme;
  motion: MotionPreference;
  analyticsConsent: boolean;
  marketingConsent: boolean;
};

export const SITE_PREFERENCES_KEY = 'calsiter.site-preferences.v1';

export const DEFAULT_SITE_PREFERENCES: SitePreferences = {
  language: 'en',
  theme: 'system',
  motion: 'system',
  analyticsConsent: false,
  marketingConsent: false,
};

export function parseSitePreferences(value: string): SitePreferences {
  const parsed: unknown = JSON.parse(value);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Saved site preferences are not a valid object.');
  }

  const candidate = parsed as Record<string, unknown>;
  return {
    language: candidate.language === 'tl' ? 'tl' : 'en',
    theme:
      candidate.theme === 'light' || candidate.theme === 'dark'
        ? candidate.theme
        : 'system',
    motion: candidate.motion === 'reduce' ? 'reduce' : 'system',
    analyticsConsent: candidate.analyticsConsent === true,
    marketingConsent: candidate.marketingConsent === true,
  };
}
