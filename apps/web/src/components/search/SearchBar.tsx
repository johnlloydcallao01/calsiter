'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDebounce } from '@/hooks/useDebounce';
import { useRecentSearches } from '@/hooks/useRecentSearches';
import type { SearchResult, SearchSuggestion } from '@/lib/search-types';
import { SearchResults } from './SearchResults';

export function SearchBar() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const debouncedQuery = useDebounce(query, 350);
  const { recentSearches, addRecentSearch, clearRecentSearches, removeRecentSearch } = useRecentSearches();

  const fetchSuggestions = useCallback(async (q: string) => {
    if (!q || q.length < 2) {
      setSuggestions([]);
      setResults([]);
      return;
    }
    setIsLoading(true);
    try {
      const [suggestionResponse, resultResponse] = await Promise.all([
        fetch(`/api/search/suggestions?q=${encodeURIComponent(q)}`),
        fetch(`/api/search?q=${encodeURIComponent(q)}&limit=10`),
      ]);
      if (suggestionResponse.ok) {
        const data = await suggestionResponse.json();
        setSuggestions(data.suggestions ?? []);
      } else setSuggestions([]);
      if (resultResponse.ok) {
        const data = await resultResponse.json();
        setResults(data.results ?? []);
      } else setResults([]);
    } catch {
      setSuggestions([]);
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) void fetchSuggestions(debouncedQuery);
  }, [debouncedQuery, isOpen, fetchSuggestions]);

  useEffect(() => setActiveIndex(-1), [debouncedQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navigateTo = (href: string) => {
    addRecentSearch(query);
    setIsOpen(false);
    setQuery('');
    router.push(href);
  };

  const submitSearch = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    addRecentSearch(trimmed);
    setIsOpen(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const totalItems = suggestions.length + results.length;
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((previous) => (previous < totalItems - 1 ? previous + 1 : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((previous) => (previous > 0 ? previous - 1 : totalItems - 1));
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      if (activeIndex < suggestions.length) navigateTo(suggestions[activeIndex].href);
      else if (results[activeIndex - suggestions.length]) navigateTo(results[activeIndex - suggestions.length].href);
    } else if (event.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <form className="flex w-full" onSubmit={(event) => { event.preventDefault(); submitSearch(query); }}>
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => { setQuery(event.target.value); if (!isOpen) setIsOpen(true); }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder="Search"
            aria-label="Search"
            autoComplete="off"
            className="h-10 w-full rounded-l-full border border-gray-300 px-4 pr-10 text-sm text-gray-900 outline-none placeholder:text-gray-500 focus:border-blue-500"
          />
          {query && (
            <button type="button" aria-label="Clear" onClick={() => { setQuery(''); inputRef.current?.focus(); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <i className="fas fa-times" />
            </button>
          )}
        </div>
        <button type="submit" aria-label="Search" className="flex h-10 items-center justify-center rounded-r-full border border-l-0 border-gray-300 bg-gray-100 px-5 text-gray-700 hover:bg-gray-200">
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m21 21-6-6m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z" />
          </svg>
        </button>
      </form>
      {isOpen && (
        <SearchResults
          suggestions={suggestions}
          results={results}
          recentSearches={recentSearches}
          isLoading={isLoading}
          query={query}
          activeIndex={activeIndex}
          onSelectRecent={submitSearch}
          onSelectSuggestion={navigateTo}
          onSelectResult={navigateTo}
          onClearRecent={clearRecentSearches}
          onRemoveRecent={removeRecentSearch}
          onViewAll={() => submitSearch(query)}
        />
      )}
    </div>
  );
}
