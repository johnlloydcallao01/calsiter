'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Briefcase, FileText, MessageSquare, RefreshCw, Search, Wrench } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import { SEARCH_CATEGORY_LABELS, type SearchCategory, type SearchResult } from '@/lib/search-types';

const CATEGORY_ICONS: Record<SearchCategory, React.ReactNode> = {
  posts: <FileText className="h-4 w-4" />,
  services: <Wrench className="h-4 w-4" />,
  'case-studies': <Briefcase className="h-4 w-4" />,
  testimonials: <MessageSquare className="h-4 w-4" />,
};

const CATEGORIES: SearchCategory[] = ['posts', 'services', 'case-studies', 'testimonials'];

function SearchPageContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const debouncedQuery = useDebounce(query, 350);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const fetchResults = useCallback(async (q: string) => {
    abortRef.current?.abort();
    if (!q || q.length < 2) {
      setResults([]);
      setIsLoading(false);
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setIsLoading(true);
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=10`, { signal: controller.signal });
      if (response.ok) {
        const data = await response.json();
        setResults(data.results ?? []);
      } else setResults([]);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setResults([]);
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => { void fetchResults(debouncedQuery); }, [debouncedQuery, fetchResults]);
  useEffect(() => () => abortRef.current?.abort(), []);

  const skeletons = Array.from({ length: 6 }, (_, index) => (
    <div key={index} className="animate-pulse rounded-xl border border-gray-200 bg-white p-4">
      <div className="h-10 rounded-lg bg-gray-100" />
    </div>
  ));

  return (
    <div className="m-[10px] space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#d71c1a] text-white"><Search className="h-4 w-4" /></span>
            {query ? `Search results for "${query}"` : 'Search'}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {query ? (isLoading ? 'Searching...' : `${results.length} result${results.length === 1 ? '' : 's'} found`) : 'Search posts, services, case studies, and testimonials'}
          </p>
        </div>
        <button type="button" onClick={() => fetchResults(debouncedQuery)} disabled={isLoading} aria-label="Refresh search" className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50">
          <RefreshCw className={`h-4 w-4 text-gray-600 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {isLoading && <div className="space-y-2">{skeletons}</div>}
      {!isLoading && query && results.length === 0 && (
        <div className="rounded-xl border border-gray-200 bg-white px-6 py-16 text-center">
          <Search className="mx-auto mb-3 h-8 w-8 text-gray-300" />
          <h2 className="text-lg font-medium text-gray-900">No results found</h2>
          <p className="mt-1 text-sm text-gray-500">Try posts, services, case studies, or testimonials</p>
        </div>
      )}
      {!isLoading && results.length > 0 && (
        <div className="space-y-6">
          {CATEGORIES.map((category) => {
            const categoryResults = results.filter((result) => result.type === category);
            if (categoryResults.length === 0) return null;
            return (
              <section key={category}>
                <div className="mb-2 flex items-center gap-2 px-1">
                  <span className="rounded-lg bg-gray-100 p-1.5 text-gray-700">{CATEGORY_ICONS[category]}</span>
                  <h2 className="text-base font-semibold text-gray-900">{SEARCH_CATEGORY_LABELS[category]}</h2>
                  <span className="text-sm text-gray-500">{categoryResults.length}</span>
                </div>
                <div className="overflow-hidden divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white shadow-sm">
                  {categoryResults.map((result) => (
                    <Link key={`${result.type}-${result.id}`} href={result.href} className="flex items-center gap-4 p-4 transition hover:bg-gray-50">
                      {result.thumbnail ? <img src={result.thumbnail} alt="" className="h-10 w-10 rounded-lg border border-gray-200 object-cover" /> : <span className="rounded-lg bg-gray-100 p-2 text-gray-700">{CATEGORY_ICONS[result.type]}</span>}
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium text-gray-900">{result.title}</div>
                        <div className="truncate text-sm text-gray-500">{result.subtitle}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
      {!query && (
        <div className="rounded-xl border border-gray-200 bg-white px-6 py-16 text-center">
          <Search className="mx-auto mb-3 h-8 w-8 text-gray-300" />
          <h2 className="text-lg font-medium text-gray-900">Search Calsiter</h2>
          <p className="mt-1 text-sm text-gray-500">Search posts, services, case studies, and testimonials</p>
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="m-[10px] animate-pulse text-sm text-gray-500">Loading search...</div>}>
      <SearchPageContent />
    </Suspense>
  );
}
