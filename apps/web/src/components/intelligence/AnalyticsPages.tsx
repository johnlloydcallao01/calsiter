'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useIntelligenceStore } from '@/lib/intelligence/store';
import { analyzeDataset, correlation, datasetInsights, formatNumber, linearRegression, profileDataset, recommendCharts, type DatasetAnalysisContext } from '@/lib/intelligence/analytics';
import { profileDatasetWithDuckDB, type DuckDBProfile } from '@/lib/intelligence/duckdb';
import { createVisualization } from '@/lib/intelligence/charts';
import { downloadReportPdf } from '@/lib/intelligence/reportPdf';
import { chartTypes, createId, createTimestamp, type Dataset, type Report, type Visualization } from '@/lib/intelligence/types';
import { ChartView } from './ChartView';
import { DatasetExplorerPage } from './DatasetExplorer';
import { AskYourData } from './AskYourData';
import { Button, EmptyState, ErrorNotice, LinkButton, PageHeader, Panel, StatCard } from './ui';

const chartTypeLabels: Record<Visualization['type'], string> = {
  bar: 'Bar',
  line: 'Line',
  area: 'Area',
  pie: 'Pie',
  donut: 'Donut',
  scatter: 'Scatter',
  bubble: 'Bubble',
  histogram: 'Histogram',
  boxplot: 'Box plot',
  heatmap: 'Heatmap',
  treemap: 'Treemap',
  radar: 'Radar',
  funnel: 'Funnel',
  sankey: 'Sankey',
  map: 'Geographic points',
};
const aggregationOptions = ['sum', 'average', 'count', 'minimum', 'maximum'] as const;
const sortOptions = ['none', 'ascending', 'descending'] as const;

const dashboardSections = [
  { label: 'Overview', id: 'overview' },
  { label: 'Charts', id: 'visualizations' },
  { label: 'Statistics', id: 'statistics' },
  { label: 'Insights', id: 'insights' },
  { label: 'Data Explorer', id: 'data-explorer' },
];

export function DatasetAnalyticsHeader({
  dataset,
  onExportReport,
  exportingReport = false,
}: {
  dataset: Dataset;
  onExportReport?: () => void;
  exportingReport?: boolean;
}) {
  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
            <Link href="/intelligence/datasets" className="font-medium text-gray-500 hover:text-rose-700">My datasets</Link>
            <span className="text-gray-300">/</span>
            <Link href={`/intelligence/datasets/${dataset.id}`} className="min-w-0 break-words font-medium text-gray-500 hover:text-rose-700">{dataset.name}</Link>
          </div>
          <h1 className="mt-2 break-words text-xl font-bold tracking-tight text-gray-950 sm:text-2xl">{dataset.name}</h1>
          <p className="mt-1 text-sm text-gray-500">{dataset.rows.length.toLocaleString()} records · {dataset.columns.length} fields</p>
        </div>
        <div className="flex flex-wrap gap-2 sm:justify-end">
          {onExportReport && (
            <Button variant="secondary" onClick={onExportReport} disabled={exportingReport} className="w-full sm:w-auto">
              {exportingReport ? 'Generating PDF…' : 'Export full analysis PDF'}
            </Button>
          )}
          <LinkButton href={`/intelligence/datasets/${dataset.id}`} variant="secondary" className="flex-1 sm:flex-none">Dataset details</LinkButton>
          <LinkButton href={`/intelligence/datasets/${dataset.id}/schema`} variant="secondary" className="flex-1 sm:flex-none">Edit fields</LinkButton>
        </div>
      </div>
      <nav
        aria-label="Dataset dashboard sections"
        className="-mx-[10px] mb-6 flex gap-1 overflow-x-auto border-y border-gray-200 bg-white px-[10px] py-2 shadow-sm"
      >
        {dashboardSections.map((section) => (
          <Link
            key={section.id}
            href={`#${section.id}`}
            className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
          >
            {section.label}
          </Link>
        ))}
      </nav>
    </>
  );
}

export function AnalyticsOverviewPage({
  dataset,
  analysisContext,
  showHeader = true,
  showRecommendations = true,
}: {
  dataset: Dataset;
  analysisContext?: DatasetAnalysisContext;
  showHeader?: boolean;
  showRecommendations?: boolean;
}) {
  const analysis = useMemo(() => analysisContext ?? analyzeDataset(dataset), [analysisContext, dataset]);
  const { profile, recommendations } = analysis;
  const insights = analysis.insights.slice(0, 3);
  const [duckProfile, setDuckProfile] = useState<DuckDBProfile | null>(null);
  const [duckError, setDuckError] = useState<string | null>(null);
  const [duckLoading, setDuckLoading] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!dataset.rows.length) {
      setDuckProfile(null);
      setDuckError(null);
      setDuckLoading(false);
      return;
    }
    let active = true;
    setDuckLoading(true);
    setDuckError(null);
    void profileDatasetWithDuckDB(dataset)
      .then((result) => {
        if (active) setDuckProfile(result);
      })
      .catch((cause: unknown) => {
        if (active) setDuckError(cause instanceof Error ? cause.message : 'DuckDB-Wasm could not analyze this dataset.');
      })
      .finally(() => {
        if (active) setDuckLoading(false);
      });
    return () => {
      active = false;
    };
  }, [dataset, reload]);

  return (
    <>
      {showHeader && <DatasetAnalyticsHeader dataset={dataset} />}
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Records" value={profile.rowCount.toLocaleString()} />
          <StatCard label="Fields" value={profile.columnCount} />
          <StatCard label="Missing cells" value={profile.missingCount.toLocaleString()} detail="Across all fields" />
          <StatCard label="Duplicate records" value={profile.duplicateCount.toLocaleString()} detail="Exact row matches" />
        </div>

        <Panel title="Browser analytics engine" description="DuckDB-Wasm runs analytical queries in a browser worker; your dataset is read from local memory, not sent to a server.">
          {duckLoading ? (
            <div role="status" className="flex items-center gap-3 text-sm text-gray-600">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-rose-200 border-t-rose-600" />
              Starting the local analytics engine…
            </div>
          ) : duckProfile ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p role="status" className="text-sm text-emerald-800">
                DuckDB-Wasm analyzed {duckProfile.rowCount.toLocaleString()} records and found {duckProfile.missingCellCount.toLocaleString()} missing cells.
              </p>
              <span className="text-xs text-gray-500">{Object.keys(duckProfile.measures).length} numeric fields profiled in SQL</span>
            </div>
          ) : duckError ? (
            <div className="space-y-3">
              <ErrorNotice>DuckDB-Wasm could not start: {duckError} The built-in profile and statistics remain available locally.</ErrorNotice>
              <Button variant="secondary" onClick={() => setReload((value) => value + 1)}>Retry local engine</Button>
            </div>
          ) : (
            <p className="text-sm text-gray-500">Add records to run SQL-based profiling in the browser.</p>
          )}
        </Panel>

        {showRecommendations && (
          <Panel title="Recommended charts" description="Suggestions are based on detected field types and the values in this dataset." actions={<Link href="#visualizations" className="text-sm font-semibold text-rose-700 hover:underline">Customize charts</Link>}>
            {recommendations.length ? (
              <div className="grid gap-4 xl:grid-cols-2">
                {recommendations.map((recommendation) => {
                  const visualization = createVisualization(dataset, {
                    name: recommendation.title,
                    type: recommendation.type,
                    xFieldId: recommendation.xColumnId,
                    yFieldId: recommendation.yColumnId,
                    aggregation: recommendation.yColumnId ? 'sum' : 'count',
                  });
                  return (
                    <div key={`${recommendation.type}-${recommendation.xColumnId}-${recommendation.yColumnId ?? ''}`} className="min-w-0 rounded-xl border border-gray-200 p-3 sm:p-4">
                      <div className="mb-2 min-w-0">
                        <h3 className="text-sm font-semibold text-gray-900">{recommendation.title}</h3>
                        <p className="mt-1 text-xs text-gray-500">{recommendation.description}</p>
                      </div>
                      <ChartView dataset={dataset} visualization={visualization} height={260} showToolbar={false} />
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState title="Add fields and records to get chart suggestions" description="OpenMetric recommends visualizations based on dates, categories, and numeric fields." action={<LinkButton href="#data-explorer" variant="secondary">Open Data Explorer</LinkButton>} />
            )}
          </Panel>
        )}

        <Panel title="Observations" description="These patterns are calculated from your data and can be verified in Statistics.">
          {insights.length ? (
            <ul className="grid gap-3 md:grid-cols-3">
              {insights.map((insight) => (
                <li key={insight.title} className="rounded-lg border border-gray-200 p-4">
                  <p className={`text-sm font-semibold ${insight.kind === 'warning' ? 'text-amber-800' : insight.kind === 'positive' ? 'text-emerald-800' : 'text-gray-900'}`}>{insight.title}</p>
                  <p className="mt-2 text-xs leading-5 text-gray-600">{insight.description}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500">Add data to calculate verifiable observations.</p>
          )}
          <Link href="#insights" className="mt-4 inline-flex text-sm font-semibold text-rose-700 hover:underline">Explore all insights</Link>
        </Panel>
      </div>
    </>
  );
}

export function StatisticsPage({
  dataset,
  showHeader = true,
}: {
  dataset: Dataset;
  showHeader?: boolean;
}) {
  const profile = useMemo(() => profileDataset(dataset), [dataset]);
  const measures = dataset.columns.filter((column) => ['number', 'currency', 'percentage'].includes(column.type));
  const relationships = measures.flatMap((left, index) =>
    measures.slice(index + 1).map((right) => {
      const pairs = dataset.rows.map((row): [number | null, number | null] => [
        typeof row[left.id] === 'number' ? Number(row[left.id]) : null,
        typeof row[right.id] === 'number' ? Number(row[right.id]) : null,
      ]);
      return {
        left,
        right,
        result: correlation(pairs),
        regression: linearRegression(pairs),
      };
    }),
  );

  return (
    <>
      {showHeader && <DatasetAnalyticsHeader dataset={dataset} />}
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Records" value={profile.rowCount.toLocaleString()} />
          <StatCard label="Missing values" value={profile.missingCount.toLocaleString()} />
          <StatCard label="Duplicate rows" value={profile.duplicateCount.toLocaleString()} />
        </div>
        {dataset.columns.map((column) => {
          const stats = profile.columns[column.id];
          const numeric = ['number', 'currency', 'percentage'].includes(column.type);
          return (
            <Panel key={column.id} title={column.name} description={`${column.type}${column.unit ? ` · ${column.unit}` : ''} · ${stats.count.toLocaleString()} non-empty records · ${stats.unique.toLocaleString()} unique values`}>
              {numeric ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
                  {[
                    ['Minimum', stats.min === null ? '—' : formatNumber(Number(stats.min))],
                    ['Maximum', stats.max === null ? '—' : formatNumber(Number(stats.max))],
                    ['Sum', formatNumber(stats.sum)],
                    ['Mean', formatNumber(stats.mean)],
                    ['Median', formatNumber(stats.median)],
                    ['Mode', stats.mode ?? '—'],
                    ['Sample variance', formatNumber(stats.variance)],
                    ['Std. deviation', formatNumber(stats.standardDeviation)],
                    ['25th percentile', formatNumber(stats.q1)],
                    ['75th percentile', formatNumber(stats.q3)],
                    ['Potential outliers', stats.outlierCount.toLocaleString()],
                    ['Missing', stats.missing.toLocaleString()],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-lg bg-gray-50 px-3 py-3">
                      <p className="text-xs text-gray-500">{label}</p>
                      <p className="mt-1 break-words text-sm font-semibold text-gray-900">{value}</p>
                    </div>
                  ))}
                </div>
              ) : column.type === 'date' ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  <StatCard label="Earliest date" value={stats.dateStart ? new Date(stats.dateStart).toLocaleDateString() : '—'} />
                  <StatCard label="Latest date" value={stats.dateEnd ? new Date(stats.dateEnd).toLocaleDateString() : '—'} />
                  <StatCard label="Missing" value={stats.missing.toLocaleString()} />
                </div>
              ) : (
                <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Most frequent values</p>
                    {stats.frequentValues.length ? (
                      <ul className="space-y-2">
                        {stats.frequentValues.map((item) => (
                          <li key={item.value} className="flex items-center justify-between gap-3 text-sm">
                            <span className="truncate text-gray-700">{item.value}</span>
                            <span className="shrink-0 font-medium text-gray-900">{item.count.toLocaleString()} <span className="font-normal text-gray-500">({stats.count ? ((item.count / stats.count) * 100).toFixed(1) : '0'}%)</span></span>
                          </li>
                        ))}
                      </ul>
                    ) : <p className="text-sm text-gray-500">No values yet.</p>}
                  </div>
                  <div className="grid content-start gap-3 sm:grid-cols-2">
                    <StatCard label="Unique values" value={stats.unique.toLocaleString()} />
                    <StatCard label="Missing" value={stats.missing.toLocaleString()} />
                  </div>
                </div>
              )}
            </Panel>
          );
        })}

        <Panel title="Relationships between numeric fields" description="Pearson correlation, sample covariance, and least-squares linear regression use pairwise complete records. Correlation does not imply causation.">
          {relationships.length ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead><tr className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-500"><th className="px-3 py-3">Fields</th><th className="px-3 py-3">Pairs</th><th className="px-3 py-3">Correlation</th><th className="px-3 py-3">Covariance</th><th className="px-3 py-3">Linear fit</th></tr></thead>
                <tbody>
                  {relationships.map(({ left, right, result, regression }) => {
                    return (
                      <tr key={`${left.id}-${right.id}`} className="border-b border-gray-100 last:border-0">
                        <td className="px-3 py-3 font-medium text-gray-800">{left.name} × {right.name}</td>
                        <td className="px-3 py-3 text-gray-600">{result.count.toLocaleString()}</td>
                        <td className="px-3 py-3 text-gray-600">{formatNumber(result.correlation, 4)}</td>
                        <td className="px-3 py-3 text-gray-600">{formatNumber(result.covariance, 4)}</td>
                        <td className="px-3 py-3 text-gray-600">
                          {regression
                            ? `y = ${formatNumber(regression.slope, 4)}x ${regression.intercept < 0 ? '−' : '+'} ${formatNumber(Math.abs(regression.intercept), 4)} · R² ${formatNumber(regression.rSquared, 3)}`
                            : 'Not enough variation'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <p className="text-sm text-gray-500">Add at least two numeric fields to calculate correlations and regression.</p>}
        </Panel>
      </div>
    </>
  );
}

export function InsightsPage({
  dataset,
  showHeader = true,
}: {
  dataset: Dataset;
  showHeader?: boolean;
}) {
  const insights = useMemo(() => datasetInsights(dataset), [dataset]);
  return (
    <>
      {showHeader && <DatasetAnalyticsHeader dataset={dataset} />}
      <Panel title="Calculated observations" description="Insights use transparent rules and can be checked in the underlying records and Statistics view. They are not AI-generated advice.">
        {insights.length ? (
          <div className="space-y-3">
            {insights.map((insight, index) => (
              <article key={`${index}-${insight.title}`} className="flex gap-3 rounded-lg border border-gray-200 p-4">
                <span className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${insight.kind === 'warning' ? 'bg-amber-500' : insight.kind === 'positive' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                <div>
                  <h2 className="text-sm font-semibold text-gray-900">{insight.title}</h2>
                  <p className="mt-1 text-sm leading-6 text-gray-600">{insight.description}</p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="There are no patterns to report yet" description="Add several records, including numeric or categorical fields, to calculate observations." action={<LinkButton href="#data-explorer" variant="secondary">Add records</LinkButton>} />
        )}
      </Panel>
    </>
  );
}

export function VisualizationsPage({
  dataset,
  showHeader = true,
}: {
  dataset: Dataset;
  showHeader?: boolean;
}) {
  const saveVisualization = useIntelligenceStore((state) => state.saveVisualization);
  const deleteVisualization = useIntelligenceStore((state) => state.deleteVisualization);
  const recommendations = useMemo(() => recommendCharts(dataset), [dataset]);
  const recommendedCharts = useMemo(
    () => recommendations.map((recommendation) => ({
      recommendation,
      visualization: createVisualization(dataset, {
        name: recommendation.title,
        type: recommendation.type,
        xFieldId: recommendation.xColumnId,
        yFieldId: recommendation.yColumnId,
        aggregation: recommendation.yColumnId ? 'sum' : 'count',
      }),
    })),
    [dataset, recommendations],
  );
  const [config, setConfig] = useState<Visualization>(
    () => dataset.visualizations?.[0] ?? recommendedCharts[0]?.visualization ?? createVisualization(dataset),
  );
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setConfig(dataset.visualizations?.[0] ?? recommendedCharts[0]?.visualization ?? createVisualization(dataset));
    setError(null);
    setNotice(null);
  }, [dataset.id]);

  function setValue<K extends keyof Visualization>(field: K, value: Visualization[K]) {
    setConfig((current) => ({ ...current, [field]: value }));
  }

  async function save() {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await saveVisualization(dataset.id, config);
      setNotice('Visualization saved to this dataset.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the visualization.');
    } finally {
      setBusy(false);
    }
  }

  async function removeSaved() {
    if (!window.confirm(`Delete the saved visualization "${config.name}"?`)) return;
    setBusy(true);
    setError(null);
    try {
      await deleteVisualization(dataset.id, config.id);
      setConfig(createVisualization(dataset));
      setNotice('Saved visualization deleted.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete the visualization.');
    } finally {
      setBusy(false);
    }
  }

  const saved = dataset.visualizations ?? [];

  return (
    <>
      {showHeader && <DatasetAnalyticsHeader dataset={dataset} />}
      <Panel
        title="Recommended charts"
        description="Suggestions are based on detected field types and the values in this dataset. Select a chart to load it into the builder."
      >
        <div className="space-y-6">
          {recommendations.length > 0 ? (
            <div className="grid gap-4 xl:grid-cols-2">
              {recommendedCharts.map(({ recommendation, visualization }) => {
                const selected =
                  config.type === visualization.type &&
                  config.xFieldId === visualization.xFieldId &&
                  config.yFieldId === visualization.yFieldId &&
                  config.name === visualization.name;

                return (
                  <div
                    key={`${recommendation.type}-${recommendation.xColumnId}-${recommendation.yColumnId ?? ''}`}
                    className="min-w-0 rounded-xl border border-gray-200 p-3 sm:p-4"
                  >
                    <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-gray-900">{recommendation.title}</h3>
                        <p className="mt-1 text-xs text-gray-500">{recommendation.description}</p>
                      </div>
                      <Button
                        variant={selected ? 'primary' : 'secondary'}
                        aria-pressed={selected}
                        onClick={() => setConfig(visualization)}
                      >
                        {selected ? 'Selected' : 'Use chart'}
                      </Button>
                    </div>
                    <ChartView dataset={dataset} visualization={visualization} height={220} showToolbar={false} />
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="Add fields and records to get chart suggestions"
              description="OpenMetric recommends visualizations based on dates, categories, and numeric fields."
              action={<LinkButton href="#data-explorer" variant="secondary">Open Data Explorer</LinkButton>}
            />
          )}
          <div className="grid gap-5 xl:grid-cols-[minmax(18rem,0.8fr)_minmax(0,1.4fr)]">
          <section aria-labelledby="chart-builder-title" className="min-w-0 rounded-xl border border-gray-200 p-3 sm:p-4">
            <div className="mb-4">
              <h3 id="chart-builder-title" className="text-base font-semibold text-gray-900">Chart builder</h3>
              <p className="mt-1 text-sm text-gray-500">Choose fields, aggregation, grouping, filters, sorting, and appearance.</p>
            </div>
            {saved.length > 0 && (
              <label className="mb-4 block">
                <span className="mb-1 block text-xs font-medium text-gray-600">Saved visualizations</span>
                <select
                  value={saved.some((item) => item.id === config.id) ? config.id : ''}
                  onChange={(event) => {
                    const selected = saved.find((item) => item.id === event.target.value);
                    if (selected) setConfig(selected);
                  }}
                  className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
                >
                  <option value="">New visualization</option>
                  {saved.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
            )}
            <div className="space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-gray-600">Chart name</span>
                <input value={config.name} onChange={(event) => setValue('name', event.target.value)} className="min-h-10 w-full rounded-lg border border-gray-300 px-3 text-sm" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-gray-600">Chart type</span>
                <select value={config.type} onChange={(event) => setValue('type', event.target.value as Visualization['type'])} className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm">
                  {chartTypes.map((type) => <option key={type} value={type}>{chartTypeLabels[type]}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-gray-600">{config.type === 'map' ? 'Longitude / X field' : config.type === 'sankey' ? 'Source / X field' : 'X-axis / category field'}</span>
                <select value={config.xFieldId} onChange={(event) => setValue('xFieldId', event.target.value)} className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm">
                  {dataset.columns.map((column) => <option key={column.id} value={column.id}>{column.name} · {column.type}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-gray-600">{config.type === 'map' ? 'Latitude / Y field' : config.type === 'sankey' ? 'Measure field (optional)' : 'Y-axis / measure field'}</span>
                <select value={config.yFieldId ?? ''} onChange={(event) => setValue('yFieldId', event.target.value || undefined)} className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm">
                  <option value="">Count records</option>
                  {dataset.columns.map((column) => <option key={column.id} value={column.id}>{column.name} · {column.type}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-gray-600">{config.type === 'sankey' ? 'Destination field' : 'Group / series field'}</span>
                <select value={config.groupFieldId ?? ''} onChange={(event) => setValue('groupFieldId', event.target.value || undefined)} className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm">
                  <option value="">No grouping</option>
                  {dataset.columns.map((column) => <option key={column.id} value={column.id}>{column.name} · {column.type}</option>)}
                </select>
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block min-w-0">
                  <span className="mb-1 block text-xs font-medium text-gray-600">Aggregation</span>
                  <select value={config.aggregation} onChange={(event) => setValue('aggregation', event.target.value as Visualization['aggregation'])} className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-2 text-sm">
                    <option value="sum">Sum</option><option value="average">Average</option><option value="count">Count</option><option value="minimum">Minimum</option><option value="maximum">Maximum</option>
                  </select>
                </label>
                <label className="block min-w-0">
                  <span className="mb-1 block text-xs font-medium text-gray-600">Sort categories</span>
                  <select value={config.sort} onChange={(event) => setValue('sort', event.target.value as Visualization['sort'])} className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-2 text-sm">
                    <option value="none">Original order</option><option value="ascending">Value: low to high</option><option value="descending">Value: high to low</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                <label className="block min-w-0">
                  <span className="mb-1 block text-xs font-medium text-gray-600">Filter field</span>
                  <select value={config.filterFieldId ?? ''} onChange={(event) => setValue('filterFieldId', event.target.value || undefined)} className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm">
                    <option value="">No filter</option>
                    {dataset.columns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-gray-600">Color</span>
                  <input type="color" value={config.color} onChange={(event) => setValue('color', event.target.value)} className="h-10 w-14 cursor-pointer rounded-md border border-gray-300 bg-white p-1" />
                </label>
              </div>
              {config.filterFieldId && (
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-gray-600">Include values containing</span>
                  <input value={config.filterText ?? ''} onChange={(event) => setValue('filterText', event.target.value)} placeholder="Leave blank to include all" className="min-h-10 w-full rounded-lg border border-gray-300 px-3 text-sm" />
                </label>
              )}
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-gray-600">Bubble size field (bubble chart only)</span>
                <select value={config.sizeFieldId ?? ''} onChange={(event) => setValue('sizeFieldId', event.target.value || undefined)} className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm">
                  <option value="">Default size</option>
                  {dataset.columns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
                </select>
              </label>
              <div className="flex flex-wrap gap-4 pt-1 text-sm text-gray-700">
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={config.showLegend} onChange={(event) => setValue('showLegend', event.target.checked)} /> Legend</label>
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={config.showLabels} onChange={(event) => setValue('showLabels', event.target.checked)} /> Labels</label>
              </div>
              {error && <ErrorNotice>{error}</ErrorNotice>}
              {notice && <p role="status" className="text-sm text-emerald-700">{notice}</p>}
              <div className="flex flex-wrap gap-2 pt-1">
                <Button onClick={() => void save()} disabled={busy || !config.name.trim()}>{busy ? 'Saving…' : 'Save visualization'}</Button>
                {saved.some((item) => item.id === config.id) && <Button variant="danger" onClick={() => void removeSaved()} disabled={busy}>Delete saved chart</Button>}
              </div>
            </div>
          </section>
          <section aria-labelledby="chart-preview-title" className="min-w-0 rounded-xl border border-gray-200 p-3 sm:p-4">
            <div className="mb-4">
              <h3 id="chart-preview-title" className="text-base font-semibold text-gray-900">Chart preview</h3>
              <p className="mt-1 text-sm text-gray-500">
                {config.name ? `${config.name} · ` : ''}Hover for details, use the chart toolbox to save, and use the controls to customize your view.
              </p>
            </div>
            {dataset.rows.length ? <ChartView dataset={dataset} visualization={config} height={500} /> : <EmptyState title="Add records before building a chart" description="Charts will update automatically when you add data in the explorer." action={<LinkButton href="#data-explorer" variant="secondary">Open Data Explorer</LinkButton>} />}
          </section>
        </div>
        {!!saved.length && (
          <section aria-labelledby="saved-visualizations-title" className="border-t border-gray-200 pt-5">
            <h3 id="saved-visualizations-title" className="text-base font-semibold text-gray-900">Saved visualizations</h3>
            <p className="mt-1 text-sm text-gray-500">Saved with this dataset in the current browser.</p>
            <div className="flex flex-wrap gap-2">
              {saved.map((item) => (
                <Button key={item.id} variant="secondary" onClick={() => setConfig(item)} className="max-w-full text-left">{item.name} <span className="shrink-0 text-xs text-gray-400">{chartTypeLabels[item.type]}</span></Button>
              ))}
            </div>
          </section>
        )}
      </div>
      </Panel>
    </>
  );
}

function DashboardSection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-32 space-y-4">
      <div>
        <h2 id={`${id}-heading`} className="text-xl font-bold tracking-tight text-gray-950 sm:text-2xl">{title}</h2>
        <p className="mt-1 text-sm text-gray-600">{description}</p>
      </div>
      {children}
    </section>
  );
}

const dashboardSectionByView: Record<string, string> = {
  analytics: 'overview',
  explorer: 'data-explorer',
  visualizations: 'visualizations',
  statistics: 'statistics',
  insights: 'insights',
};

export function DatasetDashboardPage({
  dataset,
  initialSection = 'analytics',
}: {
  dataset: Dataset;
  initialSection?: string;
}) {
  const saveReport = useIntelligenceStore((state) => state.saveReport);
  const [exportingReport, setExportingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportNotice, setReportNotice] = useState<string | null>(null);
  const analysisContext = useMemo(() => analyzeDataset(dataset), [dataset]);
  const targetSection = dashboardSectionByView[initialSection] ?? initialSection;

  async function exportFullReport() {
    setExportingReport(true);
    setReportError(null);
    setReportNotice(null);
    try {
      const report: Report = {
        id: createId(),
        name: `${dataset.name} analysis report`,
        datasetId: dataset.id,
        sections: ['summary', 'statistics', 'insights', 'charts', 'data'],
        createdAt: createTimestamp(),
      };
      await downloadReportPdf(report, dataset);
      try {
        await saveReport(report);
        setReportNotice('Full analysis PDF downloaded and saved in Reports for later regeneration.');
      } catch (cause) {
        const reason = cause instanceof Error ? cause.message : 'The report could not be saved locally.';
        throw new Error(`The PDF was downloaded, but ${reason}`);
      }
    } catch (cause) {
      setReportError(cause instanceof Error ? cause.message : 'The full analysis PDF could not be generated.');
    } finally {
      setExportingReport(false);
    }
  }

  useEffect(() => {
    if (targetSection === 'overview') return;
    document.getElementById(targetSection)?.scrollIntoView({ block: 'start' });
  }, [dataset.id, targetSection]);

  return (
    <>
      <DatasetAnalyticsHeader dataset={dataset} onExportReport={() => void exportFullReport()} exportingReport={exportingReport} />
      {reportError && <ErrorNotice>{reportError}</ErrorNotice>}
      {reportNotice && <p role="status" className="mb-4 text-sm text-emerald-700">{reportNotice}</p>}
      <div className="space-y-10 pb-10">
        <DashboardSection
          id="overview"
          title="Overview"
          description="A quick summary of data quality, local analytics, and the strongest patterns in your dataset."
        >
          <AnalyticsOverviewPage dataset={dataset} analysisContext={analysisContext} showHeader={false} showRecommendations={false} />
        </DashboardSection>
        <DashboardSection
          id="visualizations"
          title="Charts"
          description="Start with a recommendation or customize a chart from your data."
        >
          <VisualizationsPage dataset={dataset} showHeader={false} />
        </DashboardSection>
        <DashboardSection
          id="statistics"
          title="Statistics"
          description="Review field distributions, descriptive measures, missing values, and numeric relationships."
        >
          <StatisticsPage dataset={dataset} showHeader={false} />
        </DashboardSection>
        <DashboardSection
          id="insights"
          title="Insights"
          description="Calculated observations are transparent patterns from your records, not AI-generated advice."
        >
          <InsightsPage dataset={dataset} showHeader={false} />
        </DashboardSection>
        <DashboardSection
          id="data-explorer"
          title="Data Explorer"
          description="Search, filter, sort, and edit records; use the cleaning tools to reshape your data."
        >
          <DatasetExplorerPage dataset={dataset} showHeader={false} />
        </DashboardSection>
      </div>
      <AskYourData dataset={dataset} analysisContext={analysisContext} />
    </>
  );
}
