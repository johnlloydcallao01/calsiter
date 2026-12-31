'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { EChartsInstance } from 'echarts-for-react';
import { buildChartOption } from '@/lib/intelligence/charts';
import { ensureWorldMapRegistered } from '@/lib/intelligence/worldMap';
import type { Dataset, Visualization } from '@/lib/intelligence/types';

const ReactECharts = dynamic(() => import('echarts-for-react'), {
  ssr: false,
  loading: () => <div className="h-[300px] animate-pulse rounded-lg bg-gray-100" />,
});

export function ChartView({
  dataset,
  visualization,
  height = 340,
  showToolbar = true,
  onReady,
}: {
  dataset: Dataset;
  visualization: Visualization;
  height?: number;
  showToolbar?: boolean;
  onReady?: (chart: EChartsInstance | null) => void;
}) {
  const chartRef = useRef<EChartsInstance | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapLoading, setMapLoading] = useState(visualization.type === 'map');
  const [mapError, setMapError] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [isCompact, setIsCompact] = useState(false);
  const resolvedHeight = isCompact ? Math.min(height, 360) : height;
  const option = buildChartOption(dataset, visualization, darkMode);
  const onChartReady = useCallback((chart: EChartsInstance) => {
    chartRef.current = chart;
    onReady?.(chart);
  }, [onReady]);

  useEffect(() => {
    const query = window.matchMedia('(max-width: 639px)');
    const update = () => setIsCompact(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    let frame: number | undefined;
    const observer = new ResizeObserver(() => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        chartRef.current?.resize();
      });
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const updateTheme = () => setDarkMode(root.dataset.theme === 'dark');
    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (visualization.type !== 'map') {
      setMapLoading(false);
      setMapError(null);
      return;
    }
    let active = true;
    setMapLoading(true);
    setMapError(null);
    void ensureWorldMapRegistered()
      .catch((error: unknown) => {
        if (active) setMapError(error instanceof Error ? error.message : 'The world map could not be loaded.');
      })
      .finally(() => {
        if (active) setMapLoading(false);
      });
    return () => {
      active = false;
    };
  }, [visualization.type]);

  const exportChart = (type: 'png' | 'svg') => {
    const chart = chartRef.current;
    if (!chart) return;
    const url = chart.getDataURL({
      type,
      pixelRatio: type === 'png' ? 2 : 1,
      backgroundColor: darkMode ? '#212121' : '#ffffff',
      excludeComponents: ['toolbox'],
    });
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${visualization.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'chart'}.${type}`;
    anchor.click();
  };

  return (
    <div
      ref={containerRef}
      className="min-w-0 max-w-full"
      style={{ minHeight: Math.max(resolvedHeight, 300) + (showToolbar ? 40 : 0) }}
    >
      {showToolbar && (
        <div className="mb-2 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => exportChart('png')}
            className="rounded-md border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
          >
            Download PNG
          </button>
          <button
            type="button"
            onClick={() => exportChart('svg')}
            className="rounded-md border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
          >
            Download SVG
          </button>
          <button
            type="button"
            onClick={() => {
              const element = containerRef.current;
              if (!element) return;
              if (document.fullscreenElement === element) {
                void document.exitFullscreen();
              } else {
                void element.requestFullscreen();
              }
            }}
            className="rounded-md border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50"
          >
            Fullscreen
          </button>
        </div>
      )}
      {mapLoading ? (
        <div role="status" className="grid place-items-center text-sm text-gray-500" style={{ height: resolvedHeight }}>Loading local geographic data…</div>
      ) : mapError ? (
        <div role="alert" className="grid place-items-center rounded-lg bg-rose-50 px-5 text-center text-sm text-rose-800" style={{ height: resolvedHeight }}>Could not load the bundled world map: {mapError}</div>
      ) : (
        <ReactECharts
          option={option}
          notMerge
          lazyUpdate
          onChartReady={onChartReady}
          opts={{ renderer: 'svg' }}
          style={{ height: resolvedHeight, width: '100%' }}
        />
      )}
    </div>
  );
}
