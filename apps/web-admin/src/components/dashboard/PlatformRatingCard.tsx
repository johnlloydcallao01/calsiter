'use client';

import React from 'react';
import Link from 'next/link';
import { Star } from '@/components/ui/IconWrapper';
import type { AppRatingOverview } from '@/lib/dashboard-types';

function RatingStar({ average, index }: { average: number; index: number }) {
  const fillPercentage = Math.max(0, Math.min(100, (average - (index - 1)) * 100));

  return (
    <span className="relative h-5 w-5 flex-shrink-0" aria-hidden="true">
      <Star className="absolute inset-0 h-5 w-5 text-gray-200 dark:text-gray-700" />
      <span
        className="absolute inset-0 overflow-hidden"
        style={{ width: `${fillPercentage}%` }}
      >
        <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
      </span>
    </span>
  );
}

export function PlatformRatingCard({ data }: { data: AppRatingOverview }) {
  const total = data.totalRatings;

  return (
    <Link
      href="/dashboard/ratings"
      className="grid min-w-0 w-full grid-cols-1 overflow-hidden rounded-xl border border-gray-200 bg-white text-left shadow-sm transition hover:border-amber-300 hover:shadow-md dark:border-[var(--card-border)] dark:bg-[var(--card-background)] dark:hover:border-amber-700 sm:grid-cols-[minmax(180px,0.7fr)_minmax(260px,1.3fr)]"
      aria-label={`View all ${total} Calsiter app ratings`}
    >
      <div className="flex flex-col items-center justify-center border-b border-gray-100 px-5 py-5 text-center dark:border-[var(--card-border)] sm:border-b-0 sm:border-r">
        <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-[#a1a1aa]">Calsiter app rating</p>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-5xl font-bold leading-none tracking-tight text-gray-900 dark:text-white">
            {data.averageRating.toFixed(1)}
          </span>
          <span className="text-sm font-medium text-gray-400">/5</span>
        </div>
        <div className="mt-3 flex items-center gap-1" aria-label={`${data.averageRating.toFixed(1)} out of 5 stars`}>
          <RatingStar average={data.averageRating} index={1} />
          <RatingStar average={data.averageRating} index={2} />
          <RatingStar average={data.averageRating} index={3} />
          <RatingStar average={data.averageRating} index={4} />
          <RatingStar average={data.averageRating} index={5} />
        </div>
        <p className="mt-2 text-sm text-gray-500 dark:text-[#a1a1aa]">
          {total.toLocaleString()} {total === 1 ? 'rating' : 'ratings'}
        </p>
      </div>

      <div className="px-5 py-5">
        <div className="space-y-2.5">
          {data.distribution.map(({ rating, count, percentage }) => (
            <div key={rating} className="grid grid-cols-[24px_minmax(0,1fr)_52px] items-center gap-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{rating}</span>
              <div className="h-2.5 overflow-hidden rounded-full bg-gray-100 dark:bg-[#262626]">
                <div
                  className="h-full rounded-full bg-amber-400 transition-[width]"
                  style={{ width: `${percentage}%` }}
                />
              </div>
              <span className="text-right text-xs tabular-nums text-gray-500 dark:text-[#a1a1aa]">
                {count.toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </Link>
  );
}
