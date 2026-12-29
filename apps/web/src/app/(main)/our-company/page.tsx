import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Compass,
  Layers,
  Target,
} from 'lucide-react';
import { getPublishedServices } from '@/lib/services';

export const metadata = {
  title: 'Our Company | Calsiter',
  description:
    'Meet Calsiter Digital: a practical digital partner focused on clear priorities, useful work, and measurable growth.',
};

export const dynamic = 'force-static';

const companyPrinciples = [
  {
    number: '01',
    title: 'Context before assumptions',
    icon: Compass,
    description:
      'Every business has its own goals, customers, constraints, and starting point. We work to understand those before shaping the work.',
  },
  {
    number: '02',
    title: 'Useful work over busywork',
    icon: Layers,
    description:
      'A service or channel is only valuable when it supports a real need. We focus on practical priorities rather than activity for its own sake.',
  },
  {
    number: '03',
    title: 'Progress with accountability',
    icon: BarChart3,
    description:
      'Clear objectives and honest measurement help everyone understand what changed, what remains uncertain, and what to consider next.',
  },
];

export default async function OurCompanyPage() {
  const services = await getPublishedServices();

  return (
    <div className="p-[10px]">
      <header className="relative isolate overflow-hidden rounded-3xl bg-gray-950 p-[10px] text-white shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 -top-32 h-96 w-96 rounded-full bg-rose-700/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-44 left-1/4 h-80 w-80 rounded-full bg-red-500/10 blur-3xl"
        />
        <div className="relative grid items-center gap-10 xl:grid-cols-[minmax(0,1.05fr)_minmax(340px,0.95fr)]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-rose-200">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-rose-400" />
              Our company
            </p>
            <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Calsiter Digital makes the digital side of business more practical.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-gray-300 sm:text-lg">
              We help businesses build their online presence, reach the right audience, and improve
              how their digital work performs. The goal is not to do everything—it is to make the
              right work clear, useful, and possible to evaluate.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/services"
                className="inline-flex items-center gap-2 rounded-xl bg-rose-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
              >
                Explore our services
                <ArrowRight aria-hidden="true" size={17} />
              </Link>
              <Link
                href="/our-process"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-white transition hover:border-white/40 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
              >
                See how we work
                <ArrowUpRight aria-hidden="true" size={16} />
              </Link>
            </div>
          </div>

          <aside className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.05] p-6 backdrop-blur-sm sm:p-8">
            <div className="flex items-start justify-between gap-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rose-300">
                  Our point of view
                </p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                  Digital marketing built around measurable growth.
                </h2>
              </div>
              <div className="shrink-0 rounded-2xl border border-rose-300/20 bg-rose-500/10 p-3 text-rose-200">
                <Target aria-hidden="true" size={22} />
              </div>
            </div>
            <div className="mt-7 space-y-3">
              {[
                ['01', 'Understand what matters to the business'],
                ['02', 'Choose work with a clear purpose'],
                ['03', 'Learn from evidence and keep improving'],
              ].map(([number, principle]) => (
                <div
                  key={number}
                  className="flex items-center gap-4 rounded-xl border border-white/10 bg-gray-950/40 px-4 py-3.5"
                >
                  <span className="text-xs font-bold tracking-[0.12em] text-rose-300">
                    {number}
                  </span>
                  <span className="h-px flex-1 bg-gradient-to-r from-rose-500/70 to-white/10" />
                  <span className="max-w-[15rem] text-right text-sm font-medium text-gray-100">
                    {principle}
                  </span>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </header>

      <section
        aria-labelledby="company-purpose-title"
        className="mt-14 grid gap-6 sm:mt-16 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-12"
      >
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-700">
            What guides us
          </p>
          <h2
            id="company-purpose-title"
            className="mt-3 text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl"
          >
            Make the work understandable. Make the progress meaningful.
          </h2>
        </div>
        <div className="space-y-4 text-base leading-relaxed text-gray-600">
          <p>
            Digital choices affect how people discover a business, decide whether to trust it, and
            take the next step. We believe the work behind those choices should be connected to a
            real business need—not selected just because a tactic is popular.
          </p>
          <p>
            That belief shapes how we recommend services, define scope, and review progress. We aim
            to make the reasoning visible, respect the resources available, and explain results
            with the context they need.
          </p>
        </div>
      </section>

      <section aria-labelledby="principles-title" className="mt-12 sm:mt-14">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-700">
              The principles behind the work
            </p>
            <h2
              id="principles-title"
              className="mt-3 text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl"
            >
              A practical point of view, in three parts.
            </h2>
          </div>
          <span className="hidden rounded-full border border-rose-100 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-800 md:inline-flex">
            Calsiter Digital
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {companyPrinciples.map(({ number, title, icon: Icon, description }) => (
            <article
              key={number}
              className="flex h-full flex-col rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold tracking-[0.12em] text-rose-700">{number}</span>
                <span className="rounded-xl bg-rose-50 p-2.5 text-rose-700">
                  <Icon aria-hidden="true" size={20} />
                </span>
              </div>
              <h3 className="mt-5 text-lg font-semibold text-gray-950">{title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-600">{description}</p>
            </article>
          ))}
        </div>
      </section>

      {services.length > 0 && (
        <section
          data-theme-surface="banner"
          aria-labelledby="company-services-title"
          className="mt-14 rounded-3xl border border-rose-100 bg-gradient-to-br from-rose-50 via-white to-red-50 p-6 sm:mt-16 sm:p-9"
        >
          <div className="grid gap-7 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-700">
                What we do
              </p>
              <h2
                id="company-services-title"
                className="mt-3 text-3xl font-bold tracking-tight text-gray-950"
              >
                A range of services, chosen for the need.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-gray-600 sm:text-base">
                Our work spans websites, brand, search, campaigns, content, measurement, ecommerce,
                security, and automation. Each service can stand on its own or support related work
                when the business goal calls for it.
              </p>
              <Link
                href="/services"
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-rose-700 transition hover:text-rose-950"
              >
                Browse all services
                <ArrowRight aria-hidden="true" size={16} />
              </Link>
            </div>

            <ul className="flex flex-wrap gap-2.5" aria-label="Calsiter services">
              {services.map((service) => (
                <li key={service.id}>
                  <Link
                    href={`/services/${encodeURIComponent(service.slug)}`}
                    className="inline-flex items-center gap-2 rounded-full border border-rose-100 bg-white px-4 py-2.5 text-sm font-medium text-gray-800 transition hover:border-rose-300 hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                  >
                    {service.name}
                    <ArrowUpRight aria-hidden="true" size={14} className="text-rose-700" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section
        aria-labelledby="company-next-title"
        className="mt-14 overflow-hidden rounded-3xl bg-gray-950 p-6 text-white sm:mt-16 sm:p-9"
      >
        <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-300">
              From company principles to real work
            </p>
            <h2
              id="company-next-title"
              className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl"
            >
              See how we turn the point of view into a working process.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-gray-300 sm:text-base">
              Our approach adapts to the service and the business need, while keeping goals, scope,
              delivery, and learning connected.
            </p>
          </div>
          <Link
            href="/our-process"
            className="inline-flex w-fit items-center gap-2 rounded-xl bg-rose-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
          >
            Explore our process
            <ArrowRight aria-hidden="true" size={17} />
          </Link>
        </div>
      </section>
    </div>
  );
}
