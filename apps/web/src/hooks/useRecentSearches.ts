'use client';

import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'calsiter-recent-searches';
const MAX_RECENT = 10;

export function useRecentSearches() {
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    try {
      const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
      if (Array.isArray(stored)) setRecentSearches(stored.filter((item): item is string => typeof item === 'string').slice(0, MAX_RECENT));
    } catch {
      setRecentSearches([]);
    }
  }, []);

  const persist = useCallback((next: string[]) => {
    setRecentSearches(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const addRecentSearch = useCallback((query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setRecentSearches((previous) => {
      const next = [trimmed, ...previous.filter((item) => item.toLowerCase() !== trimmed.toLowerCase())].slice(0, MAX_RECENT);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearRecentSearches = useCallback(() => persist([]), [persist]);

  const removeRecentSearch = useCallback((query: string) => {
    setRecentSearches((previous) => {
      const next = previous.filter((item) => item !== query);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return { recentSearches, addRecentSearch, clearRecentSearches, removeRecentSearch };
}
