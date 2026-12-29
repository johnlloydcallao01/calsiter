import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  createId,
  createTimestamp,
  datasetSchema,
  type CellValue,
  type Dataset,
  type DatasetColumn,
  type DatasetRow,
  type FieldType,
} from './types';

const emptyValues = new Set(['', '—', '-', 'n/a', 'na', 'null', 'undefined']);
const booleanValues = new Map<string, boolean>([
  ['true', true],
  ['yes', true],
  ['y', true],
  ['1', true],
  ['false', false],
  ['no', false],
  ['n', false],
  ['0', false],
]);

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function toText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function normalizedValues(values: unknown[]): string[] {
  return values
    .map((value) => toText(value).trim())
    .filter((value) => !emptyValues.has(value.toLowerCase()));
}

function isNumeric(value: string): boolean {
  const cleaned = value.replace(/[$£€¥,\s%]/g, '').replace(/^\((.*)\)$/, '-$1');
  return cleaned !== '' && Number.isFinite(Number(cleaned));
}

function isDateValue(value: string): boolean {
  if (!/[/-]|T|:/.test(value)) return false;
  return !Number.isNaN(Date.parse(value));
}

export function suggestFieldType(name: string, values: unknown[]): FieldType {
  const key = name.toLowerCase().replace(/[_-]+/g, ' ');
  const sample = normalizedValues(values).slice(0, 100);
  const lower = sample.map((value) => value.toLowerCase());
  if (!sample.length) return 'text';

  if (/\b(url|uri|website|link)\b/.test(key) || sample.every((value) => /^https?:\/\//i.test(value))) {
    return 'url';
  }
  if (/\b(bool|active|enabled|complete|completed|verified|is [a-z]+)\b/.test(key) || lower.every((value) => booleanValues.has(value))) {
    return 'boolean';
  }
  if (/\b(duration|elapsed|pace|time spent|time taken)\b/.test(key)) return 'duration';
  if (/\b(date|time|day|month|year|timestamp)\b/.test(key) || sample.every(isDateValue)) {
    return 'date';
  }
  if (/\b(percent|percentage|rate|share|ratio)\b/.test(key) || sample.every((value) => /^[-+]?\d[\d,.]*\s*%$/.test(value))) {
    return 'percentage';
  }
  if (/\b(price|cost|revenue|income|expense|salary|amount|profit|budget|currency|sales)\b/.test(key) || sample.some((value) => /^[$£€¥]/.test(value))) {
    return sample.every(isNumeric) ? 'currency' : 'text';
  }
  if (sample.every(isNumeric)) return 'number';

  const unique = new Set(lower);
  if (unique.size <= 30 && unique.size <= Math.max(2, sample.length * 0.4)) return 'category';
  return 'text';
}

export function coerceCell(value: unknown, type: FieldType): CellValue {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string' && emptyValues.has(value.trim().toLowerCase())) return null;
  if (type === 'boolean') {
    if (typeof value === 'boolean') return value;
    const found = booleanValues.get(toText(value).trim().toLowerCase());
    return found === undefined ? toText(value) : found;
  }
  if (type === 'number' || type === 'currency' || type === 'percentage') {
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    const cleaned = toText(value)
      .replace(/[$£€¥,\s%]/g, '')
      .replace(/^\((.*)\)$/, '-$1');
    const number = Number(cleaned);
    return Number.isFinite(number) ? number : toText(value);
  }
  if (type === 'date' && value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  return toText(value);
}

function normalizeHeaders(headerValues: unknown[]): string[] {
  const used = new Set<string>();
  return headerValues.map((header, index) => {
    const original = toText(header).replace(/^\uFEFF/, '').trim();
    const base = original || `Column ${index + 1}`;
    let name = base;
    let suffix = 2;
    while (used.has(name.toLowerCase())) {
      name = `${base} (${suffix})`;
      suffix += 1;
    }
    used.add(name.toLowerCase());
    return name;
  });
}

export function createDatasetFromMatrix(
  matrix: unknown[][],
  name: string,
  description = '',
): Dataset {
  if (!matrix.length) throw new Error('The selected data contains no rows.');
  const headers = normalizeHeaders(matrix[0]);
  const sourceRows = matrix.slice(1);
  const columns: DatasetColumn[] = headers.map((header, index) => ({
    id: `${slugify(header) || 'field'}-${index + 1}`,
    name: header,
    type: suggestFieldType(header, sourceRows.map((row) => row[index])),
  }));
  const rows: DatasetRow[] = sourceRows
    .filter((row) => row.some((value) => toText(value).trim() !== ''))
    .map((row) => {
      const record: DatasetRow = {};
      columns.forEach((column, index) => {
        record[column.id] = coerceCell(row[index], column.type);
      });
      return record;
    });

  const now = createTimestamp();
  return datasetSchema.parse({
    id: createId(),
    name: name.trim() || 'Untitled dataset',
    description,
    columns,
    rows,
    createdAt: now,
    updatedAt: now,
  });
}

function flattenRecords(value: unknown): Record<string, unknown>[] {
  let records: unknown;
  if (Array.isArray(value)) {
    records = value;
  } else if (value && typeof value === 'object') {
    const object = value as Record<string, unknown>;
    records = Array.isArray(object.rows)
      ? object.rows
      : Array.isArray(object.data)
        ? object.data
        : [object];
  }
  if (!Array.isArray(records) || !records.length) {
    throw new Error('JSON data must contain an array of records.');
  }
  if (records.every(Array.isArray)) return records as unknown as Record<string, unknown>[];
  if (!records.every((record) => record && typeof record === 'object' && !Array.isArray(record))) {
    throw new Error('JSON data must be an array of objects or an array-of-arrays table.');
  }

  const objects = records as Record<string, unknown>[];
  const originalKeys = [...new Set(objects.flatMap((record) => Object.keys(record)))];
  const headers = normalizeHeaders(originalKeys);
  return objects.map((record) => {
    const flattened: Record<string, unknown> = {};
    originalKeys.forEach((key, index) => {
      flattened[headers[index]] = record[key];
    });
    return flattened;
  });
}

function recordsToMatrix(records: Record<string, unknown>[]): unknown[][] {
  const first = records[0];
  if (!first) return [];
  const headers = Object.keys(first);
  return [headers, ...records.map((record) => headers.map((header) => record[header]))];
}

function parseDelimitedText(text: string): unknown[][] {
  const result = Papa.parse<string[]>(text, {
    header: false,
    skipEmptyLines: 'greedy',
    dynamicTyping: false,
  });
  const fatal = result.errors.find((error) => error.type === 'Quotes');
  if (fatal) throw new Error(`Could not parse the delimited data: ${fatal.message}`);
  return result.data;
}

export async function parseDatasetFile(file: File): Promise<Dataset> {
  const extension = file.name.split('.').pop()?.toLowerCase();
  if (extension === 'xlsx' || extension === 'xls') {
    const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
    const firstSheet = workbook.SheetNames[0];
    if (!firstSheet) throw new Error('The Excel workbook does not contain a worksheet.');
    const sheet = workbook.Sheets[firstSheet];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: null,
      raw: true,
    });
    return createDatasetFromMatrix(matrix, file.name.replace(/\.[^.]+$/, ''));
  }
  if (extension === 'json' || extension === 'jsonl' || extension === 'ndjson') {
    const text = await file.text();
    let parsed: unknown;
    try {
      parsed =
        extension === 'json'
          ? JSON.parse(text)
          : text
              .split(/\r?\n/)
              .filter((line) => line.trim())
              .map((line) => JSON.parse(line));
    } catch (error) {
      throw new Error(
        `Could not parse the JSON file: ${error instanceof Error ? error.message : 'Invalid JSON.'}`,
      );
    }
    const matrix = Array.isArray(parsed) && parsed.every(Array.isArray)
      ? parsed as unknown[][]
      : recordsToMatrix(flattenRecords(parsed));
    return createDatasetFromMatrix(matrix, file.name.replace(/\.[^.]+$/, ''));
  }
  if (extension === 'csv' || extension === 'tsv' || extension === 'txt') {
    const matrix = await new Promise<unknown[][]>((resolve, reject) => {
      Papa.parse<string[]>(file, {
        header: false,
        delimiter: extension === 'tsv' ? '\t' : undefined,
        skipEmptyLines: 'greedy',
        dynamicTyping: false,
        complete: (result) => {
          const issue = result.errors.find((error) => error.type === 'Quotes');
          if (issue) {
            reject(new Error(`Could not parse the delimited file: ${issue.message}`));
            return;
          }
          resolve(result.data);
        },
        error: (error) => reject(new Error(`Could not read the delimited file: ${error.message}`)),
      });
    });
    return createDatasetFromMatrix(matrix, file.name.replace(/\.[^.]+$/, ''));
  }
  throw new Error('Choose a CSV, TSV, XLSX, XLS, JSON, or JSONL file.');
}

export function parsePastedData(text: string, name: string): Dataset {
  if (!text.trim()) throw new Error('Paste some tabular data or JSON first.');
  const trimmed = text.trim();
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      const matrix = Array.isArray(parsed) && parsed.every(Array.isArray)
        ? parsed as unknown[][]
        : recordsToMatrix(flattenRecords(parsed));
      return createDatasetFromMatrix(matrix, name);
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('JSON data')) throw error;
      if (error instanceof Error && error.message.startsWith('Could not')) throw error;
      throw new Error(`Could not parse the pasted JSON: ${error instanceof Error ? error.message : 'Invalid JSON.'}`);
    }
  }
  return createDatasetFromMatrix(parseDelimitedText(trimmed), name);
}

export function createBlankDataset(name: string, columnNames: string[]): Dataset {
  const cleaned = columnNames.map((column) => column.trim()).filter(Boolean);
  const columns = normalizeHeaders(cleaned.length ? cleaned : ['Column 1']).map((column, index) => ({
    id: `${slugify(column) || 'field'}-${index + 1}`,
    name: column,
    type: 'text' as const,
  }));
  const now = createTimestamp();
  return datasetSchema.parse({
    id: createId(),
    name: name.trim() || 'Untitled dataset',
    description: '',
    columns,
    rows: [],
    createdAt: now,
    updatedAt: now,
  });
}

export function serializeDatasetCsv(dataset: Dataset): string {
  return Papa.unparse({
    fields: dataset.columns.map((column) => column.name),
    data: dataset.rows.map((row) =>
      dataset.columns.map((column) => row[column.id] ?? ''),
    ),
  });
}

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportDataset(dataset: Dataset, format: 'csv' | 'xlsx' | 'json'): Promise<void> {
  const baseName = slugify(dataset.name) || 'dataset';
  if (format === 'csv') {
    downloadBlob(`${baseName}.csv`, new Blob([serializeDatasetCsv(dataset)], { type: 'text/csv;charset=utf-8' }));
    return;
  }
  if (format === 'json') {
    downloadBlob(
      `${baseName}.json`,
      new Blob([JSON.stringify(dataset.rows.map((row) => {
        const record: Record<string, CellValue> = {};
        dataset.columns.forEach((column) => {
          record[column.name] = row[column.id] ?? null;
        });
        return record;
      }), null, 2)], { type: 'application/json;charset=utf-8' }),
    );
    return;
  }
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet([
    dataset.columns.map((column) => column.name),
    ...dataset.rows.map((row) => dataset.columns.map((column) => row[column.id] ?? null)),
  ]);
  XLSX.utils.book_append_sheet(workbook, sheet, 'Data');
  const output = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  downloadBlob(
    `${baseName}.xlsx`,
    new Blob([output], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
  );
}
