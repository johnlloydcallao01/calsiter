import Link from 'next/link';
import { ArrowUpRight, Layers } from 'lucide-react';
import { getIcon } from '@/utils';
import { legalLinks, sidebarMenuGroups } from '@/lib/sidebarNavigation';
import { MemberProfileMenuSection } from '@/components/preferences/MemberProfileMenuSection';

export const metadata = {
  title: 'Menu | Calsiter',
  description:
    'Explore Calsiter services, company information, business tools, resources, and support.',
};

function getGroupId(label: string) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

export default function MenuPage() {
  return (
    <div className="p-[10px]">
      <header className="relative isolate overflow-hidden rounded-3xl bg-gray-950 p-6 text-white shadow-sm sm:p-9">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-rose-700/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-44 left-1/3 h-72 w-72 rounded-full bg-indigo-500/10 blur-3xl"
        />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-rose-200">
            <Layers aria-hidden="true" size={14} />
            Explore Calsiter
          </span>
          <h1 className="mt-5 max-w-3xl text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
            Everything you need, <span className="text-rose-300">all in one place.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-gray-300 sm:text-base">
            Find services, practical resources, company information, and support. Choose a
            destination below to get started.
          </p>
          <nav aria-label="Menu sections" className="mt-7 flex flex-wrap gap-2">
            {sidebarMenuGroups.map((group) => (
              <a
                key={group.label}
                href={`#${getGroupId(group.label)}`}
                className="rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-medium text-gray-200 transition hover:border-rose-300/50 hover:bg-rose-500/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300"
              >
                {group.label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <div className="mt-5 sm:mt-6">
        <MemberProfileMenuSection />
      </div>

      <div className="mt-10 space-y-10 sm:mt-12 sm:space-y-12">
        {sidebarMenuGroups.map((group, groupIndex) => (
          <section
            key={group.label}
            id={getGroupId(group.label)}
            aria-labelledby={`${getGroupId(group.label)}-title`}
            className="scroll-mt-24"
          >
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-xs font-bold tracking-wide text-rose-700">
                {String(groupIndex + 1).padStart(2, '0')}
              </span>
              <div className="min-w-0 flex-1">
                <h2
                  id={`${getGroupId(group.label)}-title`}
                  className="text-lg font-bold tracking-tight text-gray-950 sm:text-xl"
                >
                  {group.label}
                </h2>
              </div>
              <span className="text-xs font-medium text-gray-500">
                {group.items.length} {group.items.length === 1 ? 'destination' : 'destinations'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {group.items.map((item, itemIndex) =>
                item.label === 'Legal' ? (
                  <article
                    key={item.label}
                    className={`h-full rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-rose-200 hover:shadow-md ${
                      group.items.length % 2 === 1 && itemIndex === group.items.length - 1
                        ? 'col-span-2'
                        : ''
                    }`}
                  >
                    <div className="flex flex-col items-start">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                        {getIcon(item.icon)}
                      </span>
                      <div className="mt-3 min-w-0">
                        <h3 className="font-semibold text-gray-950">{item.label}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-gray-600">
                          {item.description}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 space-y-1 border-t border-gray-100 pt-3">
                      {legalLinks.map((legalLink) => (
                        <Link
                          key={legalLink.href}
                          href={legalLink.href}
                          className="group/link flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 hover:text-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
                        >
                          {legalLink.label}
                          <ArrowUpRight
                            aria-hidden="true"
                            size={15}
                            className="shrink-0 text-gray-400 transition group-hover/link:text-rose-700"
                          />
                        </Link>
                      ))}
                    </div>
                  </article>
                ) : (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`group flex h-full min-h-36 flex-col items-start rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-rose-200 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 ${
                      group.items.length % 2 === 1 && itemIndex === group.items.length - 1
                        ? 'col-span-2'
                        : ''
                    }`}
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gray-50 text-gray-700 transition group-hover:bg-rose-50 group-hover:text-rose-700">
                      {getIcon(item.icon)}
                    </span>
                    <span className="mt-3 w-full min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-gray-950">{item.label}</span>
                        <ArrowUpRight
                          aria-hidden="true"
                          size={16}
                          className="shrink-0 text-gray-400 transition group-hover:text-rose-700"
                        />
                      </span>
                      <span className="mt-1 block text-sm leading-relaxed text-gray-600">
                        {item.description}
                      </span>
                    </span>
                  </Link>
                ),
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
