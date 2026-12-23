'use client';

import React from 'react';
import { TrendingUp, TrendingDown } from '@/components/ui/IconWrapper';

interface MetricCardProps {
  title: string;
  value: string;
  change: number;
  icon: React.ReactNode;
  iconBg: string;
}

export function MetricCard({ title, value, change, icon, iconBg }: MetricCardProps) {
  const isPositive = change >= 0;

  return (
    <div className="min-w-0 bg-white dark:bg-[#171717] rounded-xl border border-gray-200 dark:border-[#262626] p-4 sm:p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-[#a1a1aa] truncate">{title}</p>
          <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mt-1 break-words">{value}</p>
          <div className="mt-2 sm:flex sm:items-center">
            <div className="flex items-center">
              {isPositive ? (
                <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
              ) : (
                <TrendingDown className="w-4 h-4 text-red-500 mr-1" />
              )}
              <span className={`text-xs sm:text-sm font-medium ${isPositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                {isPositive ? '+' : ''}{change.toFixed(1)}%
              </span>
            </div>
            <span className="mt-0.5 block text-[11px] text-gray-400 dark:text-[#a1a1aa] sm:ml-1.5 sm:mt-0 sm:text-xs">
              vs last 30 days
            </span>
          </div>
        </div>
        <div className={`flex-shrink-0 p-2 sm:p-3 rounded-lg sm:rounded-xl ${iconBg}`}>
          <span className="flex h-5 w-5 items-center justify-center [&>svg]:h-4 [&>svg]:w-4 sm:[&>svg]:h-5 sm:[&>svg]:w-5">{icon}</span>
        </div>
      </div>
    </div>
  );
}
