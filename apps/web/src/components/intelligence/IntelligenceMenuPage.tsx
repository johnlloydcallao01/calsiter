import Link from 'next/link';
import { INTELLIGENCE_NAVIGATION } from '@/lib/intelligence/navigation';

export function IntelligenceMenuPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header className="rounded-2xl bg-gray-950 p-5 text-white shadow-sm sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-rose-300">
          OpenMetric
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          Explore your workspace
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-300">
          Jump to a workspace, discovery, or resource page.
        </p>
      </header>

      {INTELLIGENCE_NAVIGATION.map((group) => (
        <section
          key={group.label}
          aria-labelledby={`intelligence-menu-${group.label.toLowerCase()}`}
        >
          <h2
            id={`intelligence-menu-${group.label.toLowerCase()}`}
            className="mb-3 text-lg font-semibold text-gray-950"
          >
            {group.label}
          </h2>
          <nav aria-label={`${group.label} pages`} className="grid gap-3 sm:grid-cols-2">
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex min-h-24 items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-rose-200 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-gray-50 text-gray-700 transition group-hover:bg-rose-50 group-hover:text-rose-700">
                    <Icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="font-semibold text-gray-900">{item.label}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-gray-600">
                      {item.description}
                    </span>
                  </span>
                </Link>
              );
            })}
          </nav>
        </section>
      ))}
    </div>
  );
}
