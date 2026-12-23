'use client';

import React, { useMemo } from 'react';
import dynamic from 'next/dynamic';
import type { TopMerchant } from '@/lib/dashboard-types';
import { useTheme } from '@/contexts/ThemeContext';

const ReactECharts = dynamic(() => import('echarts-for-react'), { ssr: false });

interface TopMerchantsChartProps {
  data: TopMerchant[];
}

export function TopMerchantsChart({ data }: TopMerchantsChartProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const merchantTextColor = isDark ? '#ededed' : '#333333';
  const option = useMemo(() => ({
    tooltip: {
      trigger: 'axis' as const,
      axisPointer: { type: 'shadow' as const },
      backgroundColor: isDark ? '#171717' : '#ffffff',
      borderColor: isDark ? '#262626' : '#e5e7eb',
      borderWidth: 1,
      textStyle: { color: merchantTextColor, fontSize: 12 },
    },
    grid: {
      top: 10,
      right: 10,
      bottom: 10,
      left: 10,
      containLabel: true,
    },
    xAxis: {
      type: 'value' as const,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { lineStyle: { color: '#262626' } },
      axisLabel: { color: isDark ? '#a1a1aa' : '#6b7280', fontSize: 11 },
    },
    yAxis: {
      type: 'category' as const,
      data: data.map((d) => d.name),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: merchantTextColor,
        fontSize: 11,
        width: 100,
        overflow: 'truncate' as const,
      },
      inverse: true,
    },
    series: [
      {
        type: 'bar',
        data: data.map((d) => d.orders),
        barWidth: 20,
        itemStyle: {
          color: {
            type: 'linear' as const,
            x: 0, y: 0, x2: 1, y2: 0,
            colorStops: [
              { offset: 0, color: '#2563eb' },
              { offset: 1, color: '#60a5fa' },
            ],
          },
          borderRadius: [0, 4, 4, 0],
        },
        label: {
          show: true,
          position: 'right' as const,
          color: isDark ? '#a1a1aa' : '#6b7280',
          fontSize: 11,
          formatter: '{c} orders',
        },
      },
    ],
  }), [data, isDark, merchantTextColor]);

  return (
    <div className="min-w-0 bg-white dark:bg-[#171717] rounded-xl border border-gray-200 dark:border-[#262626] p-3 sm:p-6">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">Top Merchants by Orders</h3>
      <ReactECharts option={option} notMerge style={{ height: 280 }} />
    </div>
  );
}
