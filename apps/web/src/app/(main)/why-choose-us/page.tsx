import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Compass,
  Layers,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { getPublishedServices } from '@/lib/services';

export const metadata = {
  title: 'Why Choose Calsiter? | Calsiter',
  description:
    'See how Calsiter connects practical digital services to clear goals, an understandable scope, and honest measurement.',
};

export const dynamic = 'force-static';

const differentiators = [
  {
    number: '01',
    title: 'Recommendations start with your business',
    icon: Compass,
    description:
      'We begin with what you want to change, who you need to reach, where you are starting, and what your team can realistically support.',
  },
  {
    number: '02',
    title: 'The scope is clear before work begins',
    icon: Target,
    description:
      'Deliverables, priorities, responsibilities, approvals, timing, and measures are discussed up front—so you know what the work is for.',
  },
  {
    number: '03',
    title: 'Choose the capabilities that fit',
    icon: Layers,
    description:
      'Start with one priority or connect related services when it makes sense. You do not need to buy every channel to make progress.',
  },
  {
    number: '04',
    title: 'Progress is explained, not just reported',
    icon: BarChart3,
    description:
      'We look at results against the agreed objective, explain what the data can and cannot tell us, and use it to shape the next decision.',
  },
];

const workingCommitments = [
  {
    title: 'Clear scope',
    description: 'You know what is included and what decisions or inputs are needed.',
  },
  {
    title: 'Visible progress',
    description: 'Updates and reviews keep the work understandable as it moves forward.',
  },
  {
    title: 'Honest measurement',
    description: 'Results are reviewed against the agreed objective and available evidence.',
  },
];

export default async function WhyChooseUsPage() {
  const services = await getPublishedServices();

  return (
    <div className="p-[10px]">
      <header className="relative isolate overflow-hidden rounded-3xl bg-gray-950 p-[10px] text-white shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 -top-32 h-96 w-96 rounded-full bg-rose-700/25 blur-3xl"
        />
        <div className="relative grid items-center gap-10 xl:grid-cols-[minmax(0,1.05fr)_minmax(340px,0.95fr)]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-rose-200">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-rose-400" />
              Why choose Calsiter
            </p>
            <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl">
              A good marketing partner makes the next move clearer.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-gray-300 sm:text-lg">
              We help businesses plan and deliver practical digital work—from websites and brand
              strategy to search, paid campaigns, content, analytics, automation, and ongoing care.
              The work starts with your business need and a scope you can understand, review, and
              act on.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/portfolios"
                className="inline-flex items-center gap-2 rounded-xl bg-rose-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
              >
                View Our Portfolios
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

          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-6 text-white shadow-xl shadow-rose-950/10 sm:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-rose-700/20 blur-3xl"
            />
            <div className="relative">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rose-300">
                The Calsiter standard
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                Clarity before activity.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-gray-300">
                Useful marketing is not about doing everything. It is about making the right work
                easier to choose, deliver, and evaluate.
              </p>
              <ol className="mt-6 space-y-3">
                {[
                  ['01', 'Understand the business need'],
                  ['02', 'Agree on useful priorities'],
                  ['03', 'Deliver with care'],
                  ['04', 'Learn and choose what is next'],
                ].map(([number, label]) => (
                  <li
                    key={number}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3"
                  >
                    <span className="text-xs font-bold tracking-[0.12em] text-rose-300">
                      {number}
                    </span>
                    <span className="h-px flex-1 bg-gradient-to-r from-rose-500/70 to-white/10" />
                    <span className="text-right text-sm font-medium text-gray-100">{label}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </header>

      <section aria-labelledby="why-calsiter-title" className="mt-14 sm:mt-16">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-700">
            A better working relationship
          </p>
          <h2
            id="why-calsiter-title"
            className="mt-3 text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl"
          >
            Marketing should create better decisions—not more noise.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-gray-600">
            Here is what our approach is designed to make clearer for you.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {differentiators.map(({ number, title, icon: Icon, description }) => (
            <article
              key={number}
              className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6"
            >
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-bold tracking-[0.12em] text-rose-700">{number}</span>
                <span className="rounded-xl bg-rose-50 p-2.5 text-rose-700">
                  <Icon aria-hidden="true" size={20} />
                </span>
              </div>
              <h3 className="mt-5 text-lg font-semibold leading-snug text-gray-950">{title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-gray-600">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="capabilities-title"
        className="mt-14 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm sm:mt-16 sm:p-9"
      >
        <div className="grid gap-7 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-start">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-700">
              Practical capabilities
            </p>
            <h2
              id="capabilities-title"
              className="mt-3 text-3xl font-bold tracking-tight text-gray-950"
            >
              The right mix for the problem at hand.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-gray-600 sm:text-base">
              You can start with a single service or bring related work together around one
              objective. The recommendation depends on your goals, starting point, budget, and
              capacity—not a requirement to use every channel.
            </p>
            <Link
              href="/services"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-rose-700 transition hover:text-rose-900"
            >
              Compare all services
              <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>

          <ul className="flex flex-wrap gap-2.5" aria-label="Calsiter digital services">
            {services.map((service) => (
              <li key={service.id}>
                <Link
                  href={`/services/${encodeURIComponent(service.slug)}`}
                  className="inline-flex items-center gap-2 rounded-full border border-rose-100 bg-rose-50/70 px-4 py-2.5 text-sm font-medium text-gray-800 transition hover:border-rose-300 hover:bg-rose-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                >
                  {service.name}
                  <ArrowUpRight aria-hidden="true" size={14} className="text-rose-700" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        data-theme-surface="banner"
        aria-labelledby="trust-title"
        className="mt-14 overflow-hidden rounded-3xl border border-rose-100 bg-gradient-to-br from-rose-50 via-white to-red-50 p-6 sm:mt-16 sm:p-9"
      >
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-700">
              Trust is built in the details
            </p>
            <h2 id="trust-title" className="mt-3 text-3xl font-bold tracking-tight text-gray-950">
              Clear expectations. Honest progress.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-gray-600 sm:text-base">
              We agree what the work is meant to achieve, keep progress visible, and explain what
              the evidence does—and does not—show. Performance depends on your market, budget,
              starting point, and implementation conditions. We do not guarantee specific rankings,
              lead volumes, or revenue outcomes.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {workingCommitments.map((commitment, index) => (
              <article
                key={commitment.title}
                className="rounded-2xl border border-rose-100 bg-white/85 p-5 shadow-sm"
              >
                <span className="inline-flex rounded-lg bg-rose-50 p-2 text-rose-700">
                  <Check aria-hidden="true" size={17} />
                </span>
                <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.12em] text-rose-700">
                  0{index + 1}
                </p>
                <h3 className="mt-2 font-semibold text-gray-950">{commitment.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">
                  {commitment.description}
                </p>
              </article>
            ))}
          </div>
        </div>

        <div className="mt-7 flex flex-wrap gap-3 border-t border-rose-100 pt-6">
          <Link
            href="/our-process"
            className="inline-flex items-center gap-2 rounded-xl bg-rose-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
          >
            Explore our process
            <ArrowRight aria-hidden="true" size={17} />
          </Link>
          <Link
            href="/services"
            className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-800 transition hover:border-gray-400 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
          >
            View all services
            <ArrowUpRight aria-hidden="true" size={16} />
          </Link>
        </div>
        <div className="mt-6 flex items-start gap-2 border-t border-rose-100 pt-4 text-xs leading-relaxed text-gray-500">
          <ShieldCheck aria-hidden="true" size={15} className="mt-0.5 shrink-0 text-rose-700" />
          <p>
            Your goals and agreed measures stay central from planning through review.
          </p>
        </div>
      </section>
    </div>
  );
}
