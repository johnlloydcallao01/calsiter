'use client';

import { Clock, FileText, Search, Wrench, Briefcase, MessageSquare, X } from 'lucide-react';
import type { SearchCategory, SearchResult, SearchSuggestion } from '@/lib/search-types';

const CATEGORY_ICONS: Record<SearchCategory, React.ReactNode> = {
  posts: <FileText className="h-4 w-4" />,
  services: <Wrench className="h-4 w-4" />,
  'case-studies': <Briefcase className="h-4 w-4" />,
  testimonials: <MessageSquare className="h-4 w-4" />,
};

const CATEGORY_COLORS: Record<SearchCategory, string> = {
  posts: 'bg-blue-50 text-blue-700',
  services: 'bg-green-50 text-green-700',
  'case-studies': 'bg-purple-50 text-purple-700',
  testimonials: 'bg-orange-50 text-orange-700',
};

function ThumbnailOrIcon({ thumbnail, title, type }: { thumbnail?: string; title: string; type: SearchCategory }) {
  if (thumbnail) {
    // CMS-provided thumbnails may be remote. A native img avoids Next domain configuration changes.
    return <img src={thumbnail} alt="" className="h-8 w-8 rounded-md border border-gray-200 bg-white object-cover" />;
  }
  return <span className={`flex-shrink-0 rounded p-1 ${CATEGORY_COLORS[type]}`}>{CATEGORY_ICONS[type]}</span>;
}

export function SearchResults({
  suggestions,
  results,
  recentSearches,
  isLoading,
  query,
  activeIndex,
  onSelectRecent,
  onSelectSuggestion,
  onSelectResult,
  onClearRecent,
  onRemoveRecent,
  onViewAll,
  layout = 'dropdown',
}: {
  suggestions: SearchSuggestion[];
  results: SearchResult[];
  recentSearches: string[];
  isLoading: boolean;
  query: string;
  activeIndex: number;
  onSelectRecent: (query: string) => void;
  onSelectSuggestion: (href: string) => void;
  onSelectResult: (href: string) => void;
  onClearRecent: () => void;
  onRemoveRecent: (query: string) => void;
  onViewAll: () => void;
  layout?: 'dropdown' | 'fullScreen';
}) {
  return (
    <div
      className={
        layout === 'fullScreen'
          ? 'w-full bg-white'
          : 'absolute left-0 right-0 top-full z-50 mt-1 max-h-[420px] overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg'
      }
    >
      {isLoading && (
        <div className="flex items-center justify-center py-6">
          <div
            data-search-spinner
            className="h-6 w-6 animate-spin rounded-full border-b-2 border-gray-900"
          />
        </div>
      )}

      {!isLoading && recentSearches.length > 0 && !query && (
        <div className="p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Recent Searches</span>
            <button type="button" onClick={onClearRecent} className="text-xs text-gray-400 hover:text-gray-600">Clear all</button>
          </div>
          <div className="space-y-1">
            {recentSearches.map((search) => (
              <div key={search} className="group flex items-center">
                <button type="button" onClick={() => onSelectRecent(search)} className="flex flex-1 items-center gap-2 rounded px-2 py-1.5 text-sm text-gray-700 hover:bg-gray-100">
                  <Clock className="h-3.5 w-3.5 text-gray-400" />
                  <span>{search}</span>
                </button>
                <button type="button" aria-label={`Remove ${search}`} onClick={() => onRemoveRecent(search)} className="p-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100">
                  <X className="h-3 w-3 text-gray-400" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {!isLoading && query && suggestions.length > 0 && (
        <div className="p-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Suggestions</span>
          <div className="mt-1 space-y-0.5">
            {suggestions.map((suggestion, index) => (
              <button
                type="button"
                key={`${suggestion.type}-${suggestion.id}`}
                onClick={() => onSelectSuggestion(suggestion.href)}
                className={`flex w-full items-center gap-3 rounded px-2 py-2 text-left text-sm transition-colors ${activeIndex === index ? 'bg-gray-100' : 'hover:bg-gray-50'}`}
              >
                <ThumbnailOrIcon thumbnail={suggestion.thumbnail} title={suggestion.label} type={suggestion.type} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-gray-900">{suggestion.label}</div>
                  <div className="truncate text-xs text-gray-500">{suggestion.subtitle}</div>
                </div>
                <span className={`flex-shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${CATEGORY_COLORS[suggestion.type]}`}>{suggestion.type}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {!isLoading && query && suggestions.length === 0 && results.length === 0 && (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Search className="mb-2 h-8 w-8 text-gray-300" />
          <p className="text-sm text-gray-500">No results found for &ldquo;{query}&rdquo;</p>
          <p className="mt-1 text-xs text-gray-400">Try posts, services, case studies, or testimonials</p>
        </div>
      )}

      {!isLoading && query && results.length > 0 && (
        <div className="p-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Results</span>
          <div className="mt-1 space-y-0.5">
            {results.slice(0, 5).map((result, index) => (
              <button
                type="button"
                key={`${result.type}-${result.id}`}
                onClick={() => onSelectResult(result.href)}
                className={`flex w-full items-center gap-3 rounded px-2 py-2 text-left text-sm transition-colors ${activeIndex === suggestions.length + index ? 'bg-gray-100' : 'hover:bg-gray-50'}`}
              >
                <ThumbnailOrIcon thumbnail={result.thumbnail} title={result.title} type={result.type} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium text-gray-900">{result.title}</div>
                  <div className="truncate text-xs text-gray-500">{result.subtitle}</div>
                </div>
                <span className={`flex-shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${CATEGORY_COLORS[result.type]}`}>{result.type}</span>
              </button>
            ))}
          </div>
          {results.length > 5 && (
            <button type="button" onClick={onViewAll} className="mt-2 w-full py-2 text-center text-sm font-medium text-gray-600 hover:text-gray-900">
              View all {results.length} results &rarr;
            </button>
          )}
        </div>
      )}

      {!isLoading && query && results.length > 0 && (
        <div className="border-t border-gray-100 p-2">
          <button type="button" onClick={onViewAll} className="w-full py-1.5 text-center text-sm font-medium text-gray-600 hover:text-gray-900">
            View all results for &ldquo;{query}&rdquo;
          </button>
        </div>
      )}
    </div>
  );
}
