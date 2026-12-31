'use client';

import Link from 'next/link';
import { useIntelligenceStore } from '@/lib/intelligence/store';
import { DatasetDashboardPage } from './AnalyticsPages';
import { DatasetDetailPage, DatasetListPage, ImportDatasetPage, NewDatasetPage } from './DatasetManagement';
import { DatasetSchemaPage } from './DatasetExplorer';
import {
  ExploreSamplesPage,
  HelpPage,
  IntelligenceHomePage,
  PrivacyPage,
  ProjectDetailPage,
  ProjectsPage,
  ReportsPage,
  TemplateDetailPage,
  TemplatesPage,
} from './WorkspacePages';
import {
  PaceCalculatorPage,
  PercentageCalculatorPage,
  StatisticalCalculatorPage,
  ToolsPage,
  UnitConverterPage,
} from './ToolsPages';
import { IntelligenceMenuPage } from './IntelligenceMenuPage';
import { EmptyState } from './ui';

function WorkspaceUnavailable() {
  const isLoading = useIntelligenceStore((state) => state.isLoading);
  const error = useIntelligenceStore((state) => state.error);
  const initialize = useIntelligenceStore((state) => state.initialize);

  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <div className="mx-auto mb-5 h-8 w-8 animate-spin rounded-full border-2 border-rose-200 border-t-rose-600" hidden={!isLoading} />
      <h1 className="text-xl font-semibold text-gray-900">{isLoading ? 'Opening your local workspace…' : 'Local workspace unavailable'}</h1>
      {error && <p role="alert" className="mt-3 text-sm leading-6 text-rose-700">{error}</p>}
      {isLoading ? (
        <p className="mt-2 text-sm text-gray-500">Your datasets are loaded directly from this browser.</p>
      ) : (
        <button type="button" onClick={() => void initialize()} className="mt-5 rounded-lg bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-800">Retry local storage</button>
      )}
    </div>
  );
}

function NotFound({ segments }: { segments: string[] }) {
  const label = segments.join('/');
  return (
    <EmptyState
      title="OpenMetric page not found"
      description={`There is no workspace page at /intelligence/${label}. Use the navigation to return to a supported page.`}
      action={<Link href="/intelligence" className="inline-flex min-h-10 items-center rounded-lg bg-rose-700 px-4 text-sm font-semibold text-white hover:bg-rose-800">Open workspace home</Link>}
    />
  );
}

function DatasetMissing({ datasetId }: { datasetId: string }) {
  return (
    <EmptyState
      title="Dataset not found"
      description={`No dataset with ID "${datasetId}" is saved in this browser. It may have been deleted or you may be using a different browser profile.`}
      action={<Link href="/intelligence/datasets" className="inline-flex min-h-10 items-center rounded-lg bg-rose-700 px-4 text-sm font-semibold text-white hover:bg-rose-800">Back to datasets</Link>}
    />
  );
}

export function IntelligenceRouter({ segments }: { segments: string[] }) {
  const isReady = useIntelligenceStore((state) => state.isReady);
  const datasets = useIntelligenceStore((state) => state.datasets);

  if (!isReady) return <WorkspaceUnavailable />;
  if (!segments.length) return <IntelligenceHomePage />;

  const [section, identity, view] = segments;

  if (section === 'menu') {
    return segments.length === 1 ? <IntelligenceMenuPage /> : <NotFound segments={segments} />;
  }

  if (section === 'datasets') {
    if (!identity) return <DatasetListPage />;
    if (identity === 'new') return view ? <NotFound segments={segments} /> : <NewDatasetPage />;
    if (segments.length === 2) return <DatasetDetailPage datasetId={identity} />;
    const dataset = datasets.find((item) => item.id === identity);
    if (!dataset) return <DatasetMissing datasetId={identity} />;
    if (segments.length !== 3) return <NotFound segments={segments} />;
    switch (view) {
      case 'analytics':
      case 'explorer':
      case 'visualizations':
      case 'statistics':
      case 'insights':
        return <DatasetDashboardPage dataset={dataset} initialSection={view} />;
      case 'schema':
        return <DatasetSchemaPage dataset={dataset} />;
      default:
        return <NotFound segments={segments} />;
    }
  }

  if (section === 'import') return segments.length === 1 ? <ImportDatasetPage /> : <NotFound segments={segments} />;
  if (section === 'projects') {
    if (segments.length === 1) return <ProjectsPage />;
    if (segments.length === 2) return <ProjectDetailPage projectId={identity} />;
    return <NotFound segments={segments} />;
  }
  if (section === 'templates') {
    if (segments.length === 1) return <TemplatesPage />;
    if (segments.length === 2) return <TemplateDetailPage slug={identity} />;
    return <NotFound segments={segments} />;
  }
  if (section === 'explore') return segments.length === 1 ? <ExploreSamplesPage /> : <NotFound segments={segments} />;
  if (section === 'reports') return segments.length === 1 ? <ReportsPage /> : <NotFound segments={segments} />;
  if (section === 'help') return segments.length === 1 ? <HelpPage /> : <NotFound segments={segments} />;
  if (section === 'privacy') return segments.length === 1 ? <PrivacyPage /> : <NotFound segments={segments} />;
  if (section === 'tools') {
    if (segments.length === 1) return <ToolsPage />;
    if (segments.length !== 2) return <NotFound segments={segments} />;
    switch (identity) {
      case 'percentage-calculator':
        return <PercentageCalculatorPage />;
      case 'statistical-calculator':
        return <StatisticalCalculatorPage />;
      case 'unit-converter':
        return <UnitConverterPage />;
      case 'pace-calculator':
        return <PaceCalculatorPage />;
      default:
        return <NotFound segments={segments} />;
    }
  }
  return <NotFound segments={segments} />;
}
