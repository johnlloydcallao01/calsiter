import { z } from 'zod';

export const fieldTypes = [
  'text',
  'number',
  'currency',
  'percentage',
  'date',
  'duration',
  'category',
  'boolean',
  'url',
  'custom',
] as const;

export type FieldType = (typeof fieldTypes)[number];
export type CellValue = string | number | boolean | null;

export interface DatasetColumn {
  id: string;
  name: string;
  type: FieldType;
  unit?: string;
}

export type DatasetRow = Record<string, CellValue>;

export const chartTypes = [
  'bar',
  'line',
  'area',
  'pie',
  'donut',
  'scatter',
  'bubble',
  'histogram',
  'boxplot',
  'heatmap',
  'treemap',
  'radar',
  'funnel',
  'sankey',
  'map',
] as const;

export interface Visualization {
  id: string;
  name: string;
  type: (typeof chartTypes)[number];
  xFieldId: string;
  yFieldId?: string;
  groupFieldId?: string;
  sizeFieldId?: string;
  aggregation: 'sum' | 'average' | 'count' | 'minimum' | 'maximum';
  filterFieldId?: string;
  filterText?: string;
  sort: 'none' | 'ascending' | 'descending';
  showLegend: boolean;
  showLabels: boolean;
  color: string;
}

export interface Dataset {
  id: string;
  name: string;
  description: string;
  columns: DatasetColumn[];
  rows: DatasetRow[];
  visualizations?: Visualization[];
  projectId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export type ReportSection =
  | 'summary'
  | 'statistics'
  | 'insights'
  | 'charts'
  | 'visualization'
  | 'data';

export interface Report {
  id: string;
  name: string;
  datasetId: string;
  sections: ReportSection[];
  visualizationId?: string;
  createdAt: string;
}

const cellValueSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);

export const visualizationSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  type: z.enum(chartTypes),
  xFieldId: z.string().min(1),
  yFieldId: z.string().optional(),
  groupFieldId: z.string().optional(),
  sizeFieldId: z.string().optional(),
  aggregation: z.enum(['sum', 'average', 'count', 'minimum', 'maximum']),
  filterFieldId: z.string().optional(),
  filterText: z.string().optional(),
  sort: z.enum(['none', 'ascending', 'descending']),
  showLegend: z.boolean(),
  showLabels: z.boolean(),
  color: z.string(),
});

export const datasetSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  description: z.string(),
  columns: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().trim().min(1),
      type: z.enum(fieldTypes),
      unit: z.string().optional(),
    }),
  ),
  rows: z.array(z.record(z.string(), cellValueSchema)),
  visualizations: z.array(visualizationSchema).default([]),
  projectId: z.string().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const projectSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  description: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const reportSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1),
  datasetId: z.string().min(1),
  sections: z.array(
    z.enum(['summary', 'statistics', 'insights', 'charts', 'visualization', 'data']),
  ),
  visualizationId: z.string().optional(),
  createdAt: z.string().datetime(),
});

export function createId(): string {
  if (!globalThis.crypto?.randomUUID) {
    throw new Error('This browser does not support secure local ID generation.');
  }
  return globalThis.crypto.randomUUID();
}

export function createTimestamp(): string {
  return new Date().toISOString();
}

export function displayCellValue(value: CellValue): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}
