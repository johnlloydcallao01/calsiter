import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Compass, MessageSquare, Target } from 'lucide-react';
import { ContactPageForm } from '@/components/ContactPageForm';
import { getPublishedServices } from '@/lib/services';

export const metadata = {
  title: 'Contact Us | Calsiter',
  description:
    'Tell Calsiter what you want to improve. Share your goals and get a practical next step for your digital marketing needs.',
};

export const dynamic = 'force-static';

const nextSteps = [
  {
    number: '01',
    title: 'Share the context',
    description: 'Tell us about your business, priorities, and the change you want to make.',
    icon: MessageSquare,
  },
  {
    number: '02',
    title: 'We review what fits',
    description: 'We consider your goals alongside the services and capabilities that may help.',
    icon: Compass,
  },
  {
    number: '03',
    title: 'Get a useful next step',
    description: 'We follow up by email so you can decide whether and how to move forward.',
    icon: Target,
  },
];

export default async function ContactUsPage() {
  const services = await getPublishedServices();

  return (
    <div className="m-[10px]">
      <div className="w-full">
        <header className="relative isolate overflow-hidden rounded-3xl bg-gray-950 p-6 text-white shadow-sm sm:p-9 lg:p-12">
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
                Contact Calsiter
              </p>
              <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
                Start with a clear conversation.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-gray-300 sm:text-lg">
                Tell us what you are trying to improve. We’ll review your goals and follow up by
                email with a practical way to explore the right next step.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="#contact-form"
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
                >
                  Tell us about your project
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
              <p className="mt-4 text-sm text-gray-400">
                You do not need to have every detail figured out before reaching out.
              </p>
            </div>

            <aside className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.05] p-5 backdrop-blur-sm sm:p-7">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rose-300">
                What happens next
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                A useful first step, without the guesswork.
              </h2>
              <ol className="mt-6 space-y-3">
                {nextSteps.map(({ number, title, description, icon: Icon }) => (
                  <li
                    key={number}
                    className="flex gap-3 rounded-2xl border border-white/10 bg-gray-950/40 p-4"
                  >
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-200">
                      <Icon aria-hidden="true" size={18} />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold tracking-[0.12em] text-rose-300">
                          {number}
                        </span>
                        <h3 className="text-sm font-semibold text-white">{title}</h3>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-gray-400">{description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </aside>
          </div>
        </header>

        <section
          id="contact-form"
          aria-labelledby="contact-form-heading"
          className="mt-10 grid scroll-mt-24 gap-6 lg:mt-12 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)]"
        >
          <div className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8">
            <div className="mb-6 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-700">
                Start a conversation
              </p>
              <h2
                id="contact-form-heading"
                className="mt-3 text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl"
              >
                Tell us what you’re working toward.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-gray-600 sm:text-base">
                A little context helps us understand your goals and make the first follow-up more
                relevant. If you are still exploring, choose “Not sure yet” and leave your timing open.
              </p>
            </div>
            <ContactPageForm serviceOptions={services.map((service) => service.name)} />
          </div>

          <aside className="space-y-5">
            <div
              data-theme-surface="banner"
              className="rounded-3xl border border-rose-100 bg-gradient-to-br from-rose-50 via-white to-red-50 p-5 sm:p-6"
            >
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-700">
                Helpful context
              </p>
              <h2 className="mt-3 text-xl font-bold tracking-tight text-gray-950">
                What should you include?
              </h2>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-gray-700">
                <li className="flex gap-2">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-600" />
                  The business goal or challenge you want to address.
                </li>
                <li className="flex gap-2">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-600" />
                  Any services or channels you are considering.
                </li>
                <li className="flex gap-2">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-600" />
                  Your preferred timing, if you have one.
                </li>
              </ul>
              <p className="mt-4 text-sm text-gray-600">
                Still deciding? Choose “Not sure yet” and we’ll start with your goals.
              </p>
            </div>

            <div className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-700">
                Explore Calsiter
              </p>
              <div className="mt-3 divide-y divide-gray-100">
                {[
                  ['Our services', '/services'],
                  ['Our portfolios', '/portfolios'],
                  ['Our process', '/our-process'],
                ].map(([label, href]) => (
                  <Link
                    key={href}
                    href={href}
                    className="flex items-center justify-between gap-3 py-3 text-sm font-semibold text-gray-800 transition hover:text-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                  >
                    {label}
                    <ArrowRight aria-hidden="true" size={16} className="text-rose-700" />
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </section>

        <section className="mt-10 rounded-3xl border border-gray-200 bg-gray-950 p-6 text-white sm:mt-12 sm:flex sm:items-center sm:justify-between sm:gap-8 sm:p-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-300">
              Get oriented first
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              See the work before choosing a direction.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-300">
              Browse Calsiter’s published projects and service areas to see where you might want to
              start.
            </p>
          </div>
          <Link
            href="/portfolios"
            className="mt-5 inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-white transition hover:border-white/40 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400 sm:mt-0"
          >
            View our portfolios
            <ArrowRight aria-hidden="true" size={17} />
          </Link>
        </section>
      </div>
    </div>
  );
}
