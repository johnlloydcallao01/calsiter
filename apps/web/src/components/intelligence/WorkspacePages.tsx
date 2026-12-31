'use client';

import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { datasetTemplates, sampleDatasets } from '@/lib/intelligence/templates';
import { useIntelligenceStore } from '@/lib/intelligence/store';
import { createId, createTimestamp, displayCellValue, type Dataset, type Project, type Report, type ReportSection } from '@/lib/intelligence/types';
import { downloadBlob } from '@/lib/intelligence/data';
import { downloadReportPdf } from '@/lib/intelligence/reportPdf';
import { Button, EmptyState, ErrorNotice, LinkButton, LocalDataNotice, PageHeader, Panel, StatCard, formatDate } from './ui';
import { CreateFromTemplate } from './DatasetManagement';

function appPath(path: string): string {
  return `/intelligence${path ? `/${path}` : ''}`;
}

export function IntelligenceHomePage() {
  const datasets = useIntelligenceStore((state) => state.datasets);
  const projects = useIntelligenceStore((state) => state.projects);
  const latest = useMemo(
    () => [...datasets].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)).slice(0, 4),
    [datasets],
  );

  return (
    <div className="space-y-4">
      <section className="relative isolate flex min-h-36 items-center overflow-hidden rounded-2xl bg-gradient-to-r from-[#111111] via-[#111111] to-[#be123c] px-[10px] py-5 text-white shadow-sm sm:min-h-44 sm:py-6 lg:min-h-52 lg:py-8">
        <Image
          src="/digital-marketing-banner.svg"
          alt=""
          fill
          priority
          unoptimized
          sizes="100vw"
          className="-z-10 object-contain object-right opacity-80 sm:opacity-100"
        />
        <div className="min-w-0 max-w-full sm:max-w-[55%] lg:max-w-[22rem]">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-200 sm:text-sm">OpenMetric · browser analytics</p>
          <h1 className="mt-2 break-words text-2xl font-bold leading-tight sm:text-2xl lg:text-3xl">Your data. Your insights. Your decisions.</h1>
          <p className="mt-2 hidden text-sm text-gray-200 sm:block">
            Bring any structured data into one private workspace. Explore patterns, build charts, and export useful results — no account or industry selection required.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-start">
            <LinkButton href={appPath('import')} className="w-full sm:w-auto">Import data</LinkButton>
            <LinkButton href={appPath('datasets/new')} variant="inverse" className="w-full sm:w-auto">Create dataset</LinkButton>
            <LinkButton href={appPath('explore')} variant="inverse" className="col-span-2 w-full sm:col-span-1 sm:w-auto">Explore sample data</LinkButton>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Your datasets" value={datasets.length} detail="Saved on this device" />
        <StatCard label="Your projects" value={projects.length} detail="Organize related work" />
        <StatCard label="Ready-to-use templates" value={datasetTemplates.length} detail="Customizable starting points" />
      </div>

      <section>
        <div className="mb-4 flex flex-col items-start gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-gray-950">Start with a workflow</h2>
            <p className="mt-1 text-sm text-gray-500">Import, organize, analyze, discover, and export.</p>
          </div>
          <Link href={appPath('tools')} className="shrink-0 text-sm font-semibold text-rose-700 hover:underline">Explore tools</Link>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {[
            { step: '01', title: 'Bring in your data', text: 'Upload CSV, Excel, JSON, paste a table, or start from scratch.', href: appPath('import') },
            { step: '02', title: 'Explore and analyze', text: 'Search, edit, clean, profile, and visualize your records.', href: appPath('datasets') },
            { step: '03', title: 'Keep or share results', text: 'Save work locally, export datasets, and generate PDF reports.', href: appPath('reports') },
          ].map((item) => (
            <Link key={item.step} href={item.href} className="group rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-rose-200 hover:shadow-md">
              <span className="text-xs font-semibold tracking-wide text-rose-600">{item.step}</span>
              <h3 className="mt-3 text-sm font-semibold text-gray-900 group-hover:text-rose-700">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-gray-500">{item.text}</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex flex-col items-start gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-gray-950">Recently updated</h2>
            <p className="mt-1 text-sm text-gray-500">Pick up where you left off.</p>
          </div>
          <Link href={appPath('datasets')} className="shrink-0 text-sm font-semibold text-rose-700 hover:underline">All datasets</Link>
        </div>
        {latest.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {latest.map((dataset) => (
              <Link key={dataset.id} href={appPath(`datasets/${dataset.id}/analytics`)} className="min-w-0 rounded-xl border border-gray-200 bg-white p-5 shadow-sm hover:border-rose-200">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 title={dataset.name} className="truncate font-semibold text-gray-900">{dataset.name}</h3>
                    <p className="mt-1 line-clamp-1 text-sm text-gray-500">{dataset.description || 'No description added.'}</p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">{dataset.rows.length.toLocaleString()} rows</span>
                </div>
                <p className="mt-4 text-xs text-gray-500">{dataset.columns.length} fields · Updated {formatDate(dataset.updatedAt)}</p>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            title="Create your first dataset"
            description="Try a template or import your own data. You can change fields and categories at any time."
            action={<LinkButton href={appPath('templates')}>Browse templates</LinkButton>}
          />
        )}
      </section>
    </div>
  );
}

function TemplateCard({ slug, name, description }: { slug: string; name: string; description: string }) {
  return (
    <article className="flex flex-col rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-rose-600">Template</p>
      <h2 className="mt-2 text-base font-semibold text-gray-900">{name}</h2>
      <p className="mt-2 flex-1 text-sm leading-6 text-gray-500">{description}</p>
      <Link href={appPath(`templates/${slug}`)} className="mt-4 text-sm font-semibold text-rose-700 hover:underline">Preview template</Link>
    </article>
  );
}

export function TemplatesPage() {
  return (
    <>
      <PageHeader eyebrow="Templates" title="Start with a template" subtitle="Use a ready-made structure, then customize every field and record. Templates are optional; OpenMetric never requires an industry or category." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {datasetTemplates.map((template) => <TemplateCard key={template.slug} {...template} />)}
      </div>
    </>
  );
}

export function TemplateDetailPage({ slug }: { slug: string }) {
  const template = datasetTemplates.find((item) => item.slug === slug);
  if (!template) {
    return <EmptyState title="Template not found" description="Choose one of the available templates, or create a dataset from your own data." action={<LinkButton href={appPath('templates')}>Browse templates</LinkButton>} />;
  }
  return (
    <>
      <PageHeader eyebrow="Template library" title={template.name} subtitle={template.description} actions={<LinkButton href={appPath('templates')} variant="secondary">All templates</LinkButton>} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,0.7fr)]">
        <Panel title="Included fields" description={`${template.sampleRows.length} synthetic preview records`}>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead><tr className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-500">{template.columns.map((column) => <th key={column.name} className="px-3 py-2 font-semibold">{column.name}<span className="mt-1 block font-normal normal-case">{column.type}{column.unit ? ` · ${column.unit}` : ''}</span></th>)}</tr></thead>
              <tbody>{template.sampleRows.map((row, index) => <tr key={index} className="border-b border-gray-100 last:border-0">{row.map((value, fieldIndex) => <td key={fieldIndex} className="px-3 py-2 text-gray-700">{value === null ? '—' : String(value)}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Make it yours" description="A fresh local copy is created. You can rename or change every field afterwards.">
          <CreateFromTemplate template={template} />
        </Panel>
      </div>
    </>
  );
}

export function ExploreSamplesPage() {
  return (
    <>
      <PageHeader eyebrow="Explore datasets" title="Try OpenMetric with synthetic data" subtitle="Explore sample datasets immediately. These examples contain fictional records and are only saved when you choose to create your own copy." actions={<LinkButton href={appPath('templates')} variant="secondary">Browse templates</LinkButton>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {sampleDatasets.map((template) => (
          <article key={template.slug} className="flex flex-col rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Synthetic sample</p>
            <h2 className="mt-2 text-base font-semibold text-gray-900">{template.name}</h2>
            <p className="mt-2 flex-1 text-sm leading-6 text-gray-500">{template.description}</p>
            <p className="mt-3 text-xs text-gray-500">{template.sampleRows.length} example records · {template.columns.length} fields</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={appPath(`templates/${template.slug}`)} className="inline-flex min-h-9 items-center rounded-lg border border-gray-200 px-3 text-xs font-semibold text-gray-700 hover:bg-gray-50">Preview</Link>
              <CreateFromTemplate template={template} />
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

function ProjectForm({ project }: { project?: Project }) {
  const createProject = useIntelligenceStore((state) => state.createProject);
  const saveProject = useIntelligenceStore((state) => state.saveProject);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name') ?? '');
    const description = String(form.get('description') ?? '');
    setBusy(true);
    setError(null);
    try {
      const saved = project
        ? await saveProject({ ...project, name, description })
        : await createProject(name, description);
      if (!project) router.push(appPath(`projects/${saved.id}`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The project could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-3">
      <div>
        <label htmlFor={project ? 'project-edit-name' : 'project-name'} className="mb-1 block text-sm font-medium text-gray-700">Project name</label>
        <input id={project ? 'project-edit-name' : 'project-name'} name="name" required defaultValue={project?.name} placeholder="e.g. Q3 research" className="min-h-10 w-full rounded-lg border border-gray-300 px-3 text-sm" />
      </div>
      <div>
        <label htmlFor={project ? 'project-edit-description' : 'project-description'} className="mb-1 block text-sm font-medium text-gray-700">Description</label>
        <textarea id={project ? 'project-edit-description' : 'project-description'} name="description" rows={3} defaultValue={project?.description} placeholder="What is this project about?" className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
      </div>
      {error && <ErrorNotice>{error}</ErrorNotice>}
      <Button type="submit" disabled={busy}>{busy ? 'Saving…' : project ? 'Save project' : 'Create project'}</Button>
    </form>
  );
}

export function ProjectsPage() {
  const projects = useIntelligenceStore((state) => state.projects);
  const datasets = useIntelligenceStore((state) => state.datasets);
  return (
    <>
      <PageHeader eyebrow="Projects" title="My projects" subtitle="Group datasets around a question or piece of work. Projects and assignments are stored locally." />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(18rem,0.8fr)]">
        <section className="space-y-3">
          {projects.length ? projects.map((project) => {
            const count = datasets.filter((dataset) => dataset.projectId === project.id).length;
            return (
              <Link key={project.id} href={appPath(`projects/${project.id}`)} className="block rounded-xl border border-gray-200 bg-white p-5 shadow-sm hover:border-rose-200">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><h2 className="break-words font-semibold text-gray-900">{project.name}</h2><p className="mt-1 break-words text-sm text-gray-500">{project.description || 'No description added.'}</p></div>
                  <span className="shrink-0 whitespace-nowrap rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">{count} datasets</span>
                </div>
              </Link>
            );
          }) : <EmptyState title="No projects yet" description="Projects help you organize datasets without changing the data itself." />}
        </section>
        <Panel title="Create a project"><ProjectForm /></Panel>
      </div>
    </>
  );
}

export function ProjectDetailPage({ projectId }: { projectId: string }) {
  const project = useIntelligenceStore((state) => state.projects.find((item) => item.id === projectId));
  const datasets = useIntelligenceStore((state) => state.datasets);
  const assignDatasetToProject = useIntelligenceStore((state) => state.assignDatasetToProject);
  const deleteProject = useIntelligenceStore((state) => state.deleteProject);
  const [selectedDatasetId, setSelectedDatasetId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  if (!project) {
    return <EmptyState title="Project not found" description="It may have been removed from this browser." action={<LinkButton href={appPath('projects')}>Back to projects</LinkButton>} />;
  }
  const projectDatasets = datasets.filter((dataset) => dataset.projectId === project.id);
  const available = datasets.filter((dataset) => dataset.projectId !== project.id);

  async function update(action: () => Promise<unknown>) {
    setError(null);
    setBusy(true);
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update this project.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Project" title={project.name} subtitle={project.description || 'Organize related datasets and reports.'} actions={<LinkButton href={appPath('projects')} variant="secondary">All projects</LinkButton>} />
      <div className="space-y-5">
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Datasets in project" value={projectDatasets.length} />
          <StatCard label="Available datasets" value={available.length} />
          <StatCard label="Created" value={formatDate(project.createdAt)} />
        </div>
        <Panel title="Add a dataset" description="A dataset belongs to one project at a time. Adding it here moves it from its current project.">
          <div className="flex flex-col gap-2 sm:flex-row">
            <select value={selectedDatasetId} onChange={(event) => setSelectedDatasetId(event.target.value)} aria-label="Select dataset to add" className="min-h-10 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 text-sm sm:flex-1">
              <option value="">Choose a dataset…</option>
              {available.map((dataset) => <option key={dataset.id} value={dataset.id}>{dataset.name}</option>)}
            </select>
            <Button disabled={busy || !selectedDatasetId} onClick={() => void update(async () => {
              await assignDatasetToProject(selectedDatasetId, project.id);
              setSelectedDatasetId('');
            })}>Add to project</Button>
          </div>
        </Panel>
        <Panel title="Project datasets">
          {projectDatasets.length ? (
            <div className="divide-y divide-gray-100">
              {projectDatasets.map((dataset) => (
                <div key={dataset.id} className="flex flex-col gap-3 py-3 first:pt-0 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0"><Link href={appPath(`datasets/${dataset.id}`)} className="break-words font-medium text-gray-900 hover:text-rose-700">{dataset.name}</Link><p className="mt-1 text-xs text-gray-500">{dataset.rows.length.toLocaleString()} records · {dataset.columns.length} fields</p></div>
                  <div className="flex flex-wrap gap-2">
                    <Link href={appPath(`datasets/${dataset.id}/analytics`)} className="inline-flex min-h-9 items-center rounded-lg border border-gray-200 px-3 text-xs font-semibold text-gray-700">Analyze</Link>
                    <Button variant="secondary" disabled={busy} onClick={() => void update(() => assignDatasetToProject(dataset.id, undefined))}>Remove</Button>
                  </div>
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-gray-500">No datasets are assigned to this project.</p>}
        </Panel>
        <Panel title="Project settings">
          <div className="grid gap-6 lg:grid-cols-2">
            <ProjectForm project={project} />
            <div className="rounded-lg border border-rose-200 bg-rose-50/50 p-4">
              <h3 className="text-sm font-semibold text-gray-900">Delete project</h3>
              <p className="mt-1 text-sm text-gray-600">Datasets will be kept in your workspace and become unassigned.</p>
              <Button variant="danger" className="mt-3" disabled={busy} onClick={() => {
                if (window.confirm(`Delete the project "${project.name}"? Its datasets will be kept.`)) {
                  void update(async () => {
                    await deleteProject(project.id);
                    router.push(appPath('projects'));
                  });
                }
              }}>Delete project</Button>
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}

const reportSectionOptions: Array<{ id: ReportSection; label: string; description: string }> = [
  { id: 'summary', label: 'Summary', description: 'Dataset size, missing values, and duplicates' },
  { id: 'statistics', label: 'Statistics', description: 'Descriptive statistics for fields' },
  { id: 'insights', label: 'Insights', description: 'Calculated observations and patterns' },
  { id: 'charts', label: 'Charts', description: 'Include saved charts and recommendations' },
  { id: 'data', label: 'Complete data table', description: 'All records and fields, split across pages as needed' },
];

export function ReportsPage() {
  const datasets = useIntelligenceStore((state) => state.datasets);
  const reports = useIntelligenceStore((state) => state.reports);
  const saveReport = useIntelligenceStore((state) => state.saveReport);
  const deleteReport = useIntelligenceStore((state) => state.deleteReport);
  const [datasetId, setDatasetId] = useState('');
  const [name, setName] = useState('');
  const [sections, setSections] = useState<ReportSection[]>(['summary', 'statistics', 'insights', 'charts']);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dataset = datasets.find((item) => item.id === datasetId);

  async function generateReport(report: Report, source: Dataset | undefined) {
    if (!source) throw new Error('The report dataset is no longer available.');
    await downloadReportPdf(report, source);
    await saveReport(report);
    setNotice(`"${report.name}" was generated and saved in this browser.`);
  }

  async function createReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dataset) {
      setError('Choose a dataset before generating a report.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (!sections.length) throw new Error('Select at least one report section.');
      const report: Report = {
        id: createId(),
        name: name.trim() || `${dataset.name} analysis report`,
        datasetId: dataset.id,
        sections,
        createdAt: createTimestamp(),
      };
      await generateReport(report, dataset);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The PDF report could not be generated.');
    } finally {
      setBusy(false);
    }
  }

  async function regenerate(report: Report) {
    const source = datasets.find((item) => item.id === report.datasetId);
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (!source) throw new Error('The report dataset is no longer available in this browser.');
      await downloadReportPdf(report, source);
      setNotice(`"${report.name}" was downloaded.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The saved report could not be regenerated.');
    } finally {
      setBusy(false);
    }
  }

  async function removeSavedReport(report: Report) {
    setBusy(true);
    setError(null);
    try {
      await deleteReport(report.id);
      setNotice('Saved report removed.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The saved report could not be deleted.');
    } finally {
      setBusy(false);
    }
  }

  function toggleSection(section: ReportSection) {
    setSections((current) => current.includes(section)
      ? current.filter((item) => item !== section)
      : [...current, section]);
  }

  return (
    <>
      <PageHeader eyebrow="Reports" title="Create a report" subtitle="Choose what to include and generate a PDF directly in your browser. Reports are saved locally for later regeneration." />
      <div className="space-y-5">
        <Panel title="Report contents" description="Choose the analysis sections to include. Chart exports combine saved visualizations with automatic recommendations.">
          <form onSubmit={(event) => void createReport(event)} className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-gray-700">Dataset</span>
                <select required value={datasetId} onChange={(event) => setDatasetId(event.target.value)} className="min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm">
                  <option value="">Choose a dataset…</option>
                  {datasets.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-gray-700">Report name</span>
                <input value={name} onChange={(event) => setName(event.target.value)} placeholder={dataset ? `${dataset.name} analysis report` : 'e.g. Monthly review'} className="min-h-11 w-full rounded-lg border border-gray-300 px-3 text-sm" />
              </label>
            </div>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-gray-800">Sections to include</legend>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {reportSectionOptions.map((option) => (
                  <label key={option.id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-gray-200 p-3">
                    <input type="checkbox" checked={sections.includes(option.id)} onChange={() => toggleSection(option.id)} className="mt-1 accent-rose-600" />
                    <span><span className="block text-sm font-medium text-gray-800">{option.label}</span><span className="mt-1 block text-xs leading-5 text-gray-500">{option.description}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
            {error && <ErrorNotice>{error}</ErrorNotice>}
            {notice && <p role="status" className="text-sm text-emerald-700">{notice}</p>}
            <Button type="submit" disabled={busy || !datasets.length}>{busy ? 'Generating PDF…' : 'Generate and download PDF'}</Button>
          </form>
        </Panel>

        <Panel title="Saved reports" description="Regenerate a PDF from the dataset's current data and the report's saved section choices.">
          {reports.length ? (
            <div className="divide-y divide-gray-100">
              {reports.map((report) => {
                const source = datasets.find((item) => item.id === report.datasetId);
                return (
                  <div key={report.id} className="flex flex-col gap-3 py-4 first:pt-0 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0"><h3 className="break-words text-sm font-semibold text-gray-900">{report.name}</h3><p className="mt-1 break-words text-xs text-gray-500">{source?.name ?? 'Dataset removed'} · {report.sections.length} sections · Created {formatDate(report.createdAt)}</p></div>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="secondary" disabled={busy || !source} onClick={() => void regenerate(report)}>Download PDF</Button>
                      <Button variant="danger" disabled={busy} onClick={() => void removeSavedReport(report)}>Delete</Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : <p className="text-sm text-gray-500">Generated reports will be listed here.</p>}
        </Panel>
      </div>
    </>
  );
}

export function HelpPage() {
  const topics = [
    ['How do I start?', 'Import CSV, TSV, Excel, JSON, or JSON Lines data; paste a table; create an empty dataset; or start from one of the templates.'],
    ['Where is my data stored?', 'Datasets, projects, chart settings, and report settings are stored in IndexedDB in this browser profile. They do not sync to an account or server. Ask your data sends the current question and up to 12 recent chat messages to Google Gemini. Depending on the question, it may also send field names, IDs, and types or a bounded set of aggregate summaries and category labels. Raw records stay in your browser. Google may review free-tier requests to improve services.'],
    ['How do I ask a question about my data?', 'Open a dataset dashboard and select the floating Ask your data button in the lower-right corner. Ask naturally, including broad questions such as “What should I focus on?” Specific calculations run locally; advice uses a small set of aggregate evidence to provide grounded recommendations. Review the Privacy page for details about data sent to Google Gemini.'],
    ['How do I edit records?', 'Open a dataset dashboard and jump to Data Explorer. Search, filter, sort, click a cell to edit, and use the cleaning tools for bulk updates. Cell edits are saved locally when you leave the cell.'],
    ['Can I change detected field types?', 'Yes. Automatic type detection is a suggestion based on field names and values. Use the schema editor to choose text, number, currency, percentage, date, duration, category, boolean, URL, or a custom unit.'],
    ['Can I make charts?', "Open a dataset dashboard and use Charts & visualizations to select a chart type, fields, aggregation, grouping, filter, sort order, and appearance. Charts can be saved with the dataset and downloaded as PNG or SVG."],
    ['Can I export a full analysis?', 'Use Export full analysis PDF on a dataset dashboard to include its summary, statistics, calculated insights, recommended and saved charts, and every record and field in the data table. The PDF is generated locally and the report is saved in Reports for later regeneration.'],
    ['How do I back up work?', 'Use the Data and privacy page to export an OpenMetric backup JSON file. Keep a copy outside this browser. Restore merges backed-up items by ID into the current workspace.'],
    ['What happens if I clear browser data?', 'Browser storage can be removed by the browser, operating system, privacy tools, or manual clearing. Export a backup before clearing site data.'],
    ['Why does DuckDB-Wasm need network access?', 'The browser downloads the open-source DuckDB WebAssembly runtime from jsDelivr the first time SQL profiling is used. The worker script is bundled with OpenMetric. Dataset contents stay in browser memory and are not sent to jsDelivr.'],
  ];
  return (
    <>
      <PageHeader eyebrow="Help and documentation" title="Make the most of OpenMetric" subtitle="A quick guide to importing, cleaning, analyzing, and protecting your local work." />
      <div className="grid gap-4 lg:grid-cols-2">
        {topics.map(([question, answer]) => (
          <Panel key={question} title={question}><p className="text-sm leading-6 text-gray-600">{answer}</p></Panel>
        ))}
      </div>
      <div className="mt-5"><LocalDataNotice /></div>
    </>
  );
}

export function PrivacyPage() {
  const createBackup = useIntelligenceStore((state) => state.createBackup);
  const restoreBackup = useIntelligenceStore((state) => state.restoreBackup);
  const clearAll = useIntelligenceStore((state) => state.clearAll);
  const datasets = useIntelligenceStore((state) => state.datasets);
  const projects = useIntelligenceStore((state) => state.projects);
  const reports = useIntelligenceStore((state) => state.reports);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function exportBackup() {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const backup = await createBackup();
      downloadBlob(
        `openmetric-backup-${new Date().toISOString().slice(0, 10)}.json`,
        new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' }),
      );
      setNotice('A complete backup file was downloaded.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not create the backup file.');
    } finally {
      setBusy(false);
    }
  }

  async function restoreFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const backup: unknown = JSON.parse(await file.text());
      await restoreBackup(backup);
      setNotice('Backup restored. Existing items with matching IDs were updated; other saved items were kept.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not restore this backup file.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteEverything() {
    if (!window.confirm('Permanently delete all OpenMetric datasets, projects, and saved reports from this browser? This cannot be undone. Export a backup first if you may need this data.')) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await clearAll();
      setNotice('All OpenMetric data was removed from this browser.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not clear local OpenMetric data.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader eyebrow="Privacy and data handling" title="Your work is local by default" subtitle="OpenMetric stores datasets on this device. Ask your data sends your question and recent chat context to Google Gemini; depending on the request, it also sends field metadata or bounded aggregate evidence. Raw dataset rows stay on this device." />
      <div className="space-y-5">
        <LocalDataNotice />
        {error && <ErrorNotice>{error}</ErrorNotice>}
        {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Datasets on this device" value={datasets.length} />
          <StatCard label="Projects on this device" value={projects.length} />
          <StatCard label="Saved reports" value={reports.length} />
        </div>
        <Panel title="Storage details">
          <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-gray-600">
            <li>Imported files are parsed in your browser and saved in IndexedDB for this site.</li>
            <li>Analytics run in browser code and DuckDB-Wasm. When first needed, the browser downloads the DuckDB runtime from jsDelivr; the worker script is bundled with OpenMetric. Dataset contents are not sent to that host.</li>
            <li>Ask your data sends the current question and up to 12 recent chat messages through OpenMetric&apos;s server route to Google Gemini so follow-ups can use conversational context. Depending on the request, it may also send field names, IDs, and types or bounded local statistics and recommended low-cardinality breakdowns, including category labels and aggregate values. Earlier assistant messages may contain aggregate calculation results. Raw row-level records are never sent; direct calculation answers are computed in the browser. Conversation history remains in browser memory and is not persisted by OpenMetric.</li>
            <li>Google&apos;s unpaid Gemini API tier may use submitted questions and field metadata to improve services and may have them reviewed by people. Paid API requests are not used to improve Google products, but Google may retain them temporarily for safety and security. Do not include confidential details in questions; see Google&apos;s <a className="font-medium text-rose-700 underline" href="https://aistudio.google.com/docs/terms" target="_blank" rel="noreferrer">Gemini API terms</a>.</li>
            <li>The Gemini API key is stored server-side as <code>GEMINI_API_KEY</code>; it is never sent to the browser. Keep it out of source control and configure provider quotas and production rate limits.</li>
            <li>Clearing this site&apos;s browser storage, using a different browser/profile, or using private browsing may erase or isolate your work.</li>
            <li>CSV, XLSX, JSON, chart, PDF, and backup downloads are created on your device.</li>
            <li>There is no account recovery or cloud synchronization. Keep an exported backup if your work matters.</li>
          </ul>
        </Panel>
        <Panel title="Back up or restore" description="Backups include datasets, schema, saved chart configurations, projects, and report settings. They contain your data; keep them in a private location.">
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => void exportBackup()} disabled={busy}>{busy ? 'Working…' : 'Download full backup'}</Button>
            <label className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
              Restore backup
              <input type="file" accept=".json,application/json" onChange={(event) => void restoreFile(event)} disabled={busy} className="sr-only" />
            </label>
          </div>
          <p className="mt-3 text-xs leading-5 text-gray-500">Restore merges records by their saved IDs. It does not delete unrelated current data. Invalid or unsupported backup files are rejected.</p>
        </Panel>
        <Panel title="Delete local data" description="This action deletes all OpenMetric datasets, projects, and saved report settings from this browser. It does not affect files you already downloaded.">
          <Button variant="danger" disabled={busy || (!datasets.length && !projects.length && !reports.length)} onClick={() => void deleteEverything()}>Delete all local OpenMetric data</Button>
        </Panel>
      </div>
    </>
  );
}
