'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createBlankDataset, downloadBlob, serializeDatasetCsv } from '@/lib/intelligence/data';
import { useIntelligenceStore } from '@/lib/intelligence/store';
import { createTimestamp } from '@/lib/intelligence/types';
import { correlation, formatNumber, linearRegression } from '@/lib/intelligence/analytics';
import { Button, ErrorNotice, LinkButton, PageHeader, Panel, StatCard } from './ui';

function appPath(path: string): string {
  return `/intelligence${path ? `/${path}` : ''}`;
}

function NumberResult({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0 rounded-lg bg-gray-50 px-3 py-3"><p className="break-words text-xs text-gray-500">{label}</p><p className="mt-1 break-words text-lg font-semibold text-gray-900">{value}</p></div>;
}

export function PercentageCalculatorPage() {
  const [part, setPart] = useState('25');
  const [whole, setWhole] = useState('200');
  const [original, setOriginal] = useState('100');
  const [current, setCurrent] = useState('125');
  const [revenue, setRevenue] = useState('1000');
  const [cost, setCost] = useState('650');
  const p = Number(part);
  const w = Number(whole);
  const start = Number(original);
  const end = Number(current);
  const income = Number(revenue);
  const expense = Number(cost);
  const percentOf = Number.isFinite(p) && Number.isFinite(w) ? (p / 100) * w : null;
  const change = Number.isFinite(start) && Number.isFinite(end) && start !== 0
    ? ((end - start) / Math.abs(start)) * 100
    : null;
  const margin = Number.isFinite(income) && Number.isFinite(expense) && income !== 0
    ? ((income - expense) / income) * 100
    : null;

  return (
    <>
      <PageHeader eyebrow="Data tools" title="Percentage calculator" subtitle="Calculate a percentage of a value, compare percentage change, and estimate profit margin." actions={<LinkButton href={appPath('tools')} variant="secondary">All tools</LinkButton>} />
      <div className="grid gap-5 xl:grid-cols-3">
        <Panel title="Percentage of a value">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-sm text-gray-600">Percent<input type="number" value={part} onChange={(event) => setPart(event.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-gray-300 px-3 text-gray-900" /></label>
            <label className="text-sm text-gray-600">Value<input type="number" value={whole} onChange={(event) => setWhole(event.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-gray-300 px-3 text-gray-900" /></label>
          </div>
          <div className="mt-4"><NumberResult label={`${p || 0}% of ${w || 0}`} value={percentOf === null ? '—' : formatNumber(percentOf, 4)} /></div>
        </Panel>
        <Panel title="Percentage change">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-sm text-gray-600">Starting value<input type="number" value={original} onChange={(event) => setOriginal(event.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-gray-300 px-3 text-gray-900" /></label>
            <label className="text-sm text-gray-600">Ending value<input type="number" value={current} onChange={(event) => setCurrent(event.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-gray-300 px-3 text-gray-900" /></label>
          </div>
          <div className="mt-4"><NumberResult label="Change" value={change === null ? 'Cannot calculate from zero' : `${change > 0 ? '+' : ''}${formatNumber(change, 2)}%`} /></div>
        </Panel>
        <Panel title="Profit margin">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-sm text-gray-600">Revenue<input type="number" value={revenue} onChange={(event) => setRevenue(event.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-gray-300 px-3 text-gray-900" /></label>
            <label className="text-sm text-gray-600">Cost<input type="number" value={cost} onChange={(event) => setCost(event.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-gray-300 px-3 text-gray-900" /></label>
          </div>
          <div className="mt-4"><NumberResult label="Margin" value={margin === null ? 'Cannot calculate from zero revenue' : `${formatNumber(margin, 2)}%`} /></div>
        </Panel>
      </div>
    </>
  );
}

function parseNumericList(text: string): { values: number[]; invalid: string[] } {
  const tokens = text.split(/[\s,;]+/).map((item) => item.trim()).filter(Boolean);
  const values: number[] = [];
  const invalid: string[] = [];
  tokens.forEach((token) => {
    const value = Number(token);
    if (Number.isFinite(value)) values.push(value);
    else invalid.push(token);
  });
  return { values, invalid };
}

function simpleStatistics(values: number[]) {
  const sorted = [...values].sort((left, right) => left - right);
  const mean = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  const median = sorted.length
    ? sorted.length % 2
      ? sorted[Math.floor(sorted.length / 2)]
      : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
    : null;
  const counts = new Map<number, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  const highestFrequency = Math.max(0, ...counts.values());
  const mode = highestFrequency > 1
    ? [...counts.entries()].filter(([, count]) => count === highestFrequency).map(([value]) => value)
    : [];
  const variance = mean === null || values.length < 2
    ? null
    : values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1);
  const quantile = (fraction: number) => {
    if (!sorted.length) return null;
    const index = (sorted.length - 1) * fraction;
    const low = Math.floor(index);
    const high = Math.ceil(index);
    return sorted[low] + (sorted[high] - sorted[low]) * (index - low);
  };
  return { sorted, mean, median, mode, variance, q1: quantile(0.25), q3: quantile(0.75) };
}

export function StatisticalCalculatorPage() {
  const [first, setFirst] = useState('12, 15, 18, 18, 22, 27, 31');
  const [second, setSecond] = useState('8, 11, 13, 15, 17, 19, 21');
  const firstList = useMemo(() => parseNumericList(first), [first]);
  const secondList = useMemo(() => parseNumericList(second), [second]);
  const stats = useMemo(() => simpleStatistics(firstList.values), [firstList.values]);
  const pairs = useMemo(
    () => firstList.values.slice(0, Math.min(firstList.values.length, secondList.values.length))
      .map((value, index): [number | null, number | null] => [value, secondList.values[index]]),
    [firstList.values, secondList.values],
  );
  const relation = correlation(pairs);
  const regression = linearRegression(pairs);
  const errors = [...firstList.invalid, ...secondList.invalid];

  return (
    <>
      <PageHeader eyebrow="Data tools" title="Statistical calculator" subtitle="Calculate descriptive statistics, Pearson correlation, covariance, and least-squares linear regression for numeric data." actions={<LinkButton href={appPath('tools')} variant="secondary">All tools</LinkButton>} />
      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Enter numeric values" description="Separate values with commas, spaces, or line breaks. Invalid entries are reported rather than silently ignored.">
          <label className="block text-sm font-medium text-gray-700">Series A<textarea value={first} onChange={(event) => setFirst(event.target.value)} rows={5} className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 font-mono text-sm" /></label>
          <label className="mt-4 block text-sm font-medium text-gray-700">Series B<textarea value={second} onChange={(event) => setSecond(event.target.value)} rows={5} className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 font-mono text-sm" /></label>
          <p className="mt-2 text-xs text-gray-500">Correlation and regression pair values by position up to the shorter series length.</p>
          {!!errors.length && <div className="mt-3"><ErrorNotice>These values are not numeric: {errors.slice(0, 8).join(', ')}{errors.length > 8 ? ', …' : ''}</ErrorNotice></div>}
        </Panel>
        <Panel title="Descriptive statistics">
          {firstList.values.length && !errors.length ? (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <NumberResult label="Count" value={firstList.values.length.toLocaleString()} />
                <NumberResult label="Mean" value={formatNumber(stats.mean)} />
                <NumberResult label="Median" value={formatNumber(stats.median)} />
                <NumberResult label="Mode" value={stats.mode.length ? stats.mode.map((value) => formatNumber(value)).join(', ') : 'No repeated value'} />
                <NumberResult label="Variance (sample)" value={formatNumber(stats.variance)} />
                <NumberResult label="Standard deviation (sample)" value={formatNumber(stats.variance === null ? null : Math.sqrt(stats.variance))} />
                <NumberResult label="Minimum" value={formatNumber(stats.sorted[0])} />
                <NumberResult label="Maximum" value={formatNumber(stats.sorted[stats.sorted.length - 1])} />
                <NumberResult label="25th percentile" value={formatNumber(stats.q1)} />
                <NumberResult label="75th percentile" value={formatNumber(stats.q3)} />
              </div>
              <div className="mt-5 border-t border-gray-100 pt-4">
                <h3 className="text-sm font-semibold text-gray-900">Series relationship</h3>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <NumberResult label="Paired values" value={relation.count.toLocaleString()} />
                  <NumberResult label="Correlation" value={formatNumber(relation.correlation, 4)} />
                  <NumberResult label="Covariance" value={formatNumber(relation.covariance, 4)} />
                  <NumberResult label="Regression slope" value={formatNumber(regression?.slope ?? null, 4)} />
                  <NumberResult label="Regression intercept" value={formatNumber(regression?.intercept ?? null, 4)} />
                  <NumberResult label="R squared" value={formatNumber(regression?.rSquared ?? null, 4)} />
                </div>
              </div>
            </>
          ) : <p className="text-sm text-gray-500">Enter at least one valid number in Series A.</p>}
        </Panel>
      </div>
    </>
  );
}

type UnitGroup = 'distance' | 'mass' | 'volume' | 'time' | 'temperature';
const unitChoices: Record<UnitGroup, Array<{ id: string; label: string }>> = {
  distance: [{ id: 'm', label: 'Meters' }, { id: 'km', label: 'Kilometers' }, { id: 'mi', label: 'Miles' }, { id: 'ft', label: 'Feet' }],
  mass: [{ id: 'g', label: 'Grams' }, { id: 'kg', label: 'Kilograms' }, { id: 'lb', label: 'Pounds' }, { id: 'oz', label: 'Ounces' }],
  volume: [{ id: 'ml', label: 'Milliliters' }, { id: 'l', label: 'Liters' }, { id: 'gal', label: 'US gallons' }],
  time: [{ id: 's', label: 'Seconds' }, { id: 'min', label: 'Minutes' }, { id: 'h', label: 'Hours' }, { id: 'day', label: 'Days' }],
  temperature: [{ id: 'c', label: 'Celsius' }, { id: 'f', label: 'Fahrenheit' }, { id: 'k', label: 'Kelvin' }],
};
const baseFactors: Record<Exclude<UnitGroup, 'temperature'>, Record<string, number>> = {
  distance: { m: 1, km: 1000, mi: 1609.344, ft: 0.3048 },
  mass: { g: 1, kg: 1000, lb: 453.59237, oz: 28.349523125 },
  volume: { ml: 1, l: 1000, gal: 3785.411784 },
  time: { s: 1, min: 60, h: 3600, day: 86400 },
};

function convertUnit(value: number, group: UnitGroup, from: string, to: string): number {
  if (group === 'temperature') {
    const celsius = from === 'c' ? value : from === 'f' ? (value - 32) * 5 / 9 : value - 273.15;
    return to === 'c' ? celsius : to === 'f' ? celsius * 9 / 5 + 32 : celsius + 273.15;
  }
  const factors = baseFactors[group];
  return value * factors[from] / factors[to];
}

export function UnitConverterPage() {
  const [group, setGroup] = useState<UnitGroup>('distance');
  const [value, setValue] = useState('1');
  const [from, setFrom] = useState('km');
  const [to, setTo] = useState('mi');
  const result = Number(value);
  const groups = Object.keys(unitChoices) as UnitGroup[];

  function changeGroup(next: UnitGroup) {
    setGroup(next);
    setFrom(unitChoices[next][0].id);
    setTo(unitChoices[next][1]?.id ?? unitChoices[next][0].id);
  }

  return (
    <>
      <PageHeader eyebrow="Data tools" title="Unit converter" subtitle="Convert common distance, mass, volume, time, and temperature units." actions={<LinkButton href={appPath('tools')} variant="secondary">All tools</LinkButton>} />
      <div className="max-w-3xl">
        <Panel title="Convert units">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-gray-700">Measurement
              <select value={group} onChange={(event) => {
                const next = groups.find((item) => item === event.target.value);
                if (next) changeGroup(next);
              }} className="mt-1.5 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3">
                {groups.map((item) => <option key={item} value={item}>{item[0].toUpperCase() + item.slice(1)}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium text-gray-700">Value
              <input type="number" value={value} onChange={(event) => setValue(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-lg border border-gray-300 px-3" />
            </label>
            <label className="text-sm font-medium text-gray-700">From
              <select value={from} onChange={(event) => setFrom(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3">
                {unitChoices[group].map((unit) => <option key={unit.id} value={unit.id}>{unit.label}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium text-gray-700">To
              <select value={to} onChange={(event) => setTo(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3">
                {unitChoices[group].map((unit) => <option key={unit.id} value={unit.id}>{unit.label}</option>)}
              </select>
            </label>
          </div>
          <div className="mt-5 rounded-xl bg-rose-50 p-5">
            <p className="text-sm text-rose-700">Converted value</p>
            <p className="mt-1 break-words text-2xl font-bold text-rose-950 sm:text-3xl">{Number.isFinite(result) ? formatNumber(convertUnit(result, group, from, to), 8) : '—'}</p>
            <p className="mt-1 text-sm text-rose-800">{unitChoices[group].find((unit) => unit.id === from)?.label} → {unitChoices[group].find((unit) => unit.id === to)?.label}</p>
          </div>
        </Panel>
      </div>
    </>
  );
}

function parseTime(value: string): number | null {
  const match = value.trim().match(/^(?:(\d{1,3}):)?([0-5]?\d):([0-5]?\d)$/);
  if (!match) return null;
  return Number(match[1] ?? 0) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

function formatPace(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '—';
  const rounded = Math.round(seconds);
  return `${Math.floor(rounded / 60)}:${String(rounded % 60).padStart(2, '0')}`;
}

export function PaceCalculatorPage() {
  const [distance, setDistance] = useState('5');
  const [unit, setUnit] = useState<'km' | 'mi'>('km');
  const [duration, setDuration] = useState('00:30:00');
  const [target, setTarget] = useState('10');
  const distanceValue = Number(distance);
  const targetValue = Number(target);
  const totalSeconds = parseTime(duration);
  const distanceKm = distanceValue * (unit === 'mi' ? 1.609344 : 1);
  const secondsPerKm = totalSeconds !== null && distanceKm > 0 ? totalSeconds / distanceKm : null;
  const projectedSeconds = secondsPerKm !== null && targetValue > 0
    ? secondsPerKm * targetValue * (unit === 'mi' ? 1.609344 : 1)
    : null;
  const projectedTime = projectedSeconds === null ? null : Math.round(projectedSeconds);

  return (
    <>
      <PageHeader eyebrow="Data tools" title="Running pace calculator" subtitle="Calculate pace per kilometer and mile, plus an estimated finish time for another distance." actions={<LinkButton href={appPath('tools')} variant="secondary">All tools</LinkButton>} />
      <div className="max-w-3xl">
        <Panel title="Run details">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-gray-700">Distance
              <div className="mt-1.5 flex">
                <input type="number" min="0.01" step="any" value={distance} onChange={(event) => setDistance(event.target.value)} className="min-h-11 min-w-0 flex-1 rounded-l-lg border border-gray-300 px-3" />
                <select value={unit} onChange={(event) => setUnit(event.target.value === 'mi' ? 'mi' : 'km')} className="min-h-11 rounded-r-lg border border-l-0 border-gray-300 bg-white px-3"><option value="km">km</option><option value="mi">mi</option></select>
              </div>
            </label>
            <label className="text-sm font-medium text-gray-700">Duration (HH:MM:SS)
              <input value={duration} onChange={(event) => setDuration(event.target.value)} placeholder="00:30:00" className="mt-1.5 min-h-11 w-full rounded-lg border border-gray-300 px-3" />
            </label>
            <label className="text-sm font-medium text-gray-700">Project finish for
              <div className="mt-1.5 flex">
                <input type="number" min="0.01" step="any" value={target} onChange={(event) => setTarget(event.target.value)} className="min-h-11 min-w-0 flex-1 rounded-l-lg border border-gray-300 px-3" />
                <span className="inline-flex items-center rounded-r-lg border border-l-0 border-gray-300 bg-gray-50 px-3 text-sm text-gray-600">{unit}</span>
              </div>
            </label>
          </div>
          {totalSeconds === null && <div className="mt-3"><ErrorNotice>Enter time as MM:SS or HH:MM:SS, with minutes and seconds from 00 to 59.</ErrorNotice></div>}
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <NumberResult label="Pace per kilometer" value={secondsPerKm === null ? '—' : `${formatPace(secondsPerKm)} /km`} />
            <NumberResult label="Pace per mile" value={secondsPerKm === null ? '—' : `${formatPace(secondsPerKm * 1.609344)} /mi`} />
            <NumberResult label={`Estimated ${target || 0} ${unit} finish`} value={projectedTime === null ? '—' : `${Math.floor(projectedTime / 3600)}:${String(Math.floor(projectedTime % 3600 / 60)).padStart(2, '0')}:${String(projectedTime % 60).padStart(2, '0')}`} />
          </div>
        </Panel>
      </div>
    </>
  );
}

function DateDifferenceTool() {
  const [start, setStart] = useState('2026-01-01');
  const [end, setEnd] = useState('2026-12-31');
  const days = Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000);
  return (
    <Panel title="Date difference">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm text-gray-600">Start date<input type="date" value={start} onChange={(event) => setStart(event.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-gray-300 px-2 text-gray-900" /></label>
        <label className="text-sm text-gray-600">End date<input type="date" value={end} onChange={(event) => setEnd(event.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-gray-300 px-2 text-gray-900" /></label>
      </div>
      <div className="mt-3"><NumberResult label="Difference" value={Number.isFinite(days) ? `${Math.abs(days).toLocaleString()} days${days < 0 ? ' (end is earlier)' : ''}` : 'Choose both dates'} /></div>
    </Panel>
  );
}

function GrowthTool() {
  const [previous, setPrevious] = useState('100');
  const [current, setCurrent] = useState('125');
  const oldValue = Number(previous);
  const newValue = Number(current);
  const growth = oldValue === 0 ? null : ((newValue - oldValue) / Math.abs(oldValue)) * 100;
  return (
    <Panel title="Percentage growth">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm text-gray-600">Previous value<input type="number" value={previous} onChange={(event) => setPrevious(event.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-gray-300 px-3 text-gray-900" /></label>
        <label className="text-sm text-gray-600">Current value<input type="number" value={current} onChange={(event) => setCurrent(event.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-gray-300 px-3 text-gray-900" /></label>
      </div>
      <div className="mt-3"><NumberResult label="Growth" value={growth === null || !Number.isFinite(growth) ? 'Cannot calculate from zero' : `${growth > 0 ? '+' : ''}${formatNumber(growth, 2)}%`} /></div>
    </Panel>
  );
}

function BudgetAnalyzerTool() {
  const [income, setIncome] = useState('45000');
  const [expenses, setExpenses] = useState('12000, 5000, 2800, 1500');
  const values = expenses.split(/[\s,;]+/).filter(Boolean).map(Number);
  const valid = values.every(Number.isFinite) && Number.isFinite(Number(income));
  const total = valid ? values.reduce((sum, value) => sum + value, 0) : 0;
  const monthlyIncome = Number(income);
  const savings = monthlyIncome - total;
  return (
    <Panel title="Budget analyzer" description="A simple local calculation from one income figure and a list of expenses.">
      <label className="block text-sm text-gray-600">Monthly income<input type="number" value={income} onChange={(event) => setIncome(event.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-gray-300 px-3 text-gray-900" /></label>
      <label className="mt-3 block text-sm text-gray-600">Expense amounts<textarea value={expenses} onChange={(event) => setExpenses(event.target.value)} rows={3} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900" /><span className="mt-1 block text-xs">Separate numbers with commas or line breaks.</span></label>
      {!valid && <div className="mt-3"><ErrorNotice>Enter only finite numeric values for income and expenses.</ErrorNotice></div>}
      <div className="mt-3 grid grid-cols-2 gap-3"><NumberResult label="Total expenses" value={valid ? formatNumber(total, 2) : '—'} /><NumberResult label="Remaining" value={valid ? formatNumber(savings, 2) : '—'} /><NumberResult label="Expense share" value={valid && monthlyIncome !== 0 ? `${formatNumber(total / monthlyIncome * 100, 2)}%` : '—'} /><NumberResult label="Expense count" value={valid ? values.length.toLocaleString() : '—'} /></div>
    </Panel>
  );
}

function DataTableGeneratorTool() {
  const [name, setName] = useState('Generated table');
  const [fields, setFields] = useState('Field 1, Field 2, Field 3');
  const [rows, setRows] = useState('10');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const saveDataset = useIntelligenceStore((state) => state.saveDataset);
  const router = useRouter();
  const columnNames = fields.split(/[\n,]/).map((item) => item.trim()).filter(Boolean);
  const count = Math.max(0, Math.min(10000, Math.floor(Number(rows) || 0)));
  const generated = useMemo(() => {
    const dataset = createBlankDataset(name, columnNames);
    dataset.columns = dataset.columns.map((column) => ({ ...column, type: 'text' }));
    dataset.rows = Array.from({ length: count }, () => Object.fromEntries(dataset.columns.map((column) => [column.id, null])));
    return dataset;
  }, [name, fields, count]);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const dataset = await saveDataset({ ...generated, createdAt: createTimestamp(), updatedAt: createTimestamp() });
      router.push(appPath(`datasets/${dataset.id}/explorer`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The generated table could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Data table generator" description="Create a blank dataset with named fields and a chosen number of empty records.">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm text-gray-600">Dataset name<input value={name} onChange={(event) => setName(event.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-gray-300 px-3 text-gray-900" /></label>
        <label className="text-sm text-gray-600">Fields<textarea value={fields} onChange={(event) => setFields(event.target.value)} rows={2} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900" /></label>
        <label className="text-sm text-gray-600">Rows (up to 10,000)<input type="number" min="0" max="10000" value={rows} onChange={(event) => setRows(event.target.value)} className="mt-1 min-h-10 w-full rounded-lg border border-gray-300 px-3 text-gray-900" /></label>
      </div>
      <div className="mt-3 overflow-x-auto rounded-lg border border-gray-200">
        <table className="min-w-full text-left text-xs">
          <thead><tr>{columnNames.map((field) => <th key={field} className="border-b border-gray-200 bg-gray-50 px-3 py-2 font-semibold">{field}</th>)}</tr></thead>
          <tbody>{Array.from({ length: Math.min(3, count) }, (_, index) => <tr key={index}>{columnNames.map((field) => <td key={field} className="border-b border-gray-100 px-3 py-2 text-gray-400">Empty</td>)}</tr>)}</tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-gray-500">Previewing {Math.min(3, count)} of {count.toLocaleString()} generated records.</p>
      {error && <div className="mt-3"><ErrorNotice>{error}</ErrorNotice></div>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={() => void save()} disabled={busy || !columnNames.length || !name.trim()} className="w-full sm:w-auto">{busy ? 'Saving…' : 'Save as dataset'}</Button>
        <Button variant="secondary" onClick={() => downloadBlob(`${name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'table'}.csv`, new Blob([serializeDatasetCsv(generated)], { type: 'text/csv;charset=utf-8' }))} className="w-full sm:w-auto">Download blank CSV</Button>
      </div>
    </Panel>
  );
}

const toolCards = [
  { name: 'Percentage calculator', description: 'Percentage of a value, percentage change, and profit margin.', href: 'tools/percentage-calculator' },
  { name: 'Statistical calculator', description: 'Average, standard deviation, correlation, regression, and more.', href: 'tools/statistical-calculator' },
  { name: 'Unit converter', description: 'Convert distance, mass, volume, time, and temperature.', href: 'tools/unit-converter' },
  { name: 'Running pace calculator', description: 'Calculate pace and estimated finish times.', href: 'tools/pace-calculator' },
];

export function ToolsPage() {
  return (
    <>
      <PageHeader eyebrow="Data tools" title="Useful calculators, no dataset required" subtitle="Each calculator works independently in your browser. Open a focused calculator or use the additional tools below." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {toolCards.map((tool) => <Link key={tool.href} href={appPath(tool.href)} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-rose-200 hover:shadow-md"><h2 className="font-semibold text-gray-900">{tool.name}</h2><p className="mt-2 text-sm leading-6 text-gray-500">{tool.description}</p><span className="mt-4 inline-block text-sm font-semibold text-rose-700">Open calculator →</span></Link>)}
      </div>
      <div className="mt-6 grid gap-5 xl:grid-cols-2">
        <DateDifferenceTool />
        <GrowthTool />
        <BudgetAnalyzerTool />
        <DataTableGeneratorTool />
      </div>
    </>
  );
}
