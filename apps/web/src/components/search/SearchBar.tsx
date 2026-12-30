'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Search } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import { useRecentSearches } from '@/hooks/useRecentSearches';
import type { SearchResult, SearchSuggestion } from '@/lib/search-types';
import { SearchResults } from './SearchResults';

type SearchBarProps = {
  presentation?: 'inline' | 'modal';
  onClose?: () => void;
};

export function SearchBar({ presentation = 'inline', onClose }: SearchBarProps) {
  const isModal = presentation === 'modal';
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(isModal);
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

  useEffect(() => {
    if (!isModal) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isModal]);

  useEffect(() => {
    if (!isModal) return;

    const handleModalKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onClose?.();
    };

    document.addEventListener('keydown', handleModalKeyDown);
    return () => document.removeEventListener('keydown', handleModalKeyDown);
  }, [isModal, onClose]);

  const navigateTo = (href: string) => {
    addRecentSearch(query);
    setIsOpen(false);
    setQuery('');
    router.push(href);
    if (isModal) onClose?.();
  };

  const submitSearch = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    addRecentSearch(trimmed);
    setIsOpen(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    if (isModal) onClose?.();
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
      if (!isModal) {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    }
  };

  const searchContent = (
    <div
      ref={containerRef}
      className={isModal ? 'relative flex h-full min-h-0 w-full flex-col' : 'relative w-full'}
    >
      <form
        className={
          isModal
            ? 'flex shrink-0 items-center gap-2 border-b border-gray-200 bg-white px-3 py-3'
            : 'flex w-full'
        }
        onSubmit={(event) => {
          event.preventDefault();
          submitSearch(query);
        }}
      >
        {isModal && (
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full p-2 text-gray-700 transition-colors hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
            aria-label="Close search"
          >
            <ArrowLeft aria-hidden="true" size={22} />
          </button>
        )}
        <div className={`relative flex-1 ${isModal ? 'min-w-0' : ''}`}>
          {isModal && (
            <Search
              aria-hidden="true"
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
          )}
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
            autoFocus={isModal}
            className={
              isModal
                ? 'h-11 w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-10 text-base text-gray-900 outline-none placeholder:text-gray-500 focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-100'
                : 'h-10 w-full rounded-l-full border border-gray-300 px-4 pr-10 text-sm text-gray-900 outline-none placeholder:text-gray-500 focus:border-blue-500'
            }
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <i className="fas fa-times" aria-hidden="true" />
            </button>
          )}
        </div>
        {!isModal && (
          <button
            type="submit"
            aria-label="Search"
            className="flex h-10 items-center justify-center rounded-r-full border border-l-0 border-gray-300 bg-gray-100 px-5 text-gray-700 hover:bg-gray-200"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m21 21-6-6m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z" />
            </svg>
          </button>
        )}
      </form>
      {isModal ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          {isOpen && (
            <SearchResults
              layout="fullScreen"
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
          {isOpen && !query && recentSearches.length === 0 && (
            <div className="px-6 py-14 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-100 text-gray-500">
                <Search aria-hidden="true" size={22} />
              </span>
              <p className="mt-4 text-base font-semibold text-gray-900">Search Calsiter</p>
              <p className="mt-1 text-sm text-gray-500">
                Find posts, services, case studies, and testimonials.
              </p>
            </div>
          )}
          {isOpen && query.trim().length === 1 && !isLoading && (
            <p className="px-5 py-4 text-sm text-gray-500">Keep typing to see matching results.</p>
          )}
        </div>
      ) : (
        isOpen && (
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
        )
      )}
    </div>
  );

  if (!isModal) return searchContent;
  return typeof document !== 'undefined'
    ? createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search Calsiter"
          className="fixed inset-0 z-[2147483647] flex h-[100dvh] w-full flex-col bg-white"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose?.();
          }}
        >
          {searchContent}
        </div>,
        document.body,
      )
    : null;
}
