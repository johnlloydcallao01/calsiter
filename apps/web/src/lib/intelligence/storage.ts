import { z } from 'zod';
import {
  datasetSchema,
  projectSchema,
  reportSchema,
  type Dataset,
  type Project,
  type Report,
} from './types';

const DATABASE_NAME = 'openmetric-local';
const DATABASE_VERSION = 1;
type StoreName = 'datasets' | 'projects' | 'reports';

const backupSchema = z.object({
  format: z.literal('openmetric-backup'),
  version: z.literal(1),
  exportedAt: z.string().datetime(),
  datasets: z.array(datasetSchema),
  projects: z.array(projectSchema),
  reports: z.array(reportSchema),
});

export type IntelligenceBackup = z.infer<typeof backupSchema>;

let databasePromise: Promise<IDBDatabase> | undefined;

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is unavailable in this browser.'));
  }
  if (databasePromise) return databasePromise;
  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      for (const name of ['datasets', 'projects', 'reports'] as const) {
        if (!database.objectStoreNames.contains(name)) {
          database.createObjectStore(name, { keyPath: 'id' });
        }
      }
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => {
      databasePromise = undefined;
      reject(request.error ?? new Error('Could not open local browser storage.'));
    };
    request.onblocked = () => {
      databasePromise = undefined;
      reject(new Error('Local storage is blocked by another OpenMetric tab. Close the other tab and retry.'));
    };
  });
  return databasePromise;
}

function transactionCompletion(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error('Local storage transaction was aborted.'));
    transaction.onerror = () => reject(transaction.error ?? new Error('Local storage transaction failed.'));
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Local storage request failed.'));
  });
}

async function readAll<T>(storeName: StoreName): Promise<T[]> {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, 'readonly');
  const done = transactionCompletion(transaction);
  const values = await requestResult(transaction.objectStore(storeName).getAll()) as T[];
  await done;
  return values;
}

async function put<T>(storeName: StoreName, value: T): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, 'readwrite');
  const done = transactionCompletion(transaction);
  await requestResult(transaction.objectStore(storeName).put(value));
  await done;
}

async function remove(storeName: StoreName, id: string): Promise<void> {
  const database = await openDatabase();
  const transaction = database.transaction(storeName, 'readwrite');
  const done = transactionCompletion(transaction);
  await requestResult(transaction.objectStore(storeName).delete(id));
  await done;
}

export const intelligenceStorage = {
  async loadDatasets(): Promise<Dataset[]> {
    return (await readAll<unknown>('datasets')).map((value) => datasetSchema.parse(value));
  },
  async saveDataset(dataset: Dataset): Promise<void> {
    await put('datasets', datasetSchema.parse(dataset));
  },
  async deleteDataset(id: string): Promise<void> {
    const database = await openDatabase();
    const transaction = database.transaction(['datasets', 'reports'], 'readwrite');
    const done = transactionCompletion(transaction);
    await Promise.all([
      requestResult(transaction.objectStore('datasets').delete(id)),
      new Promise<void>((resolve, reject) => {
        const cursor = transaction.objectStore('reports').openCursor();
        cursor.onerror = () => reject(cursor.error ?? new Error('Could not remove related reports.'));
        cursor.onsuccess = () => {
          const current = cursor.result;
          if (!current) {
            resolve();
            return;
          }
          if ((current.value as Report).datasetId === id) current.delete();
          current.continue();
        };
      }),
    ]);
    await done;
  },
  async loadProjects(): Promise<Project[]> {
    return (await readAll<unknown>('projects')).map((value) => projectSchema.parse(value));
  },
  async saveProject(project: Project): Promise<void> {
    await put('projects', projectSchema.parse(project));
  },
  async deleteProject(id: string): Promise<void> {
    const database = await openDatabase();
    const transaction = database.transaction(['projects', 'datasets'], 'readwrite');
    const done = transactionCompletion(transaction);
    const cursor = transaction.objectStore('datasets').openCursor();
    const updateDatasets = new Promise<void>((resolve, reject) => {
      cursor.onerror = () => reject(cursor.error ?? new Error('Could not update datasets in the deleted project.'));
      cursor.onsuccess = () => {
        const current = cursor.result;
        if (!current) {
          resolve();
          return;
        }
        const dataset = current.value as Dataset;
        if (dataset.projectId === id) {
          const updated = { ...dataset, projectId: undefined, updatedAt: new Date().toISOString() };
          current.update(datasetSchema.parse(updated));
        }
        current.continue();
      };
    });
    await Promise.all([
      requestResult(transaction.objectStore('projects').delete(id)),
      updateDatasets,
      done,
    ]);
  },
  async loadReports(): Promise<Report[]> {
    return (await readAll<unknown>('reports')).map((value) => reportSchema.parse(value));
  },
  async saveReport(report: Report): Promise<void> {
    await put('reports', reportSchema.parse(report));
  },
  async deleteReport(id: string): Promise<void> {
    await remove('reports', id);
  },
  async createBackup(): Promise<IntelligenceBackup> {
    const [datasets, projects, reports] = await Promise.all([
      this.loadDatasets(),
      this.loadProjects(),
      this.loadReports(),
    ]);
    return {
      format: 'openmetric-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      datasets,
      projects,
      reports,
    };
  },
  async restoreBackup(value: unknown): Promise<IntelligenceBackup> {
    const backup = backupSchema.parse(value);
    const database = await openDatabase();
    const transaction = database.transaction(['datasets', 'projects', 'reports'], 'readwrite');
    const done = transactionCompletion(transaction);
    for (const [name, values] of [
      ['datasets', backup.datasets],
      ['projects', backup.projects],
      ['reports', backup.reports],
    ] as const) {
      const store = transaction.objectStore(name);
      values.forEach((item) => store.put(item));
    }
    await done;
    return backup;
  },
  async clearAll(): Promise<void> {
    const database = await openDatabase();
    const transaction = database.transaction(['datasets', 'projects', 'reports'], 'readwrite');
    const done = transactionCompletion(transaction);
    for (const name of ['datasets', 'projects', 'reports'] as const) {
      transaction.objectStore(name).clear();
    }
    await done;
  },
};
