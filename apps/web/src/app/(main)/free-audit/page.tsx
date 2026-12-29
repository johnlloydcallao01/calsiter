import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Compass,
  Search,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { FreeAuditPageForm } from '@/components/FreeAuditPageForm';

export const metadata = {
  title: 'Free Digital Marketing Audit | Calsiter',
  description:
    'Request a complimentary, focused review of your website and digital marketing priorities. A Calsiter team member will review your context and follow up by email.',
};

export const dynamic = 'force-static';

const auditAreas = [
  { label: 'Search visibility', icon: Search },
  { label: 'Website experience', icon: Compass },
  { label: 'Campaign landing pages', icon: Target },
  { label: 'Measurement & tracking', icon: BarChart3 },
];

const reviewSteps = [
  {
    number: '01',
    title: 'Share your website and goal',
    description: 'Point us to the site and tell us what you want to improve.',
  },
  {
    number: '02',
    title: 'We review the focus you choose',
    description: 'A person reviews your request and the publicly available context.',
  },
  {
    number: '03',
    title: 'Get a practical next step',
    description: 'We follow up by email with observations and a sensible way forward.',
  },
];

export default function FreeAuditPage() {
  return (
    <div className="m-[10px]">
      <div className="w-full">
        <header className="relative isolate overflow-hidden rounded-3xl bg-gray-950 p-[10px] text-white shadow-sm">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-28 -top-32 h-96 w-96 rounded-full bg-rose-700/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-48 left-1/4 h-80 w-80 rounded-full bg-red-500/10 blur-3xl"
          />
          <div className="relative grid items-center gap-10 xl:grid-cols-[minmax(0,1.05fr)_minmax(340px,0.95fr)]">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-rose-200">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-rose-400" />
                Complimentary focused review
              </p>
              <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
                Find the next improvement worth making.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-gray-300 sm:text-lg">
                Request a free, focused review of your digital presence. Share your website and
                priority; we’ll review the context and follow up with a practical next step—not an
                automated score or generic checklist.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/portfolios"
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
                >
                  View Our Portfolios
                  <ArrowRight aria-hidden="true" size={17} />
                </Link>
                <Link
                  href="/services"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-white transition hover:border-white/40 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
                >
                  Explore our services
                  <ArrowUpRight aria-hidden="true" size={16} />
                </Link>
              </div>
              <p className="mt-4 text-sm text-gray-400">
                No passwords or private account access needed to get started.
              </p>
            </div>

            <aside className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.05] p-5 backdrop-blur-sm sm:p-7">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rose-300">
                Choose a starting point
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                One clear focus is more useful than a long checklist.
              </h2>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {auditAreas.map(({ label, icon: Icon }) => (
                  <li
                    key={label}
                    className="flex items-center gap-3 rounded-2xl border border-white/10 bg-gray-950/40 p-4 text-sm font-medium text-gray-200"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-200">
                      <Icon aria-hidden="true" size={18} />
                    </span>
                    {label}
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-sm leading-relaxed text-gray-400">
                You can choose “Not sure yet” in the form if you would like help identifying the
                right area.
              </p>
            </aside>
          </div>
        </header>

        <section
          id="audit-request"
          aria-labelledby="audit-request-heading"
          className="mt-10 grid scroll-mt-24 gap-6 lg:mt-12 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)]"
        >
          <div className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8">
            <div className="mb-6 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-700">
                Request a free audit
              </p>
              <h2
                id="audit-request-heading"
                className="mt-3 text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl"
              >
                Tell us what you’re working toward.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-gray-600 sm:text-base">
                A little context helps us make the review relevant. We’ll start with the focus you
                select and the information available on your website.
              </p>
            </div>
            <FreeAuditPageForm />
          </div>

          <aside className="space-y-5">
            <div
              data-theme-surface="banner"
              className="rounded-3xl border border-rose-100 bg-gradient-to-br from-rose-50 via-white to-red-50 p-5 sm:p-6"
            >
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-700">
                What to expect
              </p>
              <h2 className="mt-3 text-xl font-bold tracking-tight text-gray-950">
                A useful first look, with clear limits.
              </h2>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-gray-700">
                <li className="flex gap-2">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-600" />
                  A human review of your selected focus and the context you share.
                </li>
                <li className="flex gap-2">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-600" />
                  Practical observations to help shape your next step.
                </li>
                <li className="flex gap-2">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-600" />
                  A follow-up by email, with no obligation to proceed.
                </li>
              </ul>
              <div className="mt-5 flex gap-3 rounded-2xl border border-rose-100 bg-white/80 p-4">
                <ShieldCheck aria-hidden="true" className="mt-0.5 shrink-0 text-rose-700" size={20} />
                <p className="text-xs leading-relaxed text-gray-600">
                  This is not an instant technical crawl or an account-level ad audit. We will
                  discuss any additional access only if a deeper review makes sense. Never send
                  passwords through this form.
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-700">
                The process
              </p>
              <ol className="mt-4 space-y-4">
                {reviewSteps.map(({ number, title, description }) => (
                  <li key={number} className="flex gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-rose-50 text-xs font-bold text-rose-800">
                      {number}
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-gray-600">{description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </aside>
        </section>

        <section className="mt-10 rounded-3xl border border-gray-200 bg-gray-950 p-6 text-white sm:mt-12 sm:flex sm:items-center sm:justify-between sm:gap-8 sm:p-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-300">
              Prefer to talk first?
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Start with a conversation instead.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-300">
              If your needs span several areas, tell us about the bigger picture and we’ll help
              identify a sensible place to begin.
            </p>
          </div>
          <Link
            href="/contact-us"
            className="mt-5 inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-white transition hover:border-white/40 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400 sm:mt-0"
          >
            Contact Calsiter
            <ArrowRight aria-hidden="true" size={17} />
          </Link>
        </section>
      </div>
    </div>
  );
}
