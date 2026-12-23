'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { QUERY_KEYS, SHARED_QUERY_DEFAULTS } from '@calsiter/client-services';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  ChevronDown,
  MessageSquare,
  RefreshCw,
  Search,
  Star,
  X,
} from 'lucide-react';

type RatingDoc = {
  id: number;
  rating: number;
  comment: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  order: { id: number; status: string } | null;
  customer: {
    id: number;
    email: string;
    firstName: string;
    lastName: string;
    profilePicture: string | null;
  };
};

type RatingsResponse = {
  docs: RatingDoc[];
  pagination: {
    page: number;
    limit: number;
    totalDocs: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  overview: {
    averageRating: number;
    totalRatings: number;
    distribution: Array<{ rating: number; count: number; percentage: number }>;
  };
};

async function fetchRatings(qs: string, signal?: AbortSignal, refresh = false): Promise<RatingsResponse> {
  const params = new URLSearchParams(qs);
  if (refresh) params.set('refresh', 'true');
  const response = await fetch(`/api/dashboard/ratings?${params.toString()}`, { signal, cache: 'no-store' });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Failed to load app ratings');
  return data as RatingsResponse;
}

function formatDate(value: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-PH', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function customerName(customer: RatingDoc['customer']) {
  return `${customer.firstName} ${customer.lastName}`.trim() || customer.email || `Customer #${customer.id}`;
}

function RatingStars({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'lg' }) {
  const starClass = size === 'lg' ? 'h-5 w-5' : 'h-4 w-4';
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      <Star className={`${starClass} ${1 <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200 dark:text-gray-700'}`} />
      <Star className={`${starClass} ${2 <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200 dark:text-gray-700'}`} />
      <Star className={`${starClass} ${3 <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200 dark:text-gray-700'}`} />
      <Star className={`${starClass} ${4 <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200 dark:text-gray-700'}`} />
      <Star className={`${starClass} ${5 <= rating ? 'fill-amber-400 text-amber-400' : 'text-gray-200 dark:text-gray-700'}`} />
    </div>
  );
}

export default function PlatformRatingsPage() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [rating, setRating] = useState('0');
  const [sort, setSort] = useState('-createdAt');
  const [page, setPage] = useState(1);
  const [hardRefreshing, setHardRefreshing] = useState(false);
  const refreshNextRequest = useRef(false);
  const limit = 20;

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, rating, sort]);

  const qs = useMemo(() => {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      sort,
    });
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (rating !== '0') params.set('rating', rating);
    return params.toString();
  }, [page, sort, debouncedSearch, rating]);

  const query = useQuery({
    queryKey: [...QUERY_KEYS.adminDashboardOverview, 'ratings', qs],
    queryFn: ({ signal }) => fetchRatings(qs, signal, refreshNextRequest.current),
    placeholderData: keepPreviousData,
    ...SHARED_QUERY_DEFAULTS,
    staleTime: 30 * 1000,
  });

  const handleHardRefresh = () => {
    if (hardRefreshing) return;
    setHardRefreshing(true);
    void (async () => {
      try {
        refreshNextRequest.current = true;
        await query.refetch({ cancelRefetch: true });
      } finally {
        refreshNextRequest.current = false;
        setHardRefreshing(false);
      }
    })();
  };

  const data = query.data;
  const overview = data?.overview;
  const rows = data?.docs || [];
  const loading = (query.isPending && !data) || query.isFetching || hardRefreshing;

  return (
    <div className="min-w-0 space-y-6 py-4 px-2 min-[480px]:px-2.5 sm:py-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <Link
            href="/dashboard/overview"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900 dark:text-[#a1a1aa] dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to overview
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
            Calsiter App Ratings
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-[#a1a1aa]">
            Complete customer rating breakdown and written feedback.
          </p>
        </div>
        <button
          type="button"
          onClick={handleHardRefresh}
          disabled={loading}
          aria-label="Refresh app ratings"
          className="h-9 w-9 self-end inline-flex items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-sm hover:bg-gray-50 disabled:opacity-50 dark:border-[#262626] dark:bg-[#171717] dark:text-[#a1a1aa] dark:hover:bg-[#262626] sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {overview ? (
        <section className="grid min-w-0 grid-cols-1 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-[var(--card-border)] dark:bg-[var(--card-background)] lg:grid-cols-[minmax(220px,0.55fr)_minmax(420px,1.45fr)]">
          <div className="flex flex-col items-center justify-center border-b border-gray-100 px-6 py-7 text-center dark:border-[var(--card-border)] lg:border-b-0 lg:border-r">
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-[#a1a1aa]">Overall rating</p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-6xl font-bold leading-none tracking-tight text-gray-900 dark:text-white">
                {overview.averageRating.toFixed(1)}
              </span>
              <span className="text-sm font-medium text-gray-400">/5</span>
            </div>
            <div className="mt-4">
              <RatingStars rating={Math.round(overview.averageRating)} size="lg" />
            </div>
            <p className="mt-2 text-sm text-gray-500 dark:text-[#a1a1aa]">
              {overview.totalRatings.toLocaleString()} {overview.totalRatings === 1 ? 'rating' : 'ratings'}
            </p>
          </div>
          <div className="px-5 py-6 sm:px-8">
            <p className="mb-4 text-sm font-semibold text-gray-900 dark:text-white">Rating breakdown</p>
            <div className="space-y-3">
              {overview.distribution.map(({ rating: star, count, percentage }) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setRating(String(rating === String(star) ? 0 : star))}
                  className="grid w-full grid-cols-[34px_minmax(0,1fr)_72px] items-center gap-3 rounded-lg text-left"
                  aria-label={`Filter ${star}-star ratings`}
                >
                  <span className="flex items-center gap-1 text-sm font-semibold text-gray-700 dark:text-gray-300">
                    {star}
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  </span>
                  <div className="h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-[#262626]">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <span className="text-right text-xs tabular-nums text-gray-500 dark:text-[#a1a1aa]">
                    {count.toLocaleString()} ({percentage.toFixed(1)}%)
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : query.isError ? (
        <div className="rounded-xl border border-red-200 p-6 text-center text-sm text-red-600 dark:border-red-900/40">
          Failed to load rating overview
        </div>
      ) : (
        <div className="h-64 animate-pulse rounded-xl border border-gray-200 bg-gray-100 dark:border-[#262626] dark:bg-[#171717]" />
      )}

      <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm dark:border-[#262626] dark:bg-[#171717]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              maxLength={100}
              placeholder="Search customer, email, or message..."
              className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2.5 pl-9 pr-9 text-sm text-gray-900 placeholder:text-gray-400 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/20 dark:border-[#262626] dark:bg-[#0a0a0a] dark:text-white"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2">
                <X className="h-4 w-4 text-gray-400" />
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <div className="relative">
              <select
                value={rating}
                onChange={(event) => setRating(event.target.value)}
                className="h-[42px] w-full appearance-none rounded-lg border border-gray-200 bg-white py-2 pl-3 pr-8 text-sm font-medium text-gray-700 focus:border-amber-400 focus:outline-none dark:border-[#262626] dark:bg-[#171717] dark:text-white"
              >
                <option value="0">All ratings</option>
                {[5, 4, 3, 2, 1].map((star) => <option key={star} value={star}>{star} star</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            </div>
            <div className="relative">
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="h-[42px] w-full appearance-none rounded-lg border border-gray-200 bg-white py-2 pl-3 pr-8 text-sm font-medium text-gray-700 focus:border-amber-400 focus:outline-none dark:border-[#262626] dark:bg-[#171717] dark:text-white"
              >
                <option value="-createdAt">Newest first</option>
                <option value="createdAt">Oldest first</option>
                <option value="-rating">Highest rating</option>
                <option value="rating">Lowest rating</option>
                <option value="-updatedAt">Recently updated</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            </div>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-[#262626] dark:bg-[#171717]">
        {query.isError && !data ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <AlertCircle className="mb-3 h-7 w-7 text-red-500" />
            <p className="font-semibold text-gray-900 dark:text-white">Failed to load ratings</p>
            <p className="mb-4 mt-1 text-sm text-gray-500">{query.error instanceof Error ? query.error.message : 'Unknown error'}</p>
            <button type="button" onClick={handleHardRefresh} className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white">
              <RefreshCw className="h-4 w-4" /> Retry
            </button>
          </div>
        ) : loading && !data ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="h-24 animate-pulse rounded-lg bg-gray-100 dark:bg-[#0a0a0a]" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/10">
              <Star className="h-7 w-7 text-amber-500" />
            </div>
            <p className="font-semibold text-gray-900 dark:text-white">No ratings found</p>
            <p className="mt-1 text-sm text-gray-500">Try changing the search or rating filter.</p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-gray-100 dark:divide-[#262626]">
              {rows.map((row) => {
                const name = customerName(row.customer);
                const initials = `${row.customer.firstName?.[0] || ''}${row.customer.lastName?.[0] || ''}`.toUpperCase() || '?';
                return (
                  <article key={row.id} className="grid gap-4 px-4 py-5 sm:grid-cols-[minmax(220px,0.7fr)_minmax(260px,1.3fr)_120px] sm:items-start">
                    <div className="flex min-w-0 items-center gap-3">
                      {row.customer.profilePicture ? (
                        <img
                          src={row.customer.profilePicture}
                          alt={name}
                          className="h-11 w-11 shrink-0 rounded-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-400/15 text-sm font-bold text-amber-700 dark:text-amber-400">
                          {initials}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-gray-900 dark:text-white">{name}</p>
                        <p className="truncate text-xs text-gray-500 dark:text-[#a1a1aa]">{row.customer.email || `Customer #${row.customer.id}`}</p>
                        {row.order && (
                          <Link
                            href={`/orders/${row.order.id}`}
                            className="mt-1 inline-block text-xs font-medium text-amber-700 hover:underline dark:text-amber-400"
                          >
                            Order #{row.order.id}
                          </Link>
                        )}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="mb-2 flex items-center gap-3">
                        <RatingStars rating={row.rating} />
                        <span className="text-sm font-bold text-gray-900 dark:text-white">{row.rating}.0 / 5</span>
                      </div>
                      {row.comment ? (
                        <div className="flex gap-2 rounded-lg bg-gray-50 px-3 py-2.5 text-sm leading-6 text-gray-700 dark:bg-[#0a0a0a] dark:text-gray-300">
                          <MessageSquare className="mt-1 h-4 w-4 shrink-0 text-gray-400" />
                          <p className="whitespace-pre-wrap break-words">{row.comment}</p>
                        </div>
                      ) : (
                        <p className="text-sm italic text-gray-400">No written message</p>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-[#a1a1aa] sm:text-right">
                      <div className="flex items-center gap-1 sm:justify-end">
                        <CalendarDays className="h-3.5 w-3.5" />
                        <span>{formatDate(row.createdAt)}</span>
                      </div>
                      {row.updatedAt !== row.createdAt && row.updatedAt && (
                        <p className="mt-1">Updated {formatDate(row.updatedAt)}</p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-200 px-4 py-3 text-sm sm:flex-row dark:border-[#262626]">
              <p className="text-gray-600 dark:text-[#a1a1aa]">
                Page {data?.pagination.page} of {data?.pagination.totalPages} • {data?.pagination.totalDocs} ratings • {limit} per page
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!data?.pagination.hasPrevPage}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 disabled:opacity-50 dark:border-[#262626]"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!data?.pagination.hasNextPage}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 disabled:opacity-50 dark:border-[#262626]"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
