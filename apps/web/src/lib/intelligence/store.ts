import { create } from 'zustand';
import { coerceCell } from './data';
import { intelligenceStorage, type IntelligenceBackup } from './storage';
import {
  createId,
  createTimestamp,
  datasetSchema,
  projectSchema,
  reportSchema,
  visualizationSchema,
  type Dataset,
  type DatasetColumn,
  type DatasetRow,
  type Project,
  type Report,
  type Visualization,
} from './types';

interface IntelligenceState {
  datasets: Dataset[];
  projects: Project[];
  reports: Report[];
  isReady: boolean;
  isLoading: boolean;
  error: string | null;
  initialize: () => Promise<void>;
  clearError: () => void;
  saveDataset: (dataset: Dataset) => Promise<Dataset>;
  saveVisualization: (datasetId: string, visualization: Visualization) => Promise<Dataset>;
  deleteVisualization: (datasetId: string, visualizationId: string) => Promise<Dataset>;
  deleteDataset: (id: string) => Promise<void>;
  duplicateDataset: (id: string) => Promise<Dataset>;
  updateDatasetName: (id: string, name: string) => Promise<Dataset>;
  updateDatasetDescription: (id: string, description: string) => Promise<Dataset>;
  updateRecord: (id: string, rowIndex: number, fieldId: string, value: unknown) => Promise<Dataset>;
  addRecord: (id: string) => Promise<Dataset>;
  deleteRecord: (id: string, rowIndex: number) => Promise<Dataset>;
  updateSchema: (id: string, columns: DatasetColumn[]) => Promise<Dataset>;
  removeDuplicates: (id: string) => Promise<{ dataset: Dataset; removed: number }>;
  fillMissing: (id: string, fieldId: string, value: string) => Promise<Dataset>;
  replaceValues: (id: string, fieldId: string, search: string, replacement: string) => Promise<Dataset>;
  splitColumn: (id: string, fieldId: string, delimiter: string, firstName: string, secondName: string) => Promise<Dataset>;
  mergeColumns: (id: string, firstFieldId: string, secondFieldId: string, name: string, separator: string) => Promise<Dataset>;
  saveProject: (project: Project) => Promise<Project>;
  createProject: (name: string, description: string) => Promise<Project>;
  deleteProject: (id: string) => Promise<void>;
  assignDatasetToProject: (datasetId: string, projectId?: string) => Promise<Dataset>;
  saveReport: (report: Report) => Promise<Report>;
  deleteReport: (id: string) => Promise<void>;
  createBackup: () => Promise<IntelligenceBackup>;
  restoreBackup: (value: unknown) => Promise<void>;
  clearAll: () => Promise<void>;
}

let initialization: Promise<void> | undefined;

function messageFromError(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected local storage error occurred.';
}

function getDataset(id: string): Dataset {
  const dataset = useIntelligenceStore.getState().datasets.find((item) => item.id === id);
  if (!dataset) throw new Error('This dataset is not available in local storage.');
  return dataset;
}

async function persistDataset(dataset: Dataset): Promise<Dataset> {
  const validated = datasetSchema.parse({
    ...dataset,
    updatedAt: createTimestamp(),
  });
  await intelligenceStorage.saveDataset(validated);
  useIntelligenceStore.setState((state) => ({
    datasets: state.datasets.some((item) => item.id === validated.id)
      ? state.datasets.map((item) => (item.id === validated.id ? validated : item))
      : [validated, ...state.datasets],
    error: null,
  }));
  return validated;
}

function uniqueColumnId(name: string, columns: DatasetColumn[]): string {
  const base = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-') || 'field';
  let candidate = base;
  let suffix = 2;
  while (columns.some((column) => column.id === candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

export const useIntelligenceStore = create<IntelligenceState>((set, get) => ({
  datasets: [],
  projects: [],
  reports: [],
  isReady: false,
  isLoading: false,
  error: null,
  initialize: () => {
    if (get().isReady) return Promise.resolve();
    if (initialization) return initialization;
    set({ isLoading: true, error: null });
    initialization = Promise.all([
      intelligenceStorage.loadDatasets(),
      intelligenceStorage.loadProjects(),
      intelligenceStorage.loadReports(),
    ])
      .then(([datasets, projects, reports]) => {
        set({ datasets, projects, reports, isReady: true, isLoading: false, error: null });
      })
      .catch((error: unknown) => {
        set({ isLoading: false, error: messageFromError(error) });
        initialization = undefined;
      });
    return initialization;
  },
  clearError: () => set({ error: null }),
  saveDataset: persistDataset,
  saveVisualization: (datasetId, visualization) => {
    const dataset = getDataset(datasetId);
    const validated = visualizationSchema.parse(visualization);
    const visualizations = [...(dataset.visualizations ?? [])];
    const index = visualizations.findIndex((item) => item.id === validated.id);
    if (index === -1) visualizations.unshift(validated);
    else visualizations[index] = validated;
    return persistDataset({ ...dataset, visualizations });
  },
  deleteVisualization: (datasetId, visualizationId) => {
    const dataset = getDataset(datasetId);
    return persistDataset({
      ...dataset,
      visualizations: (dataset.visualizations ?? []).filter((item) => item.id !== visualizationId),
    });
  },
  deleteDataset: async (id) => {
    await intelligenceStorage.deleteDataset(id);
    set((state) => ({
      datasets: state.datasets.filter((dataset) => dataset.id !== id),
      reports: state.reports.filter((report) => report.datasetId !== id),
      error: null,
    }));
  },
  duplicateDataset: async (id) => {
    const source = getDataset(id);
    return persistDataset({
      ...source,
      id: createId(),
      name: `${source.name} copy`,
      projectId: undefined,
      rows: source.rows.map((row) => ({ ...row })),
      createdAt: createTimestamp(),
      updatedAt: createTimestamp(),
    });
  },
  updateDatasetName: (id, name) => {
    if (!name.trim()) return Promise.reject(new Error('A dataset name is required.'));
    return persistDataset({ ...getDataset(id), name: name.trim() });
  },
  updateDatasetDescription: (id, description) =>
    persistDataset({ ...getDataset(id), description }),
  updateRecord: (id, rowIndex, fieldId, value) => {
    const dataset = getDataset(id);
    const column = dataset.columns.find((item) => item.id === fieldId);
    if (!column) return Promise.reject(new Error('That field no longer exists.'));
    if (!Number.isInteger(rowIndex) || rowIndex < 0 || rowIndex >= dataset.rows.length) {
      return Promise.reject(new Error('That record no longer exists.'));
    }
    const rows = dataset.rows.map((row, index) =>
      index === rowIndex ? { ...row, [fieldId]: coerceCell(value, column.type) } : row,
    );
    return persistDataset({ ...dataset, rows });
  },
  addRecord: (id) => {
    const dataset = getDataset(id);
    const record: DatasetRow = Object.fromEntries(dataset.columns.map((column) => [column.id, null]));
    return persistDataset({ ...dataset, rows: [...dataset.rows, record] });
  },
  deleteRecord: (id, rowIndex) => {
    const dataset = getDataset(id);
    if (!Number.isInteger(rowIndex) || rowIndex < 0 || rowIndex >= dataset.rows.length) {
      return Promise.reject(new Error('That record no longer exists.'));
    }
    return persistDataset({ ...dataset, rows: dataset.rows.filter((_, index) => index !== rowIndex) });
  },
  updateSchema: (id, columns) => {
    const dataset = getDataset(id);
    const names = columns.map((column) => column.name.trim().toLowerCase());
    const ids = columns.map((column) => column.id);
    if (columns.some((column) => !column.name.trim() || !column.id)) {
      return Promise.reject(new Error('Every field needs a name and identifier.'));
    }
    if (new Set(names).size !== names.length || new Set(ids).size !== ids.length) {
      return Promise.reject(new Error('Field names and identifiers must be unique.'));
    }
    const rows = dataset.rows.map((row) => {
      const updated: DatasetRow = {};
      columns.forEach((column) => {
        updated[column.id] = coerceCell(row[column.id], column.type);
      });
      return updated;
    });
    return persistDataset({ ...dataset, columns, rows });
  },
  removeDuplicates: async (id) => {
    const dataset = getDataset(id);
    const uniqueRows = new Map<string, DatasetRow>();
    dataset.rows.forEach((row) => {
      uniqueRows.set(JSON.stringify(dataset.columns.map((column) => row[column.id] ?? null)), row);
    });
    const rows = [...uniqueRows.values()];
    const saved = await persistDataset({ ...dataset, rows });
    return { dataset: saved, removed: dataset.rows.length - rows.length };
  },
  fillMissing: (id, fieldId, value) => {
    const dataset = getDataset(id);
    const column = dataset.columns.find((item) => item.id === fieldId);
    if (!column) return Promise.reject(new Error('That field no longer exists.'));
    if (value.trim() === '') return Promise.reject(new Error('Enter a value to fill missing cells.'));
    return persistDataset({
      ...dataset,
      rows: dataset.rows.map((row) => {
        const cell = row[fieldId];
        return cell === null || cell === undefined || cell === ''
          ? { ...row, [fieldId]: coerceCell(value, column.type) }
          : row;
      }),
    });
  },
  replaceValues: (id, fieldId, search, replacement) => {
    const dataset = getDataset(id);
    if (!dataset.columns.some((column) => column.id === fieldId)) {
      return Promise.reject(new Error('That field no longer exists.'));
    }
    if (!search) return Promise.reject(new Error('Enter a value to find.'));
    return persistDataset({
      ...dataset,
      rows: dataset.rows.map((row) =>
        typeof row[fieldId] === 'string' && row[fieldId] === search
          ? { ...row, [fieldId]: replacement }
          : row,
      ),
    });
  },
  splitColumn: (id, fieldId, delimiter, firstName, secondName) => {
    const dataset = getDataset(id);
    if (!delimiter) return Promise.reject(new Error('Enter a delimiter to split on.'));
    if (!firstName.trim() || !secondName.trim()) {
      return Promise.reject(new Error('Enter a name for each new field.'));
    }
    const source = dataset.columns.find((column) => column.id === fieldId);
    if (!source) return Promise.reject(new Error('That field no longer exists.'));
    const columns = [...dataset.columns];
    const firstColumn: DatasetColumn = {
      id: uniqueColumnId(firstName, columns),
      name: firstName.trim(),
      type: 'text',
    };
    columns.push(firstColumn);
    const secondColumn: DatasetColumn = {
      id: uniqueColumnId(secondName, columns),
      name: secondName.trim(),
      type: 'text',
    };
    columns.push(secondColumn);
    const rows = dataset.rows.map((row) => {
      const parts = String(row[fieldId] ?? '').split(delimiter);
      return {
        ...row,
        [firstColumn.id]: parts[0]?.trim() ?? '',
        [secondColumn.id]: parts.slice(1).join(delimiter).trim(),
      };
    });
    return persistDataset({ ...dataset, columns, rows });
  },
  mergeColumns: (id, firstFieldId, secondFieldId, name, separator) => {
    const dataset = getDataset(id);
    if (!name.trim()) return Promise.reject(new Error('Enter a name for the merged field.'));
    if (firstFieldId === secondFieldId) return Promise.reject(new Error('Choose two different fields.'));
    if (!dataset.columns.some((column) => column.id === firstFieldId) ||
      !dataset.columns.some((column) => column.id === secondFieldId)) {
      return Promise.reject(new Error('Both source fields must still exist.'));
    }
    const column: DatasetColumn = {
      id: uniqueColumnId(name, dataset.columns),
      name: name.trim(),
      type: 'text',
    };
    const rows = dataset.rows.map((row) => ({
      ...row,
      [column.id]: [row[firstFieldId], row[secondFieldId]]
        .filter((value) => value !== null && value !== undefined && String(value) !== '')
        .join(separator),
    }));
    return persistDataset({ ...dataset, columns: [...dataset.columns, column], rows });
  },
  saveProject: async (project) => {
    const validated = projectSchema.parse({
      ...project,
      name: project.name.trim(),
      updatedAt: createTimestamp(),
    });
    await intelligenceStorage.saveProject(validated);
    set((state) => ({
      projects: state.projects.some((item) => item.id === validated.id)
        ? state.projects.map((item) => (item.id === validated.id ? validated : item))
        : [validated, ...state.projects],
      error: null,
    }));
    return validated;
  },
  createProject: async (name, description) => {
    if (!name.trim()) throw new Error('A project name is required.');
    const now = createTimestamp();
    return get().saveProject({
      id: createId(),
      name: name.trim(),
      description,
      createdAt: now,
      updatedAt: now,
    });
  },
  deleteProject: async (id) => {
    await intelligenceStorage.deleteProject(id);
    const datasets = await intelligenceStorage.loadDatasets();
    set((state) => ({
      projects: state.projects.filter((project) => project.id !== id),
      datasets,
      error: null,
    }));
  },
  assignDatasetToProject: (datasetId, projectId) => {
    if (projectId && !get().projects.some((project) => project.id === projectId)) {
      return Promise.reject(new Error('Choose an existing project.'));
    }
    return persistDataset({ ...getDataset(datasetId), projectId });
  },
  saveReport: async (report) => {
    const validated = reportSchema.parse(report);
    await intelligenceStorage.saveReport(validated);
    set((state) => ({
      reports: state.reports.some((item) => item.id === validated.id)
        ? state.reports.map((item) => (item.id === validated.id ? validated : item))
        : [validated, ...state.reports],
      error: null,
    }));
    return validated;
  },
  deleteReport: async (id) => {
    await intelligenceStorage.deleteReport(id);
    set((state) => ({ reports: state.reports.filter((report) => report.id !== id), error: null }));
  },
  createBackup: () => intelligenceStorage.createBackup(),
  restoreBackup: async (value) => {
    await intelligenceStorage.restoreBackup(value);
    const [datasets, projects, reports] = await Promise.all([
      intelligenceStorage.loadDatasets(),
      intelligenceStorage.loadProjects(),
      intelligenceStorage.loadReports(),
    ]);
    set({ datasets, projects, reports, isReady: true, error: null });
  },
  clearAll: async () => {
    await intelligenceStorage.clearAll();
    set({ datasets: [], projects: [], reports: [], error: null });
  },
}));
