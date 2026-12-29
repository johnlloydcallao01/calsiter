import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Layers,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { ProcessTimeline } from '@/components/ProcessTimeline';
import { getPublishedServices } from '@/lib/services';

export const metadata = {
  title: 'Our Process | Calsiter',
  description:
    'See how Calsiter plans, delivers, measures, and improves digital services around your business goals.',
};

export const dynamic = 'force-static';

const serviceTracks = [
  {
    title: 'Build a sound foundation',
    icon: Layers,
    description:
      'Website and brand work needs clear direction before production. Maintenance and security work calls for dependable routines, safe access, and a defined standard of care.',
    services: [
      'Website Creation',
      'Brand Strategy',
      'Website Maintenance',
      'Cybersecurity Essentials',
    ],
  },
  {
    title: 'Reach the right audience',
    icon: MessageSquare,
    description:
      'Search, paid campaigns, and content start with audience intent and a useful message. We plan how the work will be published, tracked, and improved—not just produced.',
    services: ['Web SEO', 'Meta Ads', 'Content Marketing'],
  },
  {
    title: 'Improve the path to action',
    icon: BarChart3,
    description:
      'Conversion, reporting, and automation work depends on understanding the customer journey, validating the data, and focusing effort on the changes most likely to help.',
    services: ['Ecommerce & Conversion', 'Analytics & Reporting', 'Marketing Automation'],
  },
];

const workingPrinciples = [
  {
    title: 'A clear scope',
    description:
      'You know what is included, what we need from you, who approves work, and how priorities are set.',
  },
  {
    title: 'Visible progress',
    description:
      'We agree how updates and reviews will happen, so decisions do not disappear into a black box.',
  },
  {
    title: 'Evidence over promises',
    description:
      'We explain results honestly. Rankings, leads, and revenue depend on many factors and are never guaranteed.',
  },
];

export default async function OurProcessPage() {
  const services = await getPublishedServices();
  const serviceByName = new Map(services.map((service) => [service.name, service]));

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
              How we work
            </p>
            <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl">
              Marketing work should move your business forward—not just keep you busy.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-gray-300 sm:text-lg">
              Whether you need a new website, stronger search visibility, paid campaigns, content,
              automation, or ongoing care, we connect the work to a clear business objective—and
              learn from what happens next.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/services"
                className="inline-flex items-center gap-2 rounded-xl bg-rose-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
              >
                Explore our services
                <ArrowRight aria-hidden="true" size={17} />
              </Link>
              <Link
                href="/case-studies"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-white transition hover:border-white/40 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
              >
                See Our Case Studies
                <ArrowUpRight aria-hidden="true" size={16} />
              </Link>
            </div>
            <p className="mt-5 max-w-xl text-xs leading-relaxed text-gray-400">
              The right service, scope, and pace depend on your goals, starting point, budget, and
              capacity. We make those decisions together before delivery begins.
            </p>
          </div>

          <div className="relative rounded-3xl border border-white/10 bg-white/[0.04] p-5 text-white shadow-xl shadow-rose-950/10 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rose-300">
                  The delivery cycle
                </p>
                <h2 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">
                  One clear plan. A smarter next move.
                </h2>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-rose-300">
                <RefreshCw aria-hidden="true" size={22} />
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              {[
                ['01', 'Understand'],
                ['02', 'Focus'],
                ['03', 'Deliver'],
                ['04', 'Improve'],
              ].map(([number, label]) => (
                <div
                  key={number}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                >
                  <p className="text-xs font-semibold tracking-[0.12em] text-rose-300">{number}</p>
                  <p className="mt-2 text-sm font-semibold text-white">{label}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-rose-700/20 p-4">
              <div className="rounded-xl bg-rose-500/20 p-2 text-rose-200">
                <Check aria-hidden="true" size={18} />
              </div>
              <p className="text-sm leading-relaxed text-gray-200">
                Every phase ends with a decision, deliverable, or useful learning.
              </p>
            </div>
          </div>
        </div>
      </header>

      <section aria-labelledby="process-steps-title" className="mt-14 sm:mt-16">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-700">
            From first conversation to next iteration
          </p>
          <h2
            id="process-steps-title"
            className="mt-3 text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl"
          >
            Six stages that keep the work connected to the goal.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-gray-600">
            The details change by service. The discipline stays the same: understand first, agree
            the work, deliver carefully, and use evidence to decide what comes next.
          </p>
        </div>

        <div className="mt-8">
          <ProcessTimeline />
        </div>
      </section>

      <section
        aria-labelledby="service-fit-title"
        className="mt-14 rounded-3xl bg-gray-950 p-6 text-white sm:mt-16 sm:p-9 lg:p-10"
      >
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-start">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-300">
              Built around the work
            </p>
            <h2 id="service-fit-title" className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              One process. Different kinds of progress.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-gray-300 sm:text-base">
              A website launch is not the same as an ongoing SEO engagement. We adapt the
              deliverables and review rhythm to the service, while keeping goals, scope, and
              measurement connected.
            </p>
            <Link
              href="/services"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-rose-300 transition hover:text-white"
            >
              View all services
              <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {serviceTracks.map((track) => {
              const servicesInTrack = track.services.flatMap((name) => {
                const service = serviceByName.get(name);
                return service ? [service] : [];
              });
              if (servicesInTrack.length === 0) return null;
              const Icon = track.icon;

              return (
                <article
                  key={track.title}
                  className="rounded-2xl border border-white/10 bg-white/[0.05] p-5"
                >
                  <div className="flex items-center gap-3">
                    <span className="rounded-xl bg-rose-500/15 p-2.5 text-rose-300">
                      <Icon aria-hidden="true" size={19} />
                    </span>
                    <h3 className="font-semibold text-white">{track.title}</h3>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-gray-300">{track.description}</p>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {servicesInTrack.map((service) => (
                      <li key={service.id}>
                        <Link
                          href={`/services/${encodeURIComponent(service.slug)}`}
                          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-gray-100 transition hover:border-rose-300/60 hover:bg-rose-500/10 hover:text-white"
                        >
                          {service.name}
                          <ArrowUpRight aria-hidden="true" size={12} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section aria-labelledby="working-together-title" className="mt-14 sm:mt-16">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-700">
              A practical partnership
            </p>
            <h2
              id="working-together-title"
              className="mt-3 text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl"
            >
              No black box. No activity for activity’s sake.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-gray-600">
              Digital work succeeds when both sides can make good decisions. We agree on the inputs
              and approvals we need, keep the plan visible, and explain what the results mean
              before recommending more work.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {workingPrinciples.map((principle, index) => (
              <article
                key={principle.title}
                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                <span className="text-xs font-bold tracking-[0.12em] text-rose-700">
                  0{index + 1}
                </span>
                <h3 className="mt-3 font-semibold text-gray-950">{principle.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">
                  {principle.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        data-theme-surface="banner"
        className="mt-14 overflow-hidden rounded-3xl border border-rose-100 bg-gradient-to-r from-rose-50 via-white to-red-50 p-6 sm:mt-16 sm:p-9"
      >
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-700">
              Start with the outcome
            </p>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-gray-950 sm:text-3xl">
              Tell us what needs to work better.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-600 sm:text-base">
              We’ll help you identify the right service, define a sensible first step, and make the
              scope clear before delivery begins.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              href="/contact-us"
              className="inline-flex items-center gap-2 rounded-xl bg-rose-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
            >
              Start a conversation
              <ArrowRight aria-hidden="true" size={17} />
            </Link>
            <Link
              href="/services"
              className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-5 py-3 text-sm font-semibold text-gray-800 transition hover:border-gray-400 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
            >
              Browse services
            </Link>
          </div>
        </div>
        <div className="mt-6 flex items-start gap-2 border-t border-rose-100 pt-4 text-xs leading-relaxed text-gray-500">
          <ShieldCheck aria-hidden="true" size={15} className="mt-0.5 shrink-0 text-rose-700" />
          <p>
            Performance depends on your market, budget, starting point, and implementation
            conditions. We do not guarantee specific rankings, lead volumes, or revenue outcomes.
          </p>
        </div>
      </section>
    </div>
  );
}
