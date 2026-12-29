'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { usePathname } from 'next/navigation';
import {
  DEFAULT_SITE_PREFERENCES,
  parseSitePreferences,
  SITE_PREFERENCES_KEY,
  type SitePreferences,
} from '@/lib/site-preferences';

type SitePreferencesContextValue = {
  preferences: SitePreferences;
  ready: boolean;
  savePreferences: (next: SitePreferences) => void;
  resetPreferences: () => void;
  storageError: string | null;
};

const SitePreferencesContext = createContext<SitePreferencesContextValue | null>(null);

function readPreferences(): SitePreferences {
  const saved = window.localStorage.getItem(SITE_PREFERENCES_KEY);
  return saved ? parseSitePreferences(saved) : DEFAULT_SITE_PREFERENCES;
}

export function SitePreferencesProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [preferences, setPreferences] = useState(DEFAULT_SITE_PREFERENCES);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    try {
      setPreferences(readPreferences());
      setStorageError(null);
    } catch (error) {
      setStorageError(
        error instanceof Error
          ? `Could not read saved preferences: ${error.message}`
          : 'Could not read saved preferences.',
      );
    } finally {
      setReady(true);
    }

    const syncFromOtherTab = (event: StorageEvent) => {
      if (event.key !== SITE_PREFERENCES_KEY && event.key !== null) return;
      try {
        setPreferences(event.newValue ? parseSitePreferences(event.newValue) : DEFAULT_SITE_PREFERENCES);
        setStorageError(null);
      } catch (error) {
        setStorageError(
          error instanceof Error
            ? `Could not read saved preferences: ${error.message}`
            : 'Could not read saved preferences.',
        );
      }
    };

    window.addEventListener('storage', syncFromOtherTab);
    return () => window.removeEventListener('storage', syncFromOtherTab);
  }, []);

  useEffect(() => {
    if (!ready) return;

    const root = document.documentElement;
    const colorScheme = window.matchMedia('(prefers-color-scheme: dark)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const applyPreferences = () => {
      const useDarkTheme =
        preferences.theme === 'dark' ||
        (preferences.theme === 'system' && colorScheme.matches);
      root.dataset.theme = useDarkTheme ? 'dark' : 'light';
      root.dataset.reduceMotion =
        preferences.motion === 'reduce' || reducedMotion.matches ? 'true' : 'false';
      root.lang = pathname === '/settings' ? preferences.language : 'en';
    };

    applyPreferences();
    colorScheme.addEventListener('change', applyPreferences);
    reducedMotion.addEventListener('change', applyPreferences);
    return () => {
      colorScheme.removeEventListener('change', applyPreferences);
      reducedMotion.removeEventListener('change', applyPreferences);
    };
  }, [pathname, preferences, ready]);

  const savePreferences = useCallback((next: SitePreferences) => {
    try {
      window.localStorage.setItem(SITE_PREFERENCES_KEY, JSON.stringify(next));
      setPreferences(next);
      setStorageError(null);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Browser storage is unavailable.';
      setStorageError(`Could not save preferences: ${message}`);
      throw error;
    }
  }, []);

  const resetPreferences = useCallback(() => {
    try {
      window.localStorage.removeItem(SITE_PREFERENCES_KEY);
      setPreferences(DEFAULT_SITE_PREFERENCES);
      setStorageError(null);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Browser storage is unavailable.';
      setStorageError(`Could not reset preferences: ${message}`);
      throw error;
    }
  }, []);

  const value = useMemo(
    () => ({ preferences, ready, savePreferences, resetPreferences, storageError }),
    [preferences, ready, savePreferences, resetPreferences, storageError],
  );

  return (
    <SitePreferencesContext.Provider value={value}>
      {children}
    </SitePreferencesContext.Provider>
  );
}

export function useSitePreferences() {
  const context = useContext(SitePreferencesContext);
  if (!context) {
    throw new Error('useSitePreferences must be used within SitePreferencesProvider.');
  }
  return context;
}
