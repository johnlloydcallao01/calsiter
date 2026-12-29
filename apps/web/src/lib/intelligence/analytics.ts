import type { CellValue, Dataset, DatasetColumn, Visualization } from './types';

export interface ColumnStatistics {
  count: number;
  missing: number;
  unique: number;
  min: number | string | null;
  max: number | string | null;
  sum: number | null;
  mean: number | null;
  median: number | null;
  mode: string | null;
  variance: number | null;
  standardDeviation: number | null;
  q1: number | null;
  q3: number | null;
  frequentValues: Array<{ value: string; count: number }>;
  dateStart: string | null;
  dateEnd: string | null;
  outlierCount: number;
}

export interface DatasetProfile {
  rowCount: number;
  columnCount: number;
  missingCount: number;
  duplicateCount: number;
  columns: Record<string, ColumnStatistics>;
}

export interface Insight {
  title: string;
  description: string;
  kind: 'positive' | 'neutral' | 'warning';
}

export interface ChartRecommendation {
  title: string;
  description: string;
  type: Visualization['type'];
  xColumnId: string;
  yColumnId?: string;
}

export interface DatasetAnalysisContext {
  profile: DatasetProfile;
  insights: Insight[];
  recommendations: ChartRecommendation[];
}

function isMissing(value: CellValue): boolean {
  return value === null || value === undefined || (typeof value === 'string' && value.trim() === '');
}

function numericValues(dataset: Dataset, column: DatasetColumn): number[] {
  return dataset.rows
    .map((row) => row[column.id])
    .filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
}

function quantile(sorted: number[], fraction: number): number | null {
  if (!sorted.length) return null;
  const index = (sorted.length - 1) * fraction;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower);
}

export function columnStatistics(dataset: Dataset, column: DatasetColumn): ColumnStatistics {
  const values = dataset.rows.map((row) => row[column.id] ?? null);
  const present = values.filter((value) => !isMissing(value));
  const frequencies = new Map<string, number>();
  present.forEach((value) => {
    const key = String(value);
    frequencies.set(key, (frequencies.get(key) ?? 0) + 1);
  });
  const frequentValues = [...frequencies.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, 5)
    .map(([value, count]) => ({ value, count }));
  const mode = frequentValues[0] && frequentValues[0].count > 1 ? frequentValues[0].value : null;
  const nums = numericValues(dataset, column).sort((left, right) => left - right);
  const sum = nums.reduce((total, value) => total + value, 0);
  const mean = nums.length ? sum / nums.length : null;
  const median = quantile(nums, 0.5);
  const q1 = quantile(nums, 0.25);
  const q3 = quantile(nums, 0.75);
  const variance =
    mean === null || nums.length < 2
      ? null
      : nums.reduce((total, value) => total + (value - mean) ** 2, 0) / (nums.length - 1);
  const iqr = q1 !== null && q3 !== null ? q3 - q1 : null;
  const outlierCount =
    iqr === null || q1 === null || q3 === null
      ? 0
      : nums.filter((value) => value < q1 - iqr * 1.5 || value > q3 + iqr * 1.5).length;
  const dateValues =
    column.type === 'date'
      ? present
          .map((value) => new Date(String(value)))
          .filter((value) => !Number.isNaN(value.getTime()))
          .sort((left, right) => left.getTime() - right.getTime())
      : [];
  return {
    count: present.length,
    missing: values.length - present.length,
    unique: frequencies.size,
    min: nums.length
      ? nums[0]
      : column.type === 'date'
        ? dateValues[0]?.toISOString() ?? null
        : null,
    max: nums.length
      ? nums[nums.length - 1]
      : column.type === 'date'
        ? dateValues[dateValues.length - 1]?.toISOString() ?? null
        : null,
    sum: nums.length ? sum : null,
    mean,
    median,
    mode,
    variance,
    standardDeviation: variance === null ? (nums.length === 1 ? 0 : null) : Math.sqrt(variance),
    q1,
    q3,
    frequentValues,
    dateStart: dateValues[0]?.toISOString() ?? null,
    dateEnd: dateValues[dateValues.length - 1]?.toISOString() ?? null,
    outlierCount,
  };
}

export function profileDataset(dataset: Dataset): DatasetProfile {
  const columns = Object.fromEntries(
    dataset.columns.map((column) => [column.id, columnStatistics(dataset, column)]),
  );
  const serializedRows = new Set(dataset.rows.map((row) => JSON.stringify(dataset.columns.map((column) => row[column.id] ?? null))));
  const missingCount = Object.values(columns).reduce((total, column) => total + column.missing, 0);
  return {
    rowCount: dataset.rows.length,
    columnCount: dataset.columns.length,
    missingCount,
    duplicateCount: dataset.rows.length - serializedRows.size,
    columns,
  };
}

export function correlation(
  pairs: Array<[number | null, number | null]>,
): { correlation: number | null; covariance: number | null; count: number } {
  const valid = pairs.filter(
    (pair): pair is [number, number] =>
      typeof pair[0] === 'number' &&
      Number.isFinite(pair[0]) &&
      typeof pair[1] === 'number' &&
      Number.isFinite(pair[1]),
  );
  if (!valid.length) return { correlation: null, covariance: null, count: 0 };
  const xMean = valid.reduce((total, [x]) => total + x, 0) / valid.length;
  const yMean = valid.reduce((total, [, y]) => total + y, 0) / valid.length;
  const products = valid.map(([x, y]) => [(x - xMean) * (y - yMean), (x - xMean) ** 2, (y - yMean) ** 2]);
  const divisor = valid.length > 1 ? valid.length - 1 : 1;
  const covarianceValue = products.reduce((total, [product]) => total + product, 0) / divisor;
  const xVariance = products.reduce((total, [, value]) => total + value, 0);
  const yVariance = products.reduce((total, [, , value]) => total + value, 0);
  const coefficient =
    valid.length < 2 || xVariance === 0 || yVariance === 0
      ? null
      : products.reduce((total, [product]) => total + product, 0) / Math.sqrt(xVariance * yVariance);
  return {
    correlation: coefficient,
    covariance: valid.length > 1 ? covarianceValue : null,
    count: valid.length,
  };
}

export function linearRegression(pairs: Array<[number | null, number | null]>) {
  const valid = pairs.filter(
    (pair): pair is [number, number] =>
      typeof pair[0] === 'number' &&
      Number.isFinite(pair[0]) &&
      typeof pair[1] === 'number' &&
      Number.isFinite(pair[1]),
  );
  if (valid.length < 2) return null;
  const xMean = valid.reduce((total, [x]) => total + x, 0) / valid.length;
  const yMean = valid.reduce((total, [, y]) => total + y, 0) / valid.length;
  const denominator = valid.reduce((total, [x]) => total + (x - xMean) ** 2, 0);
  if (denominator === 0) return null;
  const slope =
    valid.reduce((total, [x, y]) => total + (x - xMean) * (y - yMean), 0) / denominator;
  const intercept = yMean - slope * xMean;
  const totalSquares = valid.reduce((total, [, y]) => total + (y - yMean) ** 2, 0);
  const residualSquares = valid.reduce(
    (total, [x, y]) => total + (y - (slope * x + intercept)) ** 2,
    0,
  );
  return {
    slope,
    intercept,
    rSquared: totalSquares === 0 ? 1 : 1 - residualSquares / totalSquares,
    count: valid.length,
  };
}

export function datasetInsights(
  dataset: Dataset,
  profile: DatasetProfile = profileDataset(dataset),
): Insight[] {
  const insights: Insight[] = [];
  if (profile.rowCount) {
    insights.push({
      title: `${profile.rowCount.toLocaleString()} records ready to explore`,
      description: `This dataset has ${profile.columnCount} fields and ${profile.missingCount.toLocaleString()} empty cells.`,
      kind: profile.missingCount ? 'warning' : 'positive',
    });
  }
  if (profile.duplicateCount) {
    insights.push({
      title: `${profile.duplicateCount.toLocaleString()} duplicate ${profile.duplicateCount === 1 ? 'record' : 'records'}`,
      description: 'These rows have identical values across every field and can be removed in Data Explorer.',
      kind: 'warning',
    });
  }

  const numeric = dataset.columns.filter((column) => ['number', 'currency', 'percentage'].includes(column.type));
  for (const column of numeric) {
    const stats = profile.columns[column.id];
    if (!stats || stats.mean === null) continue;
    if (stats.outlierCount) {
      insights.push({
        title: `${column.name} has ${stats.outlierCount} potential ${stats.outlierCount === 1 ? 'outlier' : 'outliers'}`,
        description: 'Values beyond 1.5× the interquartile range are flagged for review, not automatically removed.',
        kind: 'warning',
      });
    }
    if (stats.min !== null && stats.max !== null && stats.min !== stats.max) {
      insights.push({
        title: `${column.name} ranges from ${formatNumber(Number(stats.min))} to ${formatNumber(Number(stats.max))}`,
        description: `The mean is ${formatNumber(stats.mean)} and the median is ${formatNumber(stats.median ?? stats.mean)}.`,
        kind: 'neutral',
      });
    }
  }

  const categorical = dataset.columns.find((column) => column.type === 'category');
  if (categorical) {
    const stats = profile.columns[categorical.id];
    const top = stats?.frequentValues[0];
    if (top && stats.count) {
      const share = (top.count / stats.count) * 100;
      insights.push({
        title: `${top.value} is the most frequent ${categorical.name.toLowerCase()}`,
        description: `It appears in ${top.count.toLocaleString()} records (${share.toFixed(1)}% of non-empty values).`,
        kind: 'neutral',
      });
    }
    const measure = numeric[0];
    if (measure) {
      const totals = new Map<string, number>();
      let allPositive = true;
      dataset.rows.forEach((row) => {
        const value = row[measure.id];
        if (typeof value !== 'number') return;
        if (value < 0) allPositive = false;
        const category = String(row[categorical.id] ?? '(empty)');
        totals.set(category, (totals.get(category) ?? 0) + value);
      });
      const total = [...totals.values()].reduce((sum, value) => sum + value, 0);
      const topContribution = [...totals.entries()].sort((left, right) => right[1] - left[1])[0];
      if (allPositive && total > 0 && topContribution) {
        insights.push({
          title: `${topContribution[0]} contributes the most ${measure.name}`,
          description: `It accounts for ${(topContribution[1] / total * 100).toFixed(1)}% of the total ${measure.name}.`,
          kind: 'neutral',
        });
      }
    }
  }

  const dateColumn = dataset.columns.find((column) => column.type === 'date');
  const measure = numeric[0];
  if (dateColumn && measure && dataset.rows.length >= 4) {
    const ordered = [...dataset.rows]
      .filter((row) => row[dateColumn.id] && typeof row[measure.id] === 'number')
      .sort((left, right) => String(left[dateColumn.id]).localeCompare(String(right[dateColumn.id])));
    const midpoint = Math.floor(ordered.length / 2);
    if (midpoint > 0 && ordered.length - midpoint > 0) {
      const first = ordered.slice(0, midpoint);
      const second = ordered.slice(midpoint);
      const average = (rows: typeof ordered) =>
        rows.reduce((total, row) => total + Number(row[measure.id]), 0) / rows.length;
      const firstAverage = average(first);
      const secondAverage = average(second);
      if (firstAverage !== 0) {
        const change = ((secondAverage - firstAverage) / Math.abs(firstAverage)) * 100;
        if (Math.abs(change) >= 10) {
          insights.push({
            title: `${measure.name} is ${change > 0 ? 'higher' : 'lower'} in later records`,
            description: `The average changed by ${Math.abs(change).toFixed(1)}% between the first and second halves of the date range.`,
            kind: change > 0 ? 'positive' : 'neutral',
          });
        }
      }

      const monthly = new Map<string, number[]>();
      ordered.forEach((row) => {
        const date = new Date(String(row[dateColumn.id]));
        if (Number.isNaN(date.getTime())) return;
        const month = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
        const values = monthly.get(month) ?? [];
        values.push(Number(row[measure.id]));
        monthly.set(month, values);
      });
      const periods = [...monthly.entries()].sort((left, right) => left[0].localeCompare(right[0]));
      if (periods.length >= 2) {
        const [previousName, previousValues] = periods[periods.length - 2];
        const [latestName, latestValues] = periods[periods.length - 1];
        const previousAverage = previousValues.reduce((total, value) => total + value, 0) / previousValues.length;
        const latestAverage = latestValues.reduce((total, value) => total + value, 0) / latestValues.length;
        if (previousAverage !== 0) {
          const change = (latestAverage - previousAverage) / Math.abs(previousAverage) * 100;
          insights.push({
            title: `${measure.name} ${change >= 0 ? 'increased' : 'decreased'} ${Math.abs(change).toFixed(1)}% month over month`,
            description: `The average changed from ${previousName} to ${latestName}, comparing ${previousValues.length} with ${latestValues.length} records.`,
            kind: change >= 0 ? 'positive' : 'neutral',
          });
        }
      }
    }
  }

  for (let left = 0; left < numeric.length; left += 1) {
    for (let right = left + 1; right < numeric.length; right += 1) {
      const a = numeric[left];
      const b = numeric[right];
      const result = correlation(dataset.rows.map((row) => [
        typeof row[a.id] === 'number' ? row[a.id] as number : null,
        typeof row[b.id] === 'number' ? row[b.id] as number : null,
      ]));
      if (result.correlation !== null && Math.abs(result.correlation) >= 0.7) {
        insights.push({
          title: `${a.name} and ${b.name} move ${result.correlation > 0 ? 'together' : 'in opposite directions'}`,
          description: `Their Pearson correlation is ${result.correlation.toFixed(2)} across ${result.count} paired records. Correlation does not imply causation.`,
          kind: 'neutral',
        });
      }
    }
  }
  return insights.slice(0, 12);
}

export function recommendCharts(dataset: Dataset): ChartRecommendation[] {
  const dates = dataset.columns.filter((column) => column.type === 'date');
  const measures = dataset.columns.filter((column) => ['number', 'currency', 'percentage'].includes(column.type));
  const recommendations: ChartRecommendation[] = [];
  const date = dates[0];
  const dimensions = dataset.columns
    .filter((column) => column.type === 'category' || column.type === 'text')
    .map((column) => ({
      column,
      count: new Set(dataset.rows
        .map((row) => String(row[column.id] ?? '').trim())
        .filter(Boolean)).size,
    }))
    .filter(({ column, count }) =>
      count > 1 &&
      count <= 20 &&
      !/\b(id|uuid|guid|key|identifier)\b/i.test(column.name),
    );
  const dimensionPriority = (name: string) => {
    const priorities = [
      /\bcategory\b/i,
      /\bdevice\b/i,
      /\bchannel\b/i,
      /\bregion\b/i,
      /\bsource\b/i,
      /\bstatus\b/i,
    ];
    const priority = priorities.findIndex((pattern) => pattern.test(name));
    return priority === -1 ? priorities.length : priority;
  };
  const barDimension = [...dimensions].sort((left, right) =>
    Number(/\bproduct\b/i.test(right.column.name)) - Number(/\bproduct\b/i.test(left.column.name)) ||
    Number(/\bcategory\b/i.test(right.column.name)) - Number(/\bcategory\b/i.test(left.column.name)) ||
    Number(left.column.type !== 'category') - Number(right.column.type !== 'category') ||
    left.count - right.count,
  )[0];
  const pieDimensions = dimensions
    .filter(({ count }) => count <= 6)
    .sort((left, right) =>
      dimensionPriority(left.column.name) - dimensionPriority(right.column.name) ||
      Number(left.column.type !== 'category') - Number(right.column.type !== 'category') ||
      left.count - right.count,
    )
    .slice(0, 6);
  const measure =
    measures.find((column) => /\b(revenue|sales|turnover|income)\b/i.test(column.name)) ??
    measures.find((column) => /\b(quantity|units|volume)\b/i.test(column.name)) ??
    measures.find((column) => column.type === 'currency') ??
    measures[0];
  const shareCandidates = measures.filter((column) =>
    column.type !== 'percentage' && !/\b(price|discount|rating|rate)\b/i.test(column.name),
  );
  const shareMeasure =
    shareCandidates.find((column) => /\b(revenue|sales|turnover|income)\b/i.test(column.name)) ??
    shareCandidates.find((column) => /\bprofit|earnings\b/i.test(column.name)) ??
    shareCandidates.find((column) => /\b(quantity|units|volume)\b/i.test(column.name)) ??
    shareCandidates.find((column) => column.type === 'currency') ??
    shareCandidates[0];
  const shareValues = shareMeasure
    ? dataset.rows
      .map((row) => row[shareMeasure.id])
      .filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
    : [];
  const hasValidShareMeasure = shareValues.length > 0 &&
    shareValues.every((value) => value >= 0) &&
    shareValues.some((value) => value > 0);

  if (date && measure) {
    recommendations.push({
      title: `${measure.name} over time`,
      description: 'A line chart makes changes across dates easy to compare.',
      type: 'line',
      xColumnId: date.id,
      yColumnId: measure.id,
    });
  }
  if (barDimension) {
    recommendations.push({
      title: measure
        ? `${measure.name} by ${barDimension.column.name}`
        : `Record count by ${barDimension.column.name}`,
      description: measure
        ? 'Compare a numeric measure across categories.'
        : 'Compare record counts across categories.',
      type: 'bar',
      xColumnId: barDimension.column.id,
      yColumnId: measure?.id,
    });
  }
  for (const dimension of pieDimensions) {
    const useShareMeasure = Boolean(shareMeasure && hasValidShareMeasure);
    recommendations.push({
      title: useShareMeasure
        ? `${shareMeasure.name} share by ${dimension.column.name}`
        : `${dimension.column.name} share of records`,
      description: useShareMeasure
        ? `Show each category's share of total ${shareMeasure.name}.`
        : 'Show how each category contributes to the total number of records.',
      type: 'pie',
      xColumnId: dimension.column.id,
      yColumnId: useShareMeasure ? shareMeasure.id : undefined,
    });
  }
  const comparisonMeasure = measures.find((column) =>
    column.id !== measure?.id && /\b(profit|earnings)\b/i.test(column.name),
  ) ?? measures.find((column) => column.id !== measure?.id);
  if (measure && comparisonMeasure) {
    recommendations.push({
      title: `${measure.name} vs ${comparisonMeasure.name}`,
      description: 'A scatter chart can reveal relationships between two numeric fields.',
      type: 'scatter',
      xColumnId: measure.id,
      yColumnId: comparisonMeasure.id,
    });
  }
  return recommendations;
}

export function analyzeDataset(dataset: Dataset): DatasetAnalysisContext {
  const profile = profileDataset(dataset);
  return {
    profile,
    insights: datasetInsights(dataset, profile),
    recommendations: recommendCharts(dataset),
  };
}

export function formatNumber(value: number | null, maximumFractionDigits = 2): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(undefined, { maximumFractionDigits }).format(value);
}
