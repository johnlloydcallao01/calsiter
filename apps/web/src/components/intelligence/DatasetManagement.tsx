'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, type ChangeEvent, type DragEvent } from 'react';
import { Button, EmptyState, ErrorNotice, LinkButton, LocalDataNotice, PageHeader, Panel, StatCard, formatDate } from './ui';
import { coerceCell, createBlankDataset, exportDataset, parseDatasetFile, parsePastedData } from '@/lib/intelligence/data';
import { createDatasetFromTemplate } from '@/lib/intelligence/templates';
import { useIntelligenceStore } from '@/lib/intelligence/store';
import { displayCellValue, fieldTypes, type Dataset, type FieldType } from '@/lib/intelligence/types';

const fieldTypeLabels: Record<FieldType, string> = {
  text: 'Text',
  number: 'Number',
  currency: 'Currency',
  percentage: 'Percentage',
  date: 'Date',
  duration: 'Duration',
  category: 'Category',
  boolean: 'Boolean',
  url: 'URL',
  custom: 'Custom unit',
};

function appPath(path: string): string {
  return `/intelligence${path ? `/${path}` : ''}`;
}

function DatasetCard({ dataset }: { dataset: Dataset }) {
  const router = useRouter();
  const projects = useIntelligenceStore((state) => state.projects);
  const duplicateDataset = useIntelligenceStore((state) => state.duplicateDataset);
  const updateDatasetName = useIntelligenceStore((state) => state.updateDatasetName);
  const deleteDataset = useIntelligenceStore((state) => state.deleteDataset);
  const assignDatasetToProject = useIntelligenceStore((state) => state.assignDatasetToProject);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The dataset action could not be completed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <Link href={appPath(`datasets/${dataset.id}`)} className="break-words text-base font-semibold text-gray-900 hover:text-rose-700">
            {dataset.name}
          </Link>
          <p className="mt-1 line-clamp-2 text-sm text-gray-500">
            {dataset.description || 'No description added.'}
          </p>
          <p className="mt-3 text-xs text-gray-500">
            {dataset.rows.length.toLocaleString()} records · {dataset.columns.length} fields · Updated {formatDate(dataset.updatedAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 sm:shrink-0">
          <LinkButton href={appPath(`datasets/${dataset.id}/analytics`)} variant="secondary" className="min-h-9 px-3 py-1 text-xs">
            Analyze
          </LinkButton>
          <LinkButton href={appPath(`datasets/${dataset.id}/explorer`)} variant="secondary" className="min-h-9 px-3 py-1 text-xs">
            Explore data
          </LinkButton>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4">
        <label className="sr-only" htmlFor={`project-${dataset.id}`}>Organize in project</label>
        <select
          id={`project-${dataset.id}`}
          value={dataset.projectId ?? ''}
          disabled={busy}
          onChange={(event) => void run(() => assignDatasetToProject(dataset.id, event.target.value || undefined))}
          className="min-h-9 w-full min-w-0 rounded-lg border border-gray-200 bg-white px-3 text-xs text-gray-700 sm:w-auto sm:max-w-56"
        >
          <option value="">No project</option>
          {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
        </select>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            const name = window.prompt('Rename this dataset', dataset.name);
            if (name !== null) void run(() => updateDatasetName(dataset.id, name));
          }}
          className="rounded-md px-2.5 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50"
        >
          Rename
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void run(() => duplicateDataset(dataset.id))}
          className="rounded-md px-2.5 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50"
        >
          Duplicate
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            if (window.confirm(`Delete "${dataset.name}" and its saved reports from this browser?`)) {
              void run(() => deleteDataset(dataset.id));
            }
          }}
          className="rounded-md px-2.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
        >
          Delete
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void exportDataset(dataset, 'csv')}
          className="rounded-md px-2.5 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50"
        >
          Export CSV
        </button>
      </div>
      {error && <div className="mt-3"><ErrorNotice>{error}</ErrorNotice></div>}
      {busy && <p aria-live="polite" className="mt-2 text-xs text-gray-500">Saving locally…</p>}
    </article>
  );
}

export function DatasetListPage() {
  const datasets = useIntelligenceStore((state) => state.datasets);
  const [search, setSearch] = useState('');
  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...datasets]
      .filter((dataset) => !query || `${dataset.name} ${dataset.description}`.toLowerCase().includes(query))
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
  }, [datasets, search]);

  return (
    <>
      <PageHeader
        eyebrow="Workspace"
        title="My datasets"
        subtitle="Find, organize, and manage the data saved on this device."
        actions={
          <>
            <LinkButton href={appPath('datasets/new')} variant="secondary">Create dataset</LinkButton>
            <LinkButton href={appPath('import')}>Import data</LinkButton>
          </>
        }
      />
      <div className="mb-5">
        <label htmlFor="dataset-search" className="sr-only">Search datasets</label>
        <input
          id="dataset-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search datasets by name or description"
          className="min-h-11 w-full max-w-xl rounded-lg border border-gray-300 bg-white px-4 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-100"
        />
      </div>
      {visible.length ? (
        <div className="space-y-3">{visible.map((dataset) => <DatasetCard key={dataset.id} dataset={dataset} />)}</div>
      ) : datasets.length ? (
        <EmptyState title="No matching datasets" description="Try another search, or clear the search field." />
      ) : (
        <EmptyState
          title="Your workspace is ready"
          description="Import a file, paste a table, or start with a blank dataset. Records stay local; optional advice requests send aggregate evidence to Gemini."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <LinkButton href={appPath('import')}>Import data</LinkButton>
              <LinkButton href={appPath('datasets/new')} variant="secondary">Create manually</LinkButton>
            </div>
          }
        />
      )}
    </>
  );
}

export function NewDatasetPage() {
  const router = useRouter();
  const saveDataset = useIntelligenceStore((state) => state.saveDataset);
  const [name, setName] = useState('');
  const [columns, setColumns] = useState('Date, Category, Value');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const dataset = createBlankDataset(name, columns.split(/[\n,]/));
      await saveDataset(dataset);
      router.push(appPath(`datasets/${dataset.id}/explorer`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create the dataset.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="New dataset" title="Start with a blank dataset" subtitle="Add fields now, then enter or paste records in the Data Explorer." />
      <div className="max-w-2xl space-y-5">
        <LocalDataNotice />
        <Panel title="Dataset setup">
          <form onSubmit={submit} className="space-y-5">
            <div>
              <label htmlFor="new-dataset-name" className="mb-1.5 block text-sm font-medium text-gray-700">Dataset name</label>
              <input id="new-dataset-name" required value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Weekly training log" className="min-h-11 w-full rounded-lg border border-gray-300 px-3 text-sm focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-100" />
            </div>
            <div>
              <label htmlFor="new-dataset-columns" className="mb-1.5 block text-sm font-medium text-gray-700">Fields</label>
              <textarea id="new-dataset-columns" rows={4} value={columns} onChange={(event) => setColumns(event.target.value)} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-100" />
              <p className="mt-1.5 text-xs text-gray-500">Separate field names with commas or line breaks. You can change names and types later.</p>
            </div>
            {error && <ErrorNotice>{error}</ErrorNotice>}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create dataset'}</Button>
              <LinkButton href={appPath('datasets')} variant="secondary">Cancel</LinkButton>
            </div>
          </form>
        </Panel>
      </div>
    </>
  );
}

export function ImportDatasetPage() {
  const router = useRouter();
  const saveDataset = useIntelligenceStore((state) => state.saveDataset);
  const [name, setName] = useState('');
  const [pending, setPending] = useState<Dataset | null>(null);
  const [paste, setPaste] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function acceptPending(dataset: Dataset) {
    setName(dataset.name);
    setPending(dataset);
    setError(null);
  }

  async function readFile(file: File) {
    setBusy(true);
    setError(null);
    setPending(null);
    try {
      acceptPending(await parseDatasetFile(file));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not import this file.');
    } finally {
      setBusy(false);
    }
  }

  async function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) await readFile(file);
    event.target.value = '';
  }

  async function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) await readFile(file);
  }

  function changeColumn(index: number, field: 'name' | 'type' | 'unit', value: string) {
    setPending((current) => {
      if (!current) return current;
      const target = current.columns[index];
      if (!target) return current;
      if (field === 'type') {
        const type = fieldTypes.find((candidate) => candidate === value);
        if (!type) return current;
        const columns = current.columns.map((column, columnIndex) =>
          columnIndex === index ? { ...column, type } : column,
        );
        const rows = current.rows.map((row) => ({
          ...row,
          [target.id]: coerceCell(row[target.id], type),
        }));
        return { ...current, columns, rows };
      }
      const columns = current.columns.map((column, columnIndex) =>
        columnIndex === index ? { ...column, [field]: value } : column,
      );
      return { ...current, columns };
    });
  }

  async function savePending() {
    if (!pending) return;
    setBusy(true);
    setError(null);
    try {
      const columns = pending.columns.map((column) => ({ ...column, name: column.name.trim() }));
      if (columns.some((column) => !column.name)) throw new Error('Every field needs a name.');
      if (new Set(columns.map((column) => column.name.toLowerCase())).size !== columns.length) {
        throw new Error('Field names must be unique.');
      }
      const dataset = await saveDataset({ ...pending, name: name.trim(), columns });
      router.push(appPath(`datasets/${dataset.id}/schema`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save the imported dataset.');
    } finally {
      setBusy(false);
    }
  }

  function createFromPaste() {
    setError(null);
    try {
      const dataset = parsePastedData(paste, name.trim() || 'Pasted data');
      acceptPending(dataset);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not parse the pasted data.');
    }
  }

  return (
    <>
      <PageHeader eyebrow="Import" title="Bring your data in" subtitle="Import common table formats or paste tabular data. Files are read in your browser and are not uploaded." />
      <div className="space-y-5">
        <LocalDataNotice />
        <div className="grid gap-5 lg:grid-cols-2">
          <Panel title="Upload a file" description="CSV, TSV, Excel, JSON, or JSON Lines">
            <label
              htmlFor="dataset-file"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => void onDrop(event)}
              className="flex min-h-48 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 px-5 text-center transition-colors hover:border-rose-400 hover:bg-rose-50/50"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-rose-600 shadow-sm">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                  <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14v4.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <span className="mt-3 text-sm font-semibold text-gray-800">{busy ? 'Reading your file…' : 'Drop a file here or browse'}</span>
              <span className="mt-1 text-xs text-gray-500">The first worksheet is used for Excel workbooks.</span>
              <input id="dataset-file" type="file" accept=".csv,.tsv,.txt,.xls,.xlsx,.json,.jsonl,.ndjson" onChange={(event) => void onFileChange(event)} className="sr-only" />
            </label>
          </Panel>
          <Panel title="Paste a table" description="Use a header row followed by tab-separated or comma-separated values, or paste JSON.">
            <textarea
              value={paste}
              onChange={(event) => setPaste(event.target.value)}
              rows={7}
              placeholder={'Date\\tDistance\\tDuration\\n2026-06-01\\t5.2\\t00:28:40'}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 font-mono text-xs focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-100"
            />
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input value={name} onChange={(event) => setName(event.target.value)} aria-label="Pasted dataset name" placeholder="Dataset name" className="min-h-10 w-full min-w-0 rounded-lg border border-gray-300 px-3 text-sm focus:border-rose-500 focus:outline-none sm:flex-1" />
              <Button variant="secondary" onClick={createFromPaste}>Preview pasted data</Button>
            </div>
          </Panel>
        </div>

        {error && <ErrorNotice>{error}</ErrorNotice>}

        {pending && (
          <Panel
            title="Review detected fields"
            description={`${pending.rows.length.toLocaleString()} records · ${pending.columns.length} fields. OpenMetric suggests field types from names and values; change them before saving if needed.`}
            actions={<Button onClick={() => void savePending()} disabled={busy}>{busy ? 'Saving…' : 'Save dataset locally'}</Button>}
          >
            <div className="mb-4 max-w-md">
              <label htmlFor="pending-name" className="mb-1 block text-xs font-medium text-gray-600">Dataset name</label>
              <input id="pending-name" value={name} onChange={(event) => setName(event.target.value)} className="min-h-10 w-full rounded-lg border border-gray-300 px-3 text-sm focus:border-rose-500 focus:outline-none" />
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full border-separate border-spacing-0 text-left text-sm">
                <thead>
                  <tr>{['Field name', 'Suggested type', 'Unit', 'Sample values'].map((heading) => <th key={heading} className="border-b border-gray-200 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{heading}</th>)}</tr>
                </thead>
                <tbody>
                  {pending.columns.map((column, index) => (
                    <tr key={column.id}>
                      <td className="border-b border-gray-100 px-3 py-2">
                        <input value={column.name} onChange={(event) => changeColumn(index, 'name', event.target.value)} aria-label={`Field ${index + 1} name`} className="min-h-9 w-48 rounded-md border border-gray-200 px-2 text-sm" />
                      </td>
                      <td className="border-b border-gray-100 px-3 py-2">
                        <select value={column.type} onChange={(event) => changeColumn(index, 'type', event.target.value)} aria-label={`Field ${column.name} type`} className="min-h-9 rounded-md border border-gray-200 bg-white px-2 text-sm">
                          {fieldTypes.map((type) => <option key={type} value={type}>{fieldTypeLabels[type]}</option>)}
                        </select>
                      </td>
                      <td className="border-b border-gray-100 px-3 py-2">
                        <input value={column.unit ?? ''} onChange={(event) => changeColumn(index, 'unit', event.target.value)} aria-label={`Field ${column.name} unit`} placeholder="Optional" className="min-h-9 w-24 rounded-md border border-gray-200 px-2 text-sm" />
                      </td>
                      <td className="max-w-xs border-b border-gray-100 px-3 py-2 text-xs text-gray-500">
                        {pending.rows.slice(0, 3).map((row) => displayCellValue(row[column.id])).join(' · ') || 'No records'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )}
      </div>
    </>
  );
}

export function DatasetDetailPage({ datasetId }: { datasetId: string }) {
  const dataset = useIntelligenceStore((state) => state.datasets.find((item) => item.id === datasetId));
  const projects = useIntelligenceStore((state) => state.projects);
  const assignDatasetToProject = useIntelligenceStore((state) => state.assignDatasetToProject);
  const updateDatasetDescription = useIntelligenceStore((state) => state.updateDatasetDescription);
  const updateDatasetName = useIntelligenceStore((state) => state.updateDatasetName);
  const duplicateDataset = useIntelligenceStore((state) => state.duplicateDataset);
  const deleteDataset = useIntelligenceStore((state) => state.deleteDataset);
  const [description, setDescription] = useState(dataset?.description ?? '');
  const [error, setError] = useState<string | null>(null);

  if (!dataset) {
    return (
      <EmptyState
        title="Dataset not found"
        description="It may have been removed from this browser. Import a file or create a dataset to get started."
        action={<LinkButton href={appPath('datasets')}>Back to datasets</LinkButton>}
      />
    );
  }

  async function run(action: () => Promise<unknown>) {
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The dataset could not be updated.');
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Dataset details"
        title={dataset.name}
        subtitle={dataset.description || 'Add a short description to remember what this dataset contains.'}
        actions={
          <>
            <LinkButton href={appPath(`datasets/${dataset.id}/analytics`)} variant="secondary">Open analytics</LinkButton>
            <LinkButton href={appPath(`datasets/${dataset.id}/explorer`)}>Explore data</LinkButton>
          </>
        }
      />
      <div className="space-y-5">
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Records" value={dataset.rows.length.toLocaleString()} />
          <StatCard label="Fields" value={dataset.columns.length} />
          <StatCard label="Created" value={formatDate(dataset.createdAt)} />
          <StatCard label="Last updated" value={formatDate(dataset.updatedAt)} />
        </div>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.8fr)]">
          <Panel title="Fields" description="Customize names, types, and units in the schema editor." actions={<Link href={appPath(`datasets/${dataset.id}/schema`)} className="text-sm font-semibold text-rose-700 hover:underline">Edit schema</Link>}>
            <div className="divide-y divide-gray-100">
              {dataset.columns.map((column) => (
                <div key={column.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="min-w-0 truncate text-sm font-medium text-gray-800">{column.name}</span>
                  <span className="max-w-[55%] shrink-0 truncate rounded-full bg-gray-100 px-2.5 py-1 text-right text-xs text-gray-600">
                    {fieldTypeLabels[column.type]}{column.unit ? ` · ${column.unit}` : ''}
                  </span>
                </div>
              ))}
            </div>
          </Panel>
          <div className="space-y-5">
            <Panel title="Description">
              <form onSubmit={(event) => { event.preventDefault(); void run(() => updateDatasetDescription(dataset.id, description)); }} className="space-y-3">
                <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-rose-500 focus:outline-none" placeholder="What does this dataset describe?" />
                <Button type="submit" variant="secondary">Save description</Button>
              </form>
            </Panel>
            <Panel title="Organize">
              <label htmlFor="detail-project" className="mb-1.5 block text-sm font-medium text-gray-700">Project</label>
              <select id="detail-project" value={dataset.projectId ?? ''} onChange={(event) => void run(() => assignDatasetToProject(dataset.id, event.target.value || undefined))} className="min-h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm">
                <option value="">No project</option>
                {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
              </select>
              {!projects.length && <p className="mt-2 text-xs text-gray-500">Create a project to group related datasets.</p>}
            </Panel>
          </div>
        </div>
        <Panel title="Export data" description="Exports are generated locally from the current saved dataset.">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => void exportDataset(dataset, 'csv')}>Download CSV</Button>
            <Button variant="secondary" onClick={() => void exportDataset(dataset, 'xlsx')}>Download Excel</Button>
            <Button variant="secondary" onClick={() => void exportDataset(dataset, 'json')}>Download JSON</Button>
          </div>
        </Panel>
        <Panel title="Dataset actions" description="Duplicate to create an independent copy. Deleting also removes saved reports for this dataset.">
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => void run(async () => {
              const name = window.prompt('Rename this dataset', dataset.name);
              if (name !== null) await updateDatasetName(dataset.id, name);
            })}>Rename dataset</Button>
            <Button variant="secondary" onClick={() => void run(() => duplicateDataset(dataset.id))}>Duplicate dataset</Button>
            <Button variant="danger" onClick={() => {
              if (window.confirm(`Delete "${dataset.name}" and its related reports from this browser?`)) {
                void deleteDataset(dataset.id).then(() => window.location.assign(appPath('datasets')));
              }
            }}>Delete dataset</Button>
          </div>
        </Panel>
      </div>
    </>
  );
}

export function CreateFromTemplate({ template }: { template: import('@/lib/intelligence/templates').DatasetTemplate }) {
  const router = useRouter();
  const saveDataset = useIntelligenceStore((state) => state.saveDataset);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const dataset = await saveDataset(createDatasetFromTemplate(template));
      router.push(appPath(`datasets/${dataset.id}/analytics`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create the sample dataset.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {error && <ErrorNotice>{error}</ErrorNotice>}
      <Button onClick={() => void create()} disabled={busy}>{busy ? 'Saving locally…' : 'Use this template'}</Button>
    </div>
  );
}
