import { createId, createTimestamp, type Dataset, type DatasetColumn, type FieldType } from './types';

export interface DatasetTemplate {
  slug: string;
  name: string;
  description: string;
  columns: Array<{ name: string; type: FieldType; unit?: string }>;
  sampleRows: Array<Array<string | number | boolean | null>>;
}

export const datasetTemplates: DatasetTemplate[] = [
  {
    slug: 'running-tracker',
    name: 'Running Tracker',
    description: 'Track runs, distance, time, pace, and how each workout felt.',
    columns: [
      { name: 'Date', type: 'date' },
      { name: 'Distance', type: 'number', unit: 'km' },
      { name: 'Duration', type: 'duration' },
      { name: 'Pace', type: 'duration', unit: 'min/km' },
      { name: 'Notes', type: 'text' },
    ],
    sampleRows: [
      ['2026-06-02', 5.2, '00:28:40', '5:31', 'Easy recovery'],
      ['2026-06-05', 7.4, '00:39:12', '5:18', 'Steady'],
      ['2026-06-09', 4.8, '00:25:17', '5:16', 'Short intervals'],
      ['2026-06-12', 10, '00:54:30', '5:27', 'Long run'],
      ['2026-06-16', 6.1, '00:31:42', '5:12', 'Felt strong'],
    ],
  },
  {
    slug: 'personal-budget',
    name: 'Personal Budget',
    description: 'Understand monthly income, expenses, and savings.',
    columns: [
      { name: 'Date', type: 'date' },
      { name: 'Category', type: 'category' },
      { name: 'Description', type: 'text' },
      { name: 'Amount', type: 'currency', unit: 'PHP' },
      { name: 'Type', type: 'category' },
    ],
    sampleRows: [
      ['2026-06-01', 'Income', 'Monthly salary', 52000, 'Income'],
      ['2026-06-02', 'Housing', 'Rent', 14000, 'Expense'],
      ['2026-06-04', 'Food', 'Groceries', 4200, 'Expense'],
      ['2026-06-11', 'Transport', 'Transit pass', 1800, 'Expense'],
      ['2026-06-18', 'Utilities', 'Electricity and internet', 2600, 'Expense'],
    ],
  },
  {
    slug: 'sales-tracker',
    name: 'Sales Tracker',
    description: 'Review product sales, order volume, and revenue over time.',
    columns: [
      { name: 'Date', type: 'date' },
      { name: 'Product', type: 'category' },
      { name: 'Quantity', type: 'number' },
      { name: 'Revenue', type: 'currency', unit: 'PHP' },
      { name: 'Channel', type: 'category' },
    ],
    sampleRows: [
      ['2026-06-01', 'Notebook', 12, 1800, 'Online'],
      ['2026-06-03', 'Desk lamp', 4, 3200, 'Retail'],
      ['2026-06-05', 'Notebook', 8, 1200, 'Retail'],
      ['2026-06-09', 'Bottle', 15, 2250, 'Online'],
      ['2026-06-12', 'Desk lamp', 6, 4800, 'Online'],
    ],
  },
  {
    slug: 'website-analytics',
    name: 'Website Analytics',
    description: 'Compare traffic and engagement across days and channels.',
    columns: [
      { name: 'Date', type: 'date' },
      { name: 'Channel', type: 'category' },
      { name: 'Visitors', type: 'number' },
      { name: 'Conversions', type: 'number' },
      { name: 'Conversion Rate', type: 'percentage' },
    ],
    sampleRows: [
      ['2026-06-01', 'Search', 1240, 42, 3.39],
      ['2026-06-02', 'Direct', 820, 31, 3.78],
      ['2026-06-03', 'Social', 640, 16, 2.5],
      ['2026-06-04', 'Search', 1380, 51, 3.7],
      ['2026-06-05', 'Email', 410, 23, 5.61],
    ],
  },
  {
    slug: 'student-grades',
    name: 'Student Grades',
    description: 'Review scores by student, subject, and assessment.',
    columns: [
      { name: 'Student', type: 'category' },
      { name: 'Subject', type: 'category' },
      { name: 'Assessment', type: 'text' },
      { name: 'Score', type: 'number', unit: '%' },
      { name: 'Date', type: 'date' },
    ],
    sampleRows: [
      ['Alex', 'Mathematics', 'Quiz 1', 88, '2026-06-03'],
      ['Jordan', 'Science', 'Lab report', 93, '2026-06-05'],
      ['Riley', 'Mathematics', 'Quiz 1', 76, '2026-06-03'],
      ['Morgan', 'English', 'Essay', 85, '2026-06-10'],
      ['Casey', 'Science', 'Lab report', 81, '2026-06-05'],
    ],
  },
  {
    slug: 'workout-tracker',
    name: 'Workout Tracker',
    description: 'Track exercises, training volume, and workout duration.',
    columns: [
      { name: 'Date', type: 'date' },
      { name: 'Exercise', type: 'category' },
      { name: 'Sets', type: 'number' },
      { name: 'Repetitions', type: 'number' },
      { name: 'Weight', type: 'number', unit: 'kg' },
      { name: 'Duration', type: 'duration' },
    ],
    sampleRows: [
      ['2026-06-02', 'Squat', 4, 8, 60, '00:42:00'],
      ['2026-06-04', 'Bench press', 4, 8, 40, '00:38:00'],
      ['2026-06-06', 'Deadlift', 3, 6, 80, '00:44:00'],
      ['2026-06-09', 'Squat', 4, 8, 62.5, '00:41:00'],
      ['2026-06-11', 'Bench press', 4, 8, 42.5, '00:39:00'],
    ],
  },
  {
    slug: 'habit-tracker',
    name: 'Habit Tracker',
    description: 'See how consistently you complete daily habits.',
    columns: [
      { name: 'Date', type: 'date' },
      { name: 'Habit', type: 'category' },
      { name: 'Completed', type: 'boolean' },
      { name: 'Minutes', type: 'number' },
      { name: 'Notes', type: 'text' },
    ],
    sampleRows: [
      ['2026-06-01', 'Read', true, 20, 'Before bed'],
      ['2026-06-01', 'Walk', true, 30, 'Lunch break'],
      ['2026-06-02', 'Read', true, 25, ''],
      ['2026-06-02', 'Walk', false, null, 'Rainy day'],
      ['2026-06-03', 'Read', true, 15, ''],
    ],
  },
  {
    slug: 'inventory-tracker',
    name: 'Inventory Tracker',
    description: 'Monitor stock levels, product value, and reorder needs.',
    columns: [
      { name: 'Product', type: 'category' },
      { name: 'SKU', type: 'text' },
      { name: 'Stock', type: 'number', unit: 'units' },
      { name: 'Unit Cost', type: 'currency', unit: 'PHP' },
      { name: 'Reorder Level', type: 'number', unit: 'units' },
    ],
    sampleRows: [
      ['Notebook', 'NB-001', 84, 45, 20],
      ['Desk lamp', 'DL-004', 12, 520, 15],
      ['Bottle', 'BT-013', 38, 95, 10],
      ['Pen set', 'PS-007', 8, 65, 12],
      ['Planner', 'PL-002', 26, 110, 10],
    ],
  },
  {
    slug: 'reading-tracker',
    name: 'Reading Tracker',
    description: 'Keep a record of books, reading progress, and ratings.',
    columns: [
      { name: 'Title', type: 'text' },
      { name: 'Author', type: 'text' },
      { name: 'Genre', type: 'category' },
      { name: 'Pages', type: 'number' },
      { name: 'Rating', type: 'number', unit: '/5' },
      { name: 'Finished', type: 'date' },
    ],
    sampleRows: [
      ['The Long Way Home', 'M. Santos', 'Fiction', 312, 4.5, '2026-05-12'],
      ['Small Habits', 'A. Reyes', 'Nonfiction', 248, 4, '2026-05-22'],
      ['Blue Horizon', 'J. Cruz', 'Mystery', 376, 4.25, '2026-06-01'],
      ['A Quiet Planet', 'L. Garcia', 'Science', 291, 5, '2026-06-08'],
      ['The Next Chapter', 'R. Lim', 'Fiction', 334, 3.75, null],
    ],
  },
  {
    slug: 'project-tracker',
    name: 'Project Tracker',
    description: 'Track project tasks, ownership, status, and effort.',
    columns: [
      { name: 'Task', type: 'text' },
      { name: 'Owner', type: 'category' },
      { name: 'Status', type: 'category' },
      { name: 'Due Date', type: 'date' },
      { name: 'Estimated Hours', type: 'number', unit: 'hours' },
      { name: 'Complete', type: 'percentage' },
    ],
    sampleRows: [
      ['Plan research', 'Alex', 'Done', '2026-06-04', 6, 100],
      ['Build prototype', 'Morgan', 'In progress', '2026-06-18', 18, 65],
      ['Review content', 'Jordan', 'In progress', '2026-06-20', 8, 40],
      ['Run usability test', 'Riley', 'Not started', '2026-06-24', 5, 0],
      ['Prepare release', 'Casey', 'Not started', '2026-06-28', 7, 0],
    ],
  },
];

export const sampleDatasets = datasetTemplates.slice(0, 6);

export function createDatasetFromTemplate(template: DatasetTemplate): Dataset {
  const columns: DatasetColumn[] = template.columns.map((column, index) => ({
    ...column,
    id: `${column.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'field'}-${index + 1}`,
  }));
  const now = createTimestamp();
  const rows = template.sampleRows.map((values) => {
    const row: Dataset['rows'][number] = {};
    columns.forEach((column, index) => {
      row[column.id] = values[index] ?? null;
    });
    return row;
  });
  return {
    id: createId(),
    name: template.name,
    description: template.description,
    columns,
    rows,
    createdAt: now,
    updatedAt: now,
  };
}
