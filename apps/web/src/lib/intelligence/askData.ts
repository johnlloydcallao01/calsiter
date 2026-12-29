import { z } from 'zod';
import { analyzeDataset, type DatasetAnalysisContext } from './analytics';
import { displayCellValue, fieldTypes, type CellValue, type Dataset, type DatasetColumn, type DatasetRow } from './types';

const aggregationTypes = [
  'sum',
  'average',
  'count',
  'distinct_count',
  'minimum',
  'maximum',
  'count_rows',
] as const;

const filterOperators = [
  'equals',
  'not_equals',
  'contains',
  'greater_than',
  'less_than',
  'on_or_after',
  'on_or_before',
] as const;

export const ASK_DATA_CONTEXT_TURN_LIMIT = 12;

const recordCountQuestionPattern = new RegExp(
  '^(?:' +
    'how many (?:total )?(?:records?|rows?|entries|observations?|data points?)' +
    '(?: do (?:we|i) have(?: here)?(?: in (?:this|the|my) (?:dataset|table))?' +
    '| does (?:(?:this|the|my) (?:dataset|table)|it) have' +
    '| are there(?: in (?:this|the|my) (?:dataset|table)| here)?' +
    '| are (?:in|within) (?:this|the|my) (?:dataset|table)' +
    '| in (?:this|the|my) (?:dataset|table)' +
    '| here| in total| overall| currently)?' +
    '|(?:what is|whats) (?:the )?(?:total )?(?:(?:record|row) count|(?:number|count) of (?:all )?(?:records?|rows?|entries|observations?|data points?)(?: in (?:this|the|my) (?:dataset|table))?)' +
    '|(?:total )?(?:record|row) count' +
    '|(?:total )?(?:number|count) of (?:all )?(?:records?|rows?|entries|observations?|data points?)(?: in (?:this|the|my) (?:dataset|table))?' +
    ')$',
);

export function isTotalRecordCountQuestion(question: string): boolean {
  const normalized = question
    .trim()
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  return recordCountQuestionPattern.test(normalized);
}

const conversationTurnSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(1600),
}).strict();

const datasetColumnsSchema = z.array(z.object({
  id: z.string().min(1).max(128),
  name: z.string().trim().min(1).max(160),
  type: z.enum(fieldTypes),
}).strict()).min(1).max(100);

const planRequestSchema = z.object({
  mode: z.literal('plan'),
  question: z.string().trim().min(1).max(500),
  history: z.array(conversationTurnSchema).max(ASK_DATA_CONTEXT_TURN_LIMIT).default([]),
  rowCount: z.number().int().min(0).max(20_000_000),
  columns: datasetColumnsSchema,
}).strict();

const evidenceCellSchema = z.union([
  z.string().max(160),
  z.number().finite(),
  z.null(),
]);

export const askDataEvidenceItemSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().min(1).max(160),
  description: z.string().max(300),
  headers: z.array(z.string().max(120)).min(1).max(4),
  rows: z.array(z.array(evidenceCellSchema).max(4)).max(20),
}).strict();

const adviceRequestSchema = z.object({
  mode: z.literal('advice'),
  question: z.string().trim().min(1).max(500),
  history: z.array(conversationTurnSchema).max(ASK_DATA_CONTEXT_TURN_LIMIT).default([]),
  columns: datasetColumnsSchema,
  evidence: z.array(askDataEvidenceItemSchema).min(1).max(30),
}).strict();

const answerRequestSchema = z.object({
  mode: z.literal('answer'),
  question: z.string().trim().min(1).max(500),
  history: z.array(conversationTurnSchema).max(ASK_DATA_CONTEXT_TURN_LIMIT).default([]),
  evidence: z.array(askDataEvidenceItemSchema).min(1).max(30),
}).strict();

export const askDataRequestSchema = z.discriminatedUnion('mode', [
  planRequestSchema,
  adviceRequestSchema,
  answerRequestSchema,
]);

export const askDataPlanSchema = z.object({
  status: z.enum(['ready', 'advice', 'clarify', 'unsupported']),
  message: z.string().max(300),
  groupByFieldId: z.string().max(128),
  timeGrain: z.enum(['none', 'day', 'week', 'month', 'year']),
  metrics: z.array(z.object({
    fieldId: z.string().max(128),
    aggregation: z.enum(aggregationTypes),
  }).strict()).max(3),
  filters: z.array(z.object({
    fieldId: z.string().min(1).max(128),
    operator: z.enum(filterOperators),
    value: z.string().min(1).max(160),
  }).strict()).max(3),
  sortBy: z.enum(['value', 'group']),
  sort: z.enum(['none', 'ascending', 'descending']),
  limit: z.number().int().min(1).max(20),
}).strict();

export const askDataAdviceSchema = z.object({
  overview: z.string().min(1).max(800),
  findings: z.array(z.object({
    title: z.string().min(1).max(140),
    explanation: z.string().min(1).max(500),
    evidenceIds: z.array(z.string().min(1).max(64)).min(1).max(3),
  }).strict()).min(1).max(5),
  recommendations: z.array(z.object({
    action: z.string().min(1).max(300),
    rationale: z.string().min(1).max(400),
    evidenceIds: z.array(z.string().min(1).max(64)).min(1).max(3),
  }).strict()).min(1).max(5),
  caveats: z.array(z.string().max(300)).max(4),
}).strict();

export const askDataAnswerSchema = z.object({
  answer: z.string().trim().min(1).max(1200),
  evidenceIds: z.array(z.string().min(1).max(64)).max(5),
}).strict();

export type AskDataRequest = z.infer<typeof askDataRequestSchema>;
export type AskDataConversationTurn = z.infer<typeof conversationTurnSchema>;
export type AskDataEvidenceItem = z.infer<typeof askDataEvidenceItemSchema>;
export type AskDataAdvice = z.infer<typeof askDataAdviceSchema>;
export type AskDataAnswer = z.infer<typeof askDataAnswerSchema>;
export type AskDataPlan = z.infer<typeof askDataPlanSchema>;
export type AskDataAggregation = (typeof aggregationTypes)[number];

export interface AskDataResult {
  matchedRecordCount: number;
  totalGroupCount: number;
  groupBy: DatasetColumn | null;
  metrics: Array<{
    field: DatasetColumn | null;
    aggregation: AskDataAggregation;
  }>;
  rows: Array<{
    groupValue: string | null;
    values: Array<number | null>;
  }>;
}

function isDatasetTitleQuestion(question: string): boolean {
  return /\b(dataset|file|table)\b.*\b(name|title|called)\b|\b(name|title)\b.*\b(dataset|file|table)\b/i.test(question);
}

export function validateAskDataAdvice(
  advice: AskDataAdvice,
  evidence: AskDataEvidenceItem[],
): string | null {
  const allowedIds = new Set(evidence.map((item) => item.id));
  const references = [
    ...advice.findings.flatMap((finding) => finding.evidenceIds),
    ...advice.recommendations.flatMap((recommendation) => recommendation.evidenceIds),
  ];
  return references.every((id) => allowedIds.has(id))
    ? null
    : 'The advice referenced evidence that was not provided.';
}

export function validateAskDataAnswer(
  answer: AskDataAnswer,
  evidence: AskDataEvidenceItem[],
  question?: string,
): string | null {
  const allowedIds = new Set(evidence.map((item) => item.id));
  if (!answer.evidenceIds.every((id) => allowedIds.has(id))) {
    return 'The answer referenced evidence that was not provided.';
  }
  if (question && isTotalRecordCountQuestion(question)) {
    const overview = evidence.find((item) => item.title === 'Dataset overview');
    if (!overview || !answer.evidenceIds.includes(overview.id)) {
      return 'A record-count answer must cite the dataset overview evidence.';
    }
    const recordRow = overview.rows.find((row) => row[0] === 'Records');
    const recordCount = recordRow?.[1];
    if (typeof recordCount !== 'number' || !Number.isInteger(recordCount)) {
      return 'The dataset overview did not contain a valid record count.';
    }
    const mentionedNumbers = answer.answer.match(/\b\d[\d,]*\b/g) ?? [];
    if (!mentionedNumbers.some((value) => Number(value.replace(/,/g, '')) === recordCount)) {
      return 'The answer did not include the exact record count from the dataset overview.';
    }
  }
  if (question && isDatasetTitleQuestion(question)) {
    const overview = evidence.find((item) => item.title === 'Dataset overview');
    if (!overview || !answer.evidenceIds.includes(overview.id)) {
      return 'A dataset-title answer must cite the dataset overview evidence.';
    }
    const datasetTitle = overview.rows.find((row) => row[0] === 'Dataset title')?.[1];
    if (typeof datasetTitle !== 'string' || !answer.answer.toLowerCase().includes(datasetTitle.toLowerCase())) {
      return 'The answer did not include the dataset title from the dataset overview.';
    }
  }
  return null;
}

const numericFieldTypes = new Set(['number', 'currency', 'percentage']);
const stringFieldTypes = new Set(['text', 'category', 'custom', 'url']);

export function validateAskDataPlan(plan: AskDataPlan, columns: DatasetColumn[]): string | null {
  if (plan.status !== 'ready') return null;
  if (!plan.metrics.length) return 'The analysis plan did not specify a measure.';

  const columnsById = new Map(columns.map((column) => [column.id, column]));
  const metricKeys = plan.metrics.map((metric) => `${metric.fieldId}:${metric.aggregation}`);
  if (new Set(metricKeys).size !== metricKeys.length) return 'The analysis plan contains duplicate measures.';
  const groupColumn = plan.groupByFieldId ? columnsById.get(plan.groupByFieldId) : undefined;
  if (plan.groupByFieldId && !groupColumn) return 'The analysis plan referenced an unknown group field.';
  if (plan.sort !== 'none' && plan.sortBy === 'group' && !groupColumn) {
    return 'Sorting by group requires a group field.';
  }
  if (plan.timeGrain !== 'none' && (!groupColumn || groupColumn.type !== 'date')) {
    return 'Time grouping requires a date field.';
  }
  if (!plan.groupByFieldId && plan.timeGrain !== 'none') {
    return 'Time grouping requires a group field.';
  }

  for (const metric of plan.metrics) {
    if (metric.aggregation === 'count_rows') {
      if (metric.fieldId) return 'Record counts cannot reference a field.';
      continue;
    }
    const field = columnsById.get(metric.fieldId);
    if (!field) return 'The analysis plan referenced an unknown measure field.';
    if (
      ['sum', 'average', 'minimum', 'maximum'].includes(metric.aggregation) &&
      !numericFieldTypes.has(field.type)
    ) {
      return 'Numeric aggregations require a numeric field.';
    }
  }

  for (const filter of plan.filters) {
    const field = columnsById.get(filter.fieldId);
    if (!field) return 'The analysis plan referenced an unknown filter field.';
    if (filter.operator === 'contains' && !stringFieldTypes.has(field.type)) {
      return 'Contains filters require a text or category field.';
    }
    if (
      ['greater_than', 'less_than'].includes(filter.operator) &&
      !numericFieldTypes.has(field.type) &&
      field.type !== 'date'
    ) {
      return 'Ordered comparisons require a numeric or date field.';
    }
    if (['on_or_after', 'on_or_before'].includes(filter.operator) && field.type !== 'date') {
      return 'Date comparisons require a date field.';
    }
  }

  return null;
}

function isMissing(value: CellValue | undefined): boolean {
  return value === null || value === undefined || (typeof value === 'string' && value.trim() === '');
}

function numericValue(value: CellValue | undefined): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || !value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function dateValue(value: CellValue | undefined): number | null {
  if (isMissing(value)) return null;
  const parsed = Date.parse(String(value));
  return Number.isNaN(parsed) ? null : parsed;
}

function normalizedValue(value: CellValue, column: DatasetColumn): string | number {
  if (numericFieldTypes.has(column.type)) return numericValue(value) ?? String(value).trim().toLowerCase();
  if (column.type === 'date') return dateValue(value) ?? String(value).trim().toLowerCase();
  return String(value).trim().toLowerCase();
}

function matchesFilter(row: DatasetRow, filter: AskDataPlan['filters'][number], column: DatasetColumn): boolean {
  const value = row[column.id];
  if (isMissing(value)) return false;

  if (filter.operator === 'contains') {
    return String(value).toLocaleLowerCase().includes(filter.value.toLocaleLowerCase());
  }

  const left = normalizedValue(value, column);
  const right = normalizedValue(filter.value, column);
  if (filter.operator === 'equals') return left === right;
  if (filter.operator === 'not_equals') return left !== right;

  const comparableLeft = typeof left === 'number' ? left : Number.NaN;
  const comparableRight = typeof right === 'number' ? right : Number.NaN;
  if (!Number.isFinite(comparableLeft) || !Number.isFinite(comparableRight)) return false;
  if (filter.operator === 'greater_than' || filter.operator === 'on_or_after') {
    return comparableLeft >= comparableRight && (filter.operator !== 'greater_than' || comparableLeft !== comparableRight);
  }
  if (filter.operator === 'less_than' || filter.operator === 'on_or_before') {
    return comparableLeft <= comparableRight && (filter.operator !== 'less_than' || comparableLeft !== comparableRight);
  }
  return false;
}

function timeBucket(value: CellValue | undefined, grain: AskDataPlan['timeGrain']): string {
  const parsed = dateValue(value);
  if (parsed === null) return isMissing(value) ? '(Missing)' : '(Invalid date)';
  const date = new Date(parsed);
  if (grain === 'day') return date.toISOString().slice(0, 10);
  if (grain === 'week') {
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    return date.toISOString().slice(0, 10);
  }
  if (grain === 'month') return date.toISOString().slice(0, 7);
  return String(date.getUTCFullYear());
}

function aggregate(
  rows: DatasetRow[],
  metric: AskDataPlan['metrics'][number],
): number | null {
  if (metric.aggregation === 'count_rows') return rows.length;
  const values = rows
    .map((row) => row[metric.fieldId])
    .filter((value): value is CellValue => !isMissing(value));
  if (metric.aggregation === 'count') return values.length;
  if (metric.aggregation === 'distinct_count') {
    return new Set(values.map((value) => `${typeof value}:${String(value)}`)).size;
  }

  const numbers = values
    .map((value) => numericValue(value))
    .filter((value): value is number => value !== null);
  if (!numbers.length) return null;
  if (metric.aggregation === 'sum') {
    const total = numbers.reduce((sum, value) => sum + value, 0);
    return Number.isFinite(total) ? total : null;
  }
  if (metric.aggregation === 'average') {
    const average = numbers.reduce((sum, value) => sum + value, 0) / numbers.length;
    return Number.isFinite(average) ? average : null;
  }
  if (metric.aggregation === 'minimum') {
    return numbers.reduce((minimum, value) => Math.min(minimum, value), Number.POSITIVE_INFINITY);
  }
  return numbers.reduce((maximum, value) => Math.max(maximum, value), Number.NEGATIVE_INFINITY);
}

export function executeAskDataPlan(dataset: Dataset, plan: AskDataPlan): AskDataResult {
  if (plan.status !== 'ready') throw new Error('Only ready analysis plans can be executed.');
  const validationError = validateAskDataPlan(plan, dataset.columns);
  if (validationError) throw new Error(validationError);

  const columnsById = new Map(dataset.columns.map((column) => [column.id, column]));
  const filteredRows = dataset.rows.filter((row) =>
    plan.filters.every((filter) => {
      const column = columnsById.get(filter.fieldId);
      return column ? matchesFilter(row, filter, column) : false;
    }),
  );
  const groupBy = plan.groupByFieldId ? columnsById.get(plan.groupByFieldId) ?? null : null;
  const groups = new Map<string, { label: string; rows: DatasetRow[] }>();

  if (groupBy) {
    for (const row of filteredRows) {
      const rawValue = row[groupBy.id];
      const label = plan.timeGrain === 'none'
        ? (isMissing(rawValue) ? '(Missing)' : displayCellValue(rawValue))
        : timeBucket(rawValue, plan.timeGrain);
      const group = groups.get(label) ?? { label, rows: [] };
      group.rows.push(row);
      groups.set(label, group);
    }
  } else if (filteredRows.length) {
    groups.set('all', { label: 'All matching records', rows: filteredRows });
  }

  const resultRows = [...groups.values()].map((group) => ({
    groupValue: groupBy ? group.label : null,
    values: plan.metrics.map((metric) => aggregate(group.rows, metric)),
  }));
  if (plan.sort !== 'none' && plan.sortBy === 'group' && groupBy) {
    const direction = plan.sort === 'ascending' ? 1 : -1;
    resultRows.sort((left, right) =>
      (left.groupValue ?? '').localeCompare(right.groupValue ?? '') * direction,
    );
  } else if (plan.sort !== 'none' && plan.metrics.length) {
    const direction = plan.sort === 'ascending' ? 1 : -1;
    resultRows.sort((left, right) => {
      const leftValue = left.values[0];
      const rightValue = right.values[0];
      if (leftValue === null && rightValue === null) return 0;
      if (leftValue === null) return 1;
      if (rightValue === null) return -1;
      return (leftValue - rightValue) * direction;
    });
  }

  return {
    matchedRecordCount: filteredRows.length,
    totalGroupCount: groups.size,
    groupBy,
    metrics: plan.metrics.map((metric) => ({
      field: metric.fieldId ? columnsById.get(metric.fieldId) ?? null : null,
      aggregation: metric.aggregation,
    })),
    rows: resultRows.slice(0, plan.limit),
  };
}

const sensitiveDimensionName = /\b(customer|client|person|user|email|phone|address|postal|zip|account)\b/i;
const identifierName = /\b(id|uuid|guid|key|identifier)\b/i;

function evidenceText(value: string, limit: number): string {
  const normalized = value.trim();
  return normalized.length <= limit ? normalized : `${normalized.slice(0, limit - 3)}...`;
}

export function buildAskDataEvidence(
  dataset: Dataset,
  analysis: DatasetAnalysisContext = analyzeDataset(dataset),
): AskDataEvidenceItem[] {
  const { profile, insights, recommendations: chartRecommendations } = analysis;
  const evidence: AskDataEvidenceItem[] = [];
  const addEvidence = (
    title: string,
    description: string,
    headers: string[],
    rows: Array<Array<string | number | null>>,
  ) => {
    if (evidence.length >= 30) return;
    evidence.push({
      id: `evidence-${evidence.length + 1}`,
      title: evidenceText(title, 160),
      description: evidenceText(description, 300),
      headers: headers.map((header) => evidenceText(header, 120)),
      rows: rows.slice(0, 20).map((row) => row.slice(0, 4).map((value) =>
        typeof value === 'string' ? evidenceText(value, 160) :
          typeof value === 'number' && Number.isFinite(value) ? value : null,
      )),
    });
  };

  addEvidence('Dataset overview', 'Dataset title and profile calculated or stored locally.', ['Measure', 'Value'], [
    ['Dataset title', dataset.name],
    ['Records', profile.rowCount],
    ['Fields', profile.columnCount],
    ['Missing cells', profile.missingCount],
    ['Exact duplicate records', profile.duplicateCount],
  ]);

  const allNumericColumns = dataset.columns
    .filter((column) => numericFieldTypes.has(column.type) && !identifierName.test(column.name));
  const numericColumns = allNumericColumns.slice(0, 20);
  if (numericColumns.length) {
    const numericRows = numericColumns.flatMap((column) => {
      const stats = profile.columns[column.id];
      if (!stats) return [];
      const valueText = (value: number | null) => value === null ? 'n/a' : String(value);
      return [[
        column.name,
        `Valid: ${stats.count}; missing: ${stats.missing}; unique: ${stats.unique}`,
        `Sum: ${valueText(stats.sum)}; mean: ${valueText(stats.mean)}; median: ${valueText(stats.median)}`,
        `Min: ${valueText(typeof stats.min === 'number' ? stats.min : null)}; max: ${valueText(typeof stats.max === 'number' ? stats.max : null)}; SD: ${valueText(stats.standardDeviation)}; outliers: ${stats.outlierCount}`,
      ]];
    });
    addEvidence(
      'Numeric field profiles',
      `Descriptive statistics calculated locally for ${numericRows.length} of ${allNumericColumns.length} numeric fields${allNumericColumns.length > numericRows.length ? '; remaining fields were omitted to keep this summary bounded' : ''}.`,
      ['Field', 'Coverage', 'Totals and center', 'Range and outliers'],
      numericRows,
    );
  }

  const firstCategory = dataset.columns.find((column) => column.type === 'category');
  const sensitiveCategory = Boolean(firstCategory && sensitiveDimensionName.test(firstCategory.name));
  insights
    .filter((insight) =>
      !sensitiveCategory || !/\b(is the most frequent|contributes the most)\b/i.test(insight.title),
    )
    .forEach((insight) => {
      addEvidence(insight.title, insight.description, ['Observation'], [[insight.description]]);
    });

  const eligibleDimensions = new Set(dataset.columns
    .filter((column) => {
      if (sensitiveDimensionName.test(column.name)) return false;
      if (column.type === 'date') return true;
      if (!['text', 'category', 'boolean'].includes(column.type)) return false;
      const unique = profile.columns[column.id]?.unique ?? 0;
      return unique > 1 && unique <= 20;
    })
    .map((column) => column.id));
  const columnsById = new Map(dataset.columns.map((column) => [column.id, column]));
  const recommendations = chartRecommendations
    .filter((recommendation) =>
      ['bar', 'line', 'area', 'pie', 'donut'].includes(recommendation.type) &&
      eligibleDimensions.has(recommendation.xColumnId),
    )
    .slice(0, 8);

  for (const recommendation of recommendations) {
    const dimension = columnsById.get(recommendation.xColumnId);
    if (!dimension) continue;
    const measure = recommendation.yColumnId
      ? columnsById.get(recommendation.yColumnId)
      : undefined;
    const timeGrain = dimension.type === 'date' ? 'month' : 'none';
    const aggregation = !measure
      ? 'count_rows'
      : measure.type === 'percentage'
        ? 'average'
        : 'sum';
    const plan: AskDataPlan = {
      status: 'ready',
      message: '',
      groupByFieldId: dimension.id,
      timeGrain,
      metrics: [{ fieldId: measure?.id ?? '', aggregation }],
      filters: [],
      sortBy: dimension.type === 'date' ? 'group' : 'value',
      sort: dimension.type === 'date' ? 'ascending' : 'descending',
      limit: 20,
    };
    const result = executeAskDataPlan(dataset, plan);
    const measureTitle = measure
      ? `${aggregation === 'average' ? 'Average' : 'Sum'} ${measure.name}`
      : 'Record count';
    addEvidence(
      recommendation.title,
      `Locally calculated ${measureTitle} by ${dimension.name}; ${result.matchedRecordCount} records.`,
      [dimension.name, measureTitle],
      result.rows.map((row) => [row.groupValue ?? '', row.values[0]]),
    );
  }

  return evidence;
}
