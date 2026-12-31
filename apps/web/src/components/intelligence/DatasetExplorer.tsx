'use client';

import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useIntelligenceStore } from '@/lib/intelligence/store';
import type { Dataset, DatasetColumn, DatasetRow, FieldType } from '@/lib/intelligence/types';
import { fieldTypes } from '@/lib/intelligence/types';
import { Button, EmptyState, ErrorNotice, LinkButton, PageHeader, Panel } from './ui';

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

function datasetUrl(datasetId: string, page: string) {
  return `/intelligence/datasets/${datasetId}/${page}`;
}

function uniqueId(name: string, columns: DatasetColumn[]) {
  const base = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-') || 'field';
  let id = base;
  let suffix = 2;
  while (columns.some((column) => column.id === id)) {
    id = `${base}-${suffix}`;
    suffix += 1;
  }
  return id;
}

export function DatasetSchemaPage({ dataset }: { dataset: Dataset }) {
  const updateSchema = useIntelligenceStore((state) => state.updateSchema);
  const [columns, setColumns] = useState(dataset.columns);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => setColumns(dataset.columns), [dataset.id, dataset.updatedAt]);

  function updateColumn(index: number, field: 'name' | 'unit' | 'type', value: string) {
    setColumns((current) => current.map((column, position) => {
      if (position !== index) return column;
      if (field === 'type') {
        const type = fieldTypes.find((candidate) => candidate === value);
        return type ? { ...column, type } : column;
      }
      return { ...column, [field]: value };
    }));
  }

  function addColumn() {
    const name = `New field ${columns.length + 1}`;
    setColumns((current) => [...current, { id: uniqueId(name, current), name, type: 'text' }]);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      if (!columns.length) throw new Error('A dataset must have at least one field.');
      await updateSchema(dataset.id, columns);
      setMessage('Schema saved. Existing records were kept; new fields are empty.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The schema could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Dataset schema"
        title={`Fields in ${dataset.name}`}
        subtitle="Rename fields, change suggested types, add fields, or remove fields. Changes are saved only when you confirm."
        actions={<LinkButton href={datasetUrl(dataset.id, 'explorer')} variant="secondary">Back to explorer</LinkButton>}
      />
      <Panel title="Edit fields" description="Field IDs remain stable when names change, so existing values stay attached to the right field.">
        <form onSubmit={(event) => void save(event)}>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-500">
                  <th className="px-3 py-3 font-semibold">Field name</th>
                  <th className="px-3 py-3 font-semibold">Type</th>
                  <th className="px-3 py-3 font-semibold">Unit</th>
                  <th className="px-3 py-3 font-semibold">Records with values</th>
                  <th className="px-3 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {columns.map((column, index) => (
                  <tr key={column.id} className="border-b border-gray-100 last:border-0">
                    <td className="px-3 py-2">
                      <input value={column.name} onChange={(event) => updateColumn(index, 'name', event.target.value)} aria-label={`Name for field ${index + 1}`} className="min-h-10 w-56 rounded-lg border border-gray-300 px-3 text-sm focus:border-rose-500 focus:outline-none" />
                    </td>
                    <td className="px-3 py-2">
                      <select value={column.type} onChange={(event) => updateColumn(index, 'type', event.target.value)} aria-label={`Type for ${column.name}`} className="min-h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm">
                        {fieldTypes.map((type) => <option key={type} value={type}>{fieldTypeLabels[type]}</option>)}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input value={column.unit ?? ''} onChange={(event) => updateColumn(index, 'unit', event.target.value)} aria-label={`Unit for ${column.name}`} placeholder="Optional" className="min-h-10 w-32 rounded-lg border border-gray-300 px-3 text-sm" />
                    </td>
                    <td className="px-3 py-2 text-gray-600">
                      {dataset.rows.filter((row) => {
                        const value = row[column.id];
                        return value !== null && value !== undefined && value !== '';
                      }).length.toLocaleString()}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <button type="button" onClick={() => setColumns((current) => current.filter((_, position) => position !== index))} className="rounded-md px-2 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50">
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-gray-100 pt-4">
            <Button variant="secondary" onClick={addColumn}>Add field</Button>
            <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save schema'}</Button>
          </div>
        </form>
        {message && <p role="status" className="mt-3 text-sm text-emerald-700">{message}</p>}
        {error && <div className="mt-3"><ErrorNotice>{error}</ErrorNotice></div>}
      </Panel>
    </>
  );
}

export function DatasetExplorerPage({
  dataset,
  showHeader = true,
}: {
  dataset: Dataset;
  showHeader?: boolean;
}) {
  const updateRecord = useIntelligenceStore((state) => state.updateRecord);
  const addRecord = useIntelligenceStore((state) => state.addRecord);
  const deleteRecord = useIntelligenceStore((state) => state.deleteRecord);
  const removeDuplicates = useIntelligenceStore((state) => state.removeDuplicates);
  const fillMissing = useIntelligenceStore((state) => state.fillMissing);
  const replaceValues = useIntelligenceStore((state) => state.replaceValues);
  const splitColumn = useIntelligenceStore((state) => state.splitColumn);
  const mergeColumns = useIntelligenceStore((state) => state.mergeColumns);
  const [globalFilter, setGlobalFilter] = useState('');
  const [columnFilterId, setColumnFilterId] = useState('');
  const [columnFilterValue, setColumnFilterValue] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const columns = useMemo<ColumnDef<DatasetRow>[]>(() => [
    ...dataset.columns.map((column) => ({
      id: column.id,
      accessorFn: (row: DatasetRow) => row[column.id] ?? '',
      header: column.name,
      size: 180,
      cell: (context: { getValue: () => unknown; row: { index: number } }) => {
        const key = `${context.row.index}:${column.id}`;
        const savedValue = context.getValue() === null || context.getValue() === undefined ? '' : String(context.getValue());
        return (
          <input
            aria-label={`${column.name}, record ${context.row.index + 1}`}
            value={drafts[key] ?? savedValue}
            onChange={(event) => setDrafts((current) => ({ ...current, [key]: event.target.value }))}
            onBlur={() => {
              const value = drafts[key];
              if (value === undefined || value === savedValue) return;
              setError(null);
              void updateRecord(dataset.id, context.row.index, column.id, value)
                .then(() => setDrafts((current) => {
                  const next = { ...current };
                  delete next[key];
                  return next;
                }))
                .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Could not update this cell.'));
            }}
            className="min-h-9 w-full min-w-32 rounded-md border border-transparent bg-transparent px-2 text-sm text-gray-700 outline-none hover:border-gray-200 focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-100"
          />
        );
      },
    })),
    {
      id: '__actions',
      header: 'Actions',
      size: 92,
      enableGlobalFilter: false,
      cell: (context) => (
        <button
          type="button"
          aria-label={`Delete record ${context.row.index + 1}`}
          onClick={() => {
            setError(null);
            void deleteRecord(dataset.id, context.row.index).catch((cause: unknown) =>
              setError(cause instanceof Error ? cause.message : 'Could not delete the record.'),
            );
          }}
          className="rounded-md px-2 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
        >
          Delete
        </button>
      ),
    },
  ], [dataset.columns, dataset.id, drafts, deleteRecord, updateRecord]);

  const table = useReactTable({
    data: dataset.rows,
    columns,
    state: { globalFilter, sorting },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    globalFilterFn: 'includesString',
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
  const visibleRows = table.getRowModel().rows;
  const virtualizer = useVirtualizer({
    count: visibleRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 48,
    overscan: 12,
  });
  const virtualRows = virtualizer.getVirtualItems();

  async function run(action: () => Promise<unknown>, success?: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result = await action();
      if (success) setNotice(success);
      return result;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The data operation could not be completed.');
      return undefined;
    } finally {
      setBusy(false);
    }
  }

  async function removeDuplicateRecords() {
    const result = await run(() => removeDuplicates(dataset.id));
    if (result && typeof result === 'object' && 'removed' in result) {
      const removed = Number(result.removed);
      setNotice(removed ? `${removed} duplicate ${removed === 1 ? 'record was' : 'records were'} removed.` : 'No duplicate records were found.');
    }
  }

  async function submitFill(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fieldId = String(form.get('fill-field') ?? '');
    const value = String(form.get('fill-value') ?? '');
    await run(() => fillMissing(dataset.id, fieldId, value), 'Missing values were filled.');
  }

  async function submitReplace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    await run(
      () => replaceValues(dataset.id, String(form.get('replace-field')), String(form.get('find')), String(form.get('replacement'))),
      'Matching values were replaced.',
    );
    formElement.reset();
  }

  async function submitSplit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await run(
      () => splitColumn(
        dataset.id,
        String(form.get('split-field')),
        String(form.get('delimiter')),
        String(form.get('first-name')),
        String(form.get('second-name')),
      ),
      'The split fields were added.',
    );
  }

  async function submitMerge(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await run(
      () => mergeColumns(
        dataset.id,
        String(form.get('merge-first')),
        String(form.get('merge-second')),
        String(form.get('merge-name')),
        String(form.get('separator')) || ' ',
      ),
      'The merged field was added.',
    );
  }

  const firstColumnId = dataset.columns[0]?.id ?? '';

  return (
    <>
      {showHeader && (
        <PageHeader
          eyebrow="Data explorer"
          title={dataset.name}
          subtitle={`${dataset.rows.length.toLocaleString()} records · ${dataset.columns.length} fields. Click a cell to edit it; use the headers to sort.`}
          actions={
            <>
              <Link href={datasetUrl(dataset.id, 'schema')} className="inline-flex min-h-10 items-center rounded-lg border border-gray-200 bg-white px-3.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">Edit schema</Link>
              <Link href={datasetUrl(dataset.id, 'analytics')} className="inline-flex min-h-10 items-center rounded-lg bg-rose-700 px-3.5 text-sm font-semibold text-white hover:bg-rose-800">Analytics</Link>
            </>
          }
        />
      )}
      <div className="space-y-5">
        <Panel title="Records" description="Search across all fields, filter by a field, or sort by a column.">
          <div className="mb-4 flex flex-col gap-3 md:flex-row">
            <label className="flex-1">
              <span className="sr-only">Search records</span>
              <input type="search" value={globalFilter} onChange={(event) => setGlobalFilter(event.target.value)} placeholder="Search all fields…" className="min-h-10 w-full rounded-lg border border-gray-300 px-3 text-sm focus:border-rose-500 focus:outline-none" />
            </label>
            <select value={columnFilterId} onChange={(event) => { setColumnFilterId(event.target.value); setColumnFilterValue(''); table.getColumn(event.target.value)?.setFilterValue(''); }} aria-label="Filter field" className="min-h-10 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 text-sm md:w-auto md:max-w-56">
              <option value="">Filter by field…</option>
              {dataset.columns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
            </select>
            <input
              value={columnFilterValue}
              onChange={(event) => {
                setColumnFilterValue(event.target.value);
                if (columnFilterId) table.getColumn(columnFilterId)?.setFilterValue(event.target.value || undefined);
              }}
              disabled={!columnFilterId}
              placeholder="Contains…"
              aria-label="Filter value"
              className="min-h-10 w-full min-w-0 rounded-lg border border-gray-300 px-3 text-sm disabled:bg-gray-100 md:w-44 lg:w-56"
            />
            <Button variant="secondary" disabled={busy} onClick={() => void run(() => addRecord(dataset.id), 'A new record was added.')} className="w-full md:w-auto">Add record</Button>
          </div>
          <div ref={scrollRef} className="max-h-[62vh] min-h-64 overflow-auto rounded-lg border border-gray-200">
            <table className="grid min-w-full border-collapse text-left text-sm" style={{ minWidth: `${dataset.columns.length * 180 + 92}px` }}>
              <thead className="sticky top-0 z-10 grid bg-gray-50 shadow-[0_1px_0_0_#e2e8f0]">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id} className="flex">
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} style={{ width: header.getSize() }} className="shrink-0 px-2 py-3 text-xs font-semibold uppercase tracking-wide text-gray-600">
                        {header.isPlaceholder ? null : header.column.getCanSort() ? (
                          <button type="button" onClick={header.column.getToggleSortingHandler()} className="inline-flex items-center gap-1 text-left hover:text-rose-700">
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            {{ asc: '↑', desc: '↓' }[header.column.getIsSorted() as string] ?? ''}
                          </button>
                        ) : flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="relative grid" style={{ height: `${virtualizer.getTotalSize()}px` }}>
                {virtualRows.map((virtualRow) => {
                  const row = visibleRows[virtualRow.index];
                  return (
                    <tr
                      key={row.id}
                      className="absolute flex w-full border-b border-gray-100 bg-white hover:bg-gray-50/70"
                      style={{ height: `${virtualRow.size}px`, transform: `translateY(${virtualRow.start}px)` }}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} style={{ width: cell.column.getSize() }} className="flex shrink-0 items-center overflow-hidden px-2 py-1">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  );
                })}
                {!visibleRows.length && (
                  <tr className="grid place-items-center px-5 py-10 text-sm text-gray-500">No records match the current filters.</tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
            <span>Showing {visibleRows.length.toLocaleString()} of {dataset.rows.length.toLocaleString()} records · edits save to this browser on blur</span>
            {busy && <span aria-live="polite">Saving locally…</span>}
          </div>
          {error && <div className="mt-3"><ErrorNotice>{error}</ErrorNotice></div>}
          {notice && <p role="status" className="mt-3 text-sm text-emerald-700">{notice}</p>}
        </Panel>

        <Panel title="Clean and reshape" description="Cleaning changes update this local dataset. Review your data or make a backup before applying bulk changes.">
          <div className="grid gap-5 xl:grid-cols-2">
            <div className="rounded-lg border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-gray-900">Remove exact duplicates</h3>
              <p className="mt-1 text-xs leading-5 text-gray-500">Keeps the first record with each unique combination of field values.</p>
              <Button variant="secondary" disabled={busy || !dataset.rows.length} className="mt-3" onClick={() => void removeDuplicateRecords()}>Remove duplicates</Button>
            </div>
            <form onSubmit={(event) => void submitFill(event)} className="rounded-lg border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-gray-900">Fill missing values</h3>
              <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                <select name="fill-field" required defaultValue={firstColumnId} className="min-h-10 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-2 text-sm">
                  {dataset.columns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
                </select>
                <input name="fill-value" required placeholder="Fill with…" className="min-h-10 w-full min-w-0 rounded-lg border border-gray-300 px-3 text-sm" />
                <Button variant="secondary" disabled={busy} className="w-full sm:w-auto">Fill</Button>
              </div>
            </form>
            <form onSubmit={(event) => void submitReplace(event)} className="rounded-lg border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-gray-900">Correct inconsistent values</h3>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <select name="replace-field" required defaultValue={firstColumnId} className="min-h-10 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-2 text-sm">
                  {dataset.columns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
                </select>
                <input name="find" required placeholder="Find exact value" className="min-h-10 w-full min-w-0 rounded-lg border border-gray-300 px-3 text-sm" />
                <input name="replacement" placeholder="Replace with (blank allowed)" className="min-h-10 w-full min-w-0 rounded-lg border border-gray-300 px-3 text-sm" />
                <Button variant="secondary" disabled={busy} className="w-full sm:w-auto">Replace values</Button>
              </div>
            </form>
            <form onSubmit={(event) => void submitSplit(event)} className="rounded-lg border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-gray-900">Split a field</h3>
              <p className="mt-1 text-xs text-gray-500">Creates two new text fields; the original field is retained.</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <select name="split-field" required defaultValue={firstColumnId} className="min-h-10 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-2 text-sm">
                  {dataset.columns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
                </select>
                <input name="delimiter" required placeholder="Delimiter, e.g. comma" className="min-h-10 w-full min-w-0 rounded-lg border border-gray-300 px-3 text-sm" />
                <input name="first-name" required placeholder="First new field" className="min-h-10 w-full min-w-0 rounded-lg border border-gray-300 px-3 text-sm" />
                <input name="second-name" required placeholder="Second new field" className="min-h-10 w-full min-w-0 rounded-lg border border-gray-300 px-3 text-sm" />
                <Button variant="secondary" disabled={busy} className="w-full sm:col-span-2">Split field</Button>
              </div>
            </form>
            <form onSubmit={(event) => void submitMerge(event)} className="rounded-lg border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-gray-900">Merge two fields</h3>
              <p className="mt-1 text-xs text-gray-500">Creates a new text field and keeps both source fields.</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <select name="merge-first" required defaultValue={firstColumnId} className="min-h-10 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-2 text-sm">
                  {dataset.columns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
                </select>
                <select name="merge-second" required defaultValue={dataset.columns[1]?.id ?? firstColumnId} className="min-h-10 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-2 text-sm">
                  {dataset.columns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
                </select>
                <input name="merge-name" required placeholder="New field name" className="min-h-10 w-full min-w-0 rounded-lg border border-gray-300 px-3 text-sm" />
                <input name="separator" placeholder="Separator (space by default)" className="min-h-10 w-full min-w-0 rounded-lg border border-gray-300 px-3 text-sm" />
                <Button variant="secondary" disabled={busy} className="w-full sm:col-span-2">Merge fields</Button>
              </div>
            </form>
          </div>
        </Panel>
      </div>
    </>
  );
}
