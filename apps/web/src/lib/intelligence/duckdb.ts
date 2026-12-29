import type { Dataset } from './types';
import type { DuckDBBundles } from '@duckdb/duckdb-wasm';
import { serializeDatasetCsv } from './data';

export interface DuckDBProfile {
  rowCount: number;
  missingCellCount: number;
  measures: Record<
    string,
    { count: number; minimum: number | null; maximum: number | null; mean: number | null }
  >;
}

let databasePromise: Promise<import('@duckdb/duckdb-wasm').AsyncDuckDB> | undefined;

async function getDatabase(): Promise<import('@duckdb/duckdb-wasm').AsyncDuckDB> {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') {
    throw new Error('DuckDB-Wasm requires a browser with Web Worker support.');
  }
  if (databasePromise) return databasePromise;
  databasePromise = (async () => {
    const duckdb = await import('@duckdb/duckdb-wasm');
    const jsDelivrBundles = duckdb.getJsDelivrBundles();
    const bundles: DuckDBBundles = {
      mvp: {
        ...jsDelivrBundles.mvp,
        mainWorker: new URL(
          '@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js',
          import.meta.url,
        ).toString(),
      },
      ...(jsDelivrBundles.eh && {
        eh: {
          ...jsDelivrBundles.eh,
          mainWorker: new URL(
            '@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js',
            import.meta.url,
          ).toString(),
        },
      }),
    };
    const bundle = await duckdb.selectBundle(bundles);
    if (!bundle.mainModule || !bundle.mainWorker) {
      throw new Error('DuckDB-Wasm could not select a browser worker bundle.');
    }
    const worker = new Worker(bundle.mainWorker);
    const database = new duckdb.AsyncDuckDB(new duckdb.ConsoleLogger(), worker);
    await database.instantiate(bundle.mainModule, bundle.pthreadWorker);
    await database.open({
      path: ':memory:',
      accessMode: duckdb.DuckDBAccessMode.AUTOMATIC,
      maximumThreads: 1,
      query: { castBigIntToDouble: true, castTimestampToDate: true },
    });
    return database;
  })().catch((error: unknown) => {
    databasePromise = undefined;
    throw error;
  });
  return databasePromise;
}

function quoteIdentifier(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

function quoteLiteral(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function rowToObject(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && 'toJSON' in value) {
    return (value as { toJSON(): Record<string, unknown> }).toJSON();
  }
  if (value && typeof value === 'object') return value as Record<string, unknown>;
  throw new Error('DuckDB returned an unexpected profile result.');
}

export async function profileDatasetWithDuckDB(dataset: Dataset): Promise<DuckDBProfile> {
  const database = await getDatabase();
  const connection = await database.connect();
  const fileName = `openmetric-${dataset.id}.csv`;
  try {
    await database.registerFileText(fileName, serializeDatasetCsv(dataset));
    await connection.query(
      `CREATE OR REPLACE VIEW "openmetric_dataset" AS SELECT * FROM read_csv_auto(${quoteLiteral(fileName)}, header = true, all_varchar = true)`,
    );
    const missingTerms = dataset.columns.map((column) => {
      const value = `COALESCE(TRIM(CAST(${quoteIdentifier(column.name)} AS VARCHAR)), '')`;
      return `COUNT(*) FILTER (WHERE ${value} = '') AS ${quoteIdentifier(`missing_${column.id}`)}`;
    });
    const rowResult = await connection.query(
      `SELECT COUNT(*) AS row_count${missingTerms.length ? `, ${missingTerms.join(', ')}` : ''} FROM "openmetric_dataset"`,
    );
    const row = rowToObject(rowResult.toArray()[0]);
    const measures: DuckDBProfile['measures'] = {};
    const measureColumns = dataset.columns.filter((column) =>
      ['number', 'currency', 'percentage'].includes(column.type),
    );
    for (const column of measureColumns) {
      const number = `TRY_CAST(NULLIF(TRIM(${quoteIdentifier(column.name)}), '') AS DOUBLE)`;
      const result = await connection.query(
        `SELECT COUNT(${number}) AS value_count, MIN(${number}) AS minimum, MAX(${number}) AS maximum, AVG(${number}) AS mean FROM "openmetric_dataset"`,
      );
      const values = rowToObject(result.toArray()[0]);
      measures[column.id] = {
        count: Number(values.value_count ?? 0),
        minimum: values.minimum === null ? null : Number(values.minimum),
        maximum: values.maximum === null ? null : Number(values.maximum),
        mean: values.mean === null ? null : Number(values.mean),
      };
    }
    return {
      rowCount: Number(row.row_count ?? 0),
      missingCellCount: dataset.columns.reduce(
        (total, column) => total + Number(row[`missing_${column.id}`] ?? 0),
        0,
      ),
      measures,
    };
  } finally {
    await connection.close();
    await database.dropFile(fileName);
  }
}
