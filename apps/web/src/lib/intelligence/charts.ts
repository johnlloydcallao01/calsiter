import type { EChartsOption } from 'echarts';
import { createId, type Dataset, type Visualization } from './types';

const palette = ['#be123c', '#0f9f8f', '#f59e0b', '#4f46e5', '#8b5cf6', '#0284c7', '#65a30d'];

function cell(row: Dataset['rows'][number], fieldId: string | undefined): string {
  if (!fieldId) return '';
  const value = row[fieldId];
  return value === null || value === undefined ? '' : String(value);
}

function numberCell(row: Dataset['rows'][number], fieldId: string | undefined): number | null {
  if (!fieldId) return null;
  const value = row[fieldId];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function tooltipData(params: unknown): unknown[] {
  const item = Array.isArray(params) ? params[0] : params;
  if (!item || typeof item !== 'object' || !('data' in item)) return [];
  if (Array.isArray(item.data)) return item.data;
  if (item.data && typeof item.data === 'object' && 'value' in item.data) {
    const value = item.data.value;
    return Array.isArray(value) ? [...value, 'name' in item.data ? item.data.name : ''] : [];
  }
  return [];
}

function quartile(sorted: number[], fraction: number): number {
  const index = (sorted.length - 1) * fraction;
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (index - lower);
}

function getRows(dataset: Dataset, config: Visualization) {
  return dataset.rows.filter((row) =>
    !config.filterFieldId ||
    !config.filterText ||
    cell(row, config.filterFieldId).toLowerCase().includes(config.filterText.toLowerCase()),
  );
}

function aggregate(values: number[], aggregation: Visualization['aggregation'], rows: number): number {
  if (aggregation === 'count') return rows;
  if (!values.length) return 0;
  if (aggregation === 'minimum') return Math.min(...values);
  if (aggregation === 'maximum') return Math.max(...values);
  const sum = values.reduce((total, value) => total + value, 0);
  return aggregation === 'average' ? sum / values.length : sum;
}

function categoryData(dataset: Dataset, config: Visualization) {
  const rows = getRows(dataset, config);
  const categories = new Map<string, Map<string, { values: number[]; count: number }>>();
  const groups = new Set<string>();
  for (const row of rows) {
    const category = cell(row, config.xFieldId) || '(empty)';
    const group = config.groupFieldId ? cell(row, config.groupFieldId) || '(empty)' : 'All';
    groups.add(group);
    const byGroup = categories.get(category) ?? new Map();
    const bucket = byGroup.get(group) ?? { values: [], count: 0 };
    const value = numberCell(row, config.yFieldId);
    if (value !== null) bucket.values.push(value);
    bucket.count += 1;
    byGroup.set(group, bucket);
    categories.set(category, byGroup);
  }
  let labels = [...categories.keys()];
  const firstGroup = [...groups][0] ?? 'All';
  const total = (label: string) => {
    const byGroup = categories.get(label);
    if (!byGroup) return 0;
    const buckets = config.groupFieldId ? [...byGroup.values()] : [byGroup.get(firstGroup)].filter(Boolean);
    return buckets.reduce((sum, bucket) => {
      if (!bucket) return sum;
      return sum + aggregate(bucket.values, config.aggregation, bucket.count);
    }, 0);
  };
  if (config.sort !== 'none') {
    labels = [...labels].sort((left, right) =>
      config.sort === 'ascending' ? total(left) - total(right) : total(right) - total(left),
    );
  }
  const groupNames = config.groupFieldId ? [...groups] : ['All'];
  const seriesData = groupNames.map((group, index) => ({
    name: group,
    type: 'bar' as const,
    data: labels.map((label) => {
      const bucket = categories.get(label)?.get(group);
      return bucket ? aggregate(bucket.values, config.aggregation, bucket.count) : 0;
    }),
    itemStyle: { color: config.color || palette[index % palette.length], borderRadius: [4, 4, 0, 0] },
    ...(config.type === 'area' ? { areaStyle: { opacity: 0.2 }, type: 'line' as const } : {}),
    ...(config.type === 'line' ? { type: 'line' as const, smooth: true } : {}),
  }));
  return { rows, labels, groupNames, seriesData, categories };
}

function axisStyles(darkMode: boolean) {
  const textColor = darkMode ? '#d1d5db' : '#475569';
  const axisColor = darkMode ? '#606060' : '#cbd5e1';
  const gridColor = darkMode ? '#3f3f3f' : '#e2e8f0';
  return {
    axisLine: { lineStyle: { color: axisColor } },
    axisTick: { lineStyle: { color: axisColor } },
    axisLabel: { color: textColor },
    nameTextStyle: { color: textColor },
    splitLine: { lineStyle: { color: gridColor } },
  };
}

function baseOption(config: Visualization, darkMode: boolean): EChartsOption {
  const textColor = darkMode ? '#e5e7eb' : '#475569';
  return {
    backgroundColor: 'transparent',
    color: [config.color || palette[0], ...palette.filter((color) => color !== config.color)],
    animation: false,
    textStyle: { color: textColor },
    tooltip: {
      trigger: config.type === 'pie' || config.type === 'donut' ? 'item' : 'axis',
      backgroundColor: darkMode ? '#212121' : '#ffffff',
      borderColor: darkMode ? '#3f3f3f' : '#e2e8f0',
      textStyle: { color: textColor },
    },
    legend: { show: config.showLegend, top: 8, textStyle: { color: textColor } },
    toolbox: {
      feature: { saveAsImage: { title: 'Save image' } },
      right: 8,
      iconStyle: { borderColor: textColor },
    },
    grid: { left: 48, right: 22, top: config.showLegend ? 48 : 28, bottom: 45, containLabel: true },
  };
}

export function buildChartOption(
  dataset: Dataset,
  config: Visualization,
  darkMode = false,
): EChartsOption {
  const options = baseOption(config, darkMode);
  const axis = axisStyles(darkMode);
  const rows = getRows(dataset, config);
  const xColumn = dataset.columns.find((column) => column.id === config.xFieldId);
  const yColumn = dataset.columns.find((column) => column.id === config.yFieldId);

  if (config.type === 'scatter' || config.type === 'bubble') {
    const data = rows.flatMap((row) => {
      const x = numberCell(row, config.xFieldId);
      const y = numberCell(row, config.yFieldId);
      if (x === null || y === null) return [];
      const size = numberCell(row, config.sizeFieldId);
      return [[x, y, size ?? 1, cell(row, config.groupFieldId)]];
    });
    return {
      ...options,
      tooltip: {
        trigger: 'item',
        formatter: (params: unknown) => {
          const data = tooltipData(params);
          return `${xColumn?.name ?? 'X'}: ${String(data[0] ?? '')}<br/>${yColumn?.name ?? 'Y'}: ${String(data[1] ?? '')}`;
        },
      },
      xAxis: { ...axis, type: 'value', name: xColumn?.name },
      yAxis: { ...axis, type: 'value', name: yColumn?.name, scale: true },
      series: [{
        name: config.name,
        type: 'scatter',
        data,
        symbolSize: config.type === 'bubble'
          ? (value: number[]) => Math.max(8, Math.min(48, Math.sqrt(Math.max(0, value[2]) * 6)))
          : 10,
        itemStyle: { color: config.color, opacity: 0.78 },
      }],
    };
  }

  if (config.type === 'histogram') {
    const values = rows.map((row) => numberCell(row, config.yFieldId ?? config.xFieldId)).filter((value): value is number => value !== null);
    if (!values.length) return { ...options, title: { text: 'Choose a numeric field', left: 'center', top: 'middle' }, series: [] };
    const minimum = Math.min(...values);
    const maximum = Math.max(...values);
    const binCount = Math.min(20, Math.max(5, Math.ceil(Math.sqrt(values.length))));
    const width = maximum === minimum ? 1 : (maximum - minimum) / binCount;
    const bins = Array.from({ length: binCount }, (_, index) => ({
      start: minimum + index * width,
      count: 0,
    }));
    values.forEach((value) => {
      const index = Math.min(binCount - 1, Math.floor((value - minimum) / width));
      bins[index].count += 1;
    });
    return {
      ...options,
      xAxis: { ...axis, type: 'category', name: yColumn?.name ?? xColumn?.name, data: bins.map((bin) => bin.start.toFixed(2)) },
      yAxis: { ...axis, type: 'value', name: 'Records' },
      series: [{ name: 'Frequency', type: 'bar', data: bins.map((bin) => bin.count), itemStyle: { color: config.color } }],
    };
  }

  if (config.type === 'boxplot') {
    const values = rows.map((row) => numberCell(row, config.yFieldId ?? config.xFieldId)).filter((value): value is number => value !== null).sort((a, b) => a - b);
    if (!values.length) return { ...options, title: { text: 'Choose a numeric field', left: 'center', top: 'middle' }, series: [] };
    return {
      ...options,
      tooltip: { trigger: 'item' },
      xAxis: { ...axis, type: 'category', data: [yColumn?.name ?? xColumn?.name ?? 'Values'] },
      yAxis: { ...axis, type: 'value' },
      series: [{
        type: 'boxplot',
        data: [[values[0], quartile(values, 0.25), quartile(values, 0.5), quartile(values, 0.75), values[values.length - 1]]],
        itemStyle: { color: config.color },
      }],
    };
  }

  if (config.type === 'radar') {
    const measures = dataset.columns.filter((column) => ['number', 'currency', 'percentage'].includes(column.type));
    const indicators = measures.map((column) => {
      const values = rows.map((row) => numberCell(row, column.id)).filter((value): value is number => value !== null);
      return { name: column.name, max: Math.max(1, ...values) * 1.2 };
    });
    const values = measures.map((column) => {
      const entries = rows.map((row) => numberCell(row, column.id)).filter((value): value is number => value !== null);
      return entries.length ? entries.reduce((sum, value) => sum + value, 0) / entries.length : 0;
    });
    return {
      ...options,
      tooltip: { trigger: 'item' },
      radar: { indicator: indicators, radius: '65%' },
      series: [{ type: 'radar', data: [{ value: values, name: 'Average' }], areaStyle: { opacity: 0.15 } }],
    };
  }

  if (config.type === 'heatmap') {
    const data = categoryData(dataset, config);
    const yCategories = config.groupFieldId ? data.groupNames : ['Records'];
    const values = data.labels.flatMap((label, xIndex) =>
      yCategories.map((group, yIndex) => {
        const bucket = config.groupFieldId
          ? data.categories.get(label)?.get(group)
          : data.categories.get(label)?.get('All');
        return [xIndex, yIndex, bucket ? aggregate(bucket.values, config.aggregation, bucket.count) : 0];
      }),
    );
    return {
      ...options,
      tooltip: { position: 'top' },
      grid: { left: 80, right: 30, top: 40, bottom: 70 },
      xAxis: { ...axis, type: 'category', data: data.labels, splitArea: { show: true } },
      yAxis: { ...axis, type: 'category', data: yCategories, splitArea: { show: true } },
      visualMap: { min: 0, max: Math.max(1, ...values.map((value) => value[2])), calculable: true, orient: 'horizontal', left: 'center', bottom: 8 },
      series: [{ type: 'heatmap', data: values, label: { show: config.showLabels } }],
    };
  }

  if (config.type === 'sankey') {
    const targetField = config.groupFieldId;
    if (!targetField) {
      return { ...options, title: { text: 'Choose a destination field for the flow', left: 'center', top: 'middle' }, series: [] };
    }
    const links = new Map<string, number>();
    const nodes = new Set<string>();
    rows.forEach((row) => {
      const source = cell(row, config.xFieldId);
      const target = cell(row, targetField);
      if (!source || !target) return;
      const key = `${source}\u0000${target}`;
      const amount = numberCell(row, config.yFieldId) ?? 1;
      links.set(key, (links.get(key) ?? 0) + amount);
      nodes.add(source);
      nodes.add(target);
    });
    return {
      ...options,
      tooltip: { trigger: 'item', triggerOn: 'mousemove' },
      series: [{
        type: 'sankey',
        data: [...nodes].map((name) => ({ name })),
        links: [...links.entries()].map(([key, value]) => {
          const [source, target] = key.split('\u0000');
          return { source, target, value };
        }),
        emphasis: { focus: 'adjacency' },
        lineStyle: { color: 'gradient', curveness: 0.5 },
      }],
    };
  }

  if (config.type === 'map') {
    const data = rows.flatMap((row, index) => {
      const longitude = numberCell(row, config.xFieldId);
      const latitude = numberCell(row, config.yFieldId);
      if (longitude === null || latitude === null || Math.abs(longitude) > 180 || Math.abs(latitude) > 90) return [];
      return [{
        name: cell(row, config.groupFieldId) || `Record ${index + 1}`,
        value: [longitude, latitude],
      }];
    });
    return {
      ...options,
      title: { text: 'Geographic points', left: 'center', top: 8, textStyle: { fontSize: 12, color: darkMode ? '#d1d5db' : '#64748b' } },
      tooltip: {
        trigger: 'item',
        formatter: (params: unknown) => {
          const data = tooltipData(params);
          return `${String(data[2] ?? '')}<br/>${String(data[0] ?? '')}°, ${String(data[1] ?? '')}°`;
        },
      },
      geo: {
        map: 'openmetric-world',
        roam: true,
        itemStyle: {
          areaColor: darkMode ? '#2b2b2b' : '#f1f5f9',
          borderColor: darkMode ? '#606060' : '#cbd5e1',
        },
        emphasis: { itemStyle: { areaColor: darkMode ? '#71313b' : '#fecdd3' } },
      },
      series: [{
        type: 'scatter',
        coordinateSystem: 'geo',
        data,
        symbolSize: 9,
        itemStyle: { color: config.color, opacity: 0.8 },
      }],
    };
  }

  const grouped = categoryData(dataset, config);
  const axes = {
    xAxis: {
      ...axis,
      type: 'category' as const,
      name: xColumn?.name,
      data: grouped.labels,
      axisLabel: {
        ...axis.axisLabel,
        rotate: grouped.labels.length > 10 ? 25 : 0,
        hideOverlap: true,
      },
    },
    yAxis: {
      ...axis,
      type: 'value' as const,
      name: config.aggregation === 'count' ? 'Records' : yColumn?.name,
    },
  };

  if (config.type === 'pie' || config.type === 'donut') {
    const data = grouped.labels.map((name) => ({
      name,
      value: grouped.seriesData.reduce((sum, series) => sum + Number(series.data[grouped.labels.indexOf(name)] ?? 0), 0),
    }));
    return {
      ...options,
      tooltip: { trigger: 'item', valueFormatter: (value: unknown) => Number(value).toLocaleString() },
      legend: { show: config.showLegend, bottom: 0 },
      series: [{
        name: config.name,
        type: 'pie',
        radius: config.type === 'donut' ? ['42%', '70%'] : '68%',
        center: ['50%', '48%'],
        data,
        label: { show: config.showLabels, formatter: '{b}: {d}%' },
        emphasis: { itemStyle: { shadowBlur: 12, shadowColor: 'rgba(15,23,42,.2)' } },
      }],
    };
  }

  if (config.type === 'treemap') {
    const series = grouped.labels.map((name, index) => ({
      name,
      value: grouped.seriesData.reduce((sum, group) => sum + Number(group.data[index] ?? 0), 0),
    }));
    return {
      ...options,
      tooltip: { formatter: '{b}: {c}' },
      series: [{ type: 'treemap', data: series, label: { show: config.showLabels } }],
    };
  }

  if (config.type === 'funnel') {
    const data = grouped.labels
      .map((name, index) => ({
        name,
        value: grouped.seriesData.reduce((sum, group) => sum + Number(group.data[index] ?? 0), 0),
      }))
      .sort((left, right) => right.value - left.value);
    return {
      ...options,
      series: [{
        type: 'funnel',
        left: '10%',
        width: '80%',
        data,
        label: { show: config.showLabels, position: 'inside' },
        itemStyle: { borderColor: '#fff', borderWidth: 2 },
      }],
    };
  }

  return {
    ...options,
    ...axes,
    dataZoom: grouped.labels.length > 18 ? [{ type: 'inside' }, { type: 'slider', height: 16, bottom: 2 }] : undefined,
    series: grouped.seriesData.map((series) => ({
      ...series,
      type: config.type === 'area' || config.type === 'line' ? 'line' : 'bar',
      label: { show: config.showLabels, position: 'top' },
      ...(config.type === 'area' ? { areaStyle: { opacity: 0.2 } } : {}),
    })),
  };
}

export function createVisualization(
  dataset: Dataset,
  overrides: Partial<Visualization> = {},
): Visualization {
  const xField = dataset.columns.find((column) => column.type === 'date' || column.type === 'category') ??
    dataset.columns[0];
  const yField = dataset.columns.find((column) => ['number', 'currency', 'percentage'].includes(column.type));
  return {
    id: createId(),
    name: 'New visualization',
    type: yField ? 'bar' : 'pie',
    xFieldId: xField?.id ?? '',
    yFieldId: yField?.id,
    aggregation: yField ? 'sum' : 'count',
    sort: 'none',
    showLegend: true,
    showLabels: false,
    color: palette[0],
    ...overrides,
  };
}
