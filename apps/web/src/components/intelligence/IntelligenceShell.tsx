'use client';

import {
  ArrowLeft,
  Activity,
  BookOpen,
  Database,
  FileBarChart,
  FolderKanban,
  Home,
  HelpCircle,
  Menu,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useIntelligenceStore } from '@/lib/intelligence/store';

const navigation = [
  {
    label: 'Workspace',
    items: [
      { label: 'Home', href: '/intelligence', icon: Home, exact: true },
      { label: 'My datasets', href: '/intelligence/datasets', icon: Database },
      { label: 'My projects', href: '/intelligence/projects', icon: FolderKanban },
      { label: 'Import data', href: '/intelligence/import', icon: Activity },
    ],
  },
  {
    label: 'Discover',
    items: [
      { label: 'Explore samples', href: '/intelligence/explore', icon: Sparkles },
      { label: 'Templates', href: '/intelligence/templates', icon: BookOpen },
      { label: 'Data tools', href: '/intelligence/tools', icon: Wrench },
      { label: 'Reports', href: '/intelligence/reports', icon: FileBarChart },
    ],
  },
  {
    label: 'Resources',
    items: [
      { label: 'Help', href: '/intelligence/help', icon: HelpCircle },
      { label: 'Privacy', href: '/intelligence/privacy', icon: ShieldCheck },
    ],
  },
];

export function IntelligenceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const expanded = sidebarOpen || mobileOpen;
  const initialize = useIntelligenceStore((state) => state.initialize);
  const isLoading = useIntelligenceStore((state) => state.isLoading);
  const isReady = useIntelligenceStore((state) => state.isReady);
  const storageError = useIntelligenceStore((state) => state.error);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const sidebar = (
    <div className="flex h-full flex-col">
      <nav
        aria-label="OpenMetric navigation"
        className={`flex-1 space-y-4 overflow-y-auto py-4 ${expanded ? 'px-3' : 'px-2'}`}
      >
        {navigation.map((group) => (
          <div key={group.label}>
            {expanded && (
              <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                {group.label}
              </p>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const active = 'exact' in item && item.exact
                  ? pathname === item.href
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    title={expanded ? undefined : item.label}
                    className={`flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      expanded ? 'gap-3' : 'justify-center'
                    } ${
                      active
                        ? 'bg-gray-100 text-gray-900'
                        : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                    }`}
                  >
                    <Icon aria-hidden="true" className="h-[18px] w-[18px] shrink-0" />
                    <span className={expanded ? '' : 'sr-only'}>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-gray-200 p-3">
        <div className={`flex items-center text-xs text-gray-500 ${expanded ? 'gap-2' : 'justify-center'}`}>
          <span className={`h-2 w-2 rounded-full ${storageError ? 'bg-rose-400' : 'bg-emerald-400'}`} />
          {expanded && (
            <span>{storageError ? 'Local storage issue' : isLoading ? 'Opening local workspace…' : isReady ? 'Saved on this device' : 'Local workspace'}</span>
          )}
        </div>
        <Link
          href="/"
          title={expanded ? undefined : 'Back to Calsiter'}
          className={`mt-2 flex items-center rounded-lg px-2 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900 ${
            expanded ? 'gap-2' : 'justify-center'
          }`}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {expanded && <span>Back to Calsiter</span>}
        </Link>
      </div>
    </div>
  );

  return (
    <div data-theme-surface="intelligence" className="min-h-screen bg-gray-50 text-gray-900">
      <header className="fixed left-0 right-0 top-0 z-50 flex h-14 items-center justify-between border-b border-gray-200 bg-white px-3 lg:sticky lg:top-0 lg:h-[65px] lg:px-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setSidebarOpen((open) => !open)}
            className="hidden rounded-full p-2 text-gray-800 transition-colors hover:bg-gray-100 lg:block"
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-expanded={sidebarOpen}
          >
            <Menu className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="rounded-full p-2 text-gray-800 transition-colors hover:bg-gray-100 lg:hidden"
            aria-label={mobileOpen ? 'Close OpenMetric navigation' : 'Open OpenMetric navigation'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Link href="/" aria-label="Calsiter home" className="shrink-0">
            <Image
              src="/full-text-logo.webp?v=b175e4886a45"
              alt="Calsiter"
              width={400}
              height={100}
              priority
              className="h-10 w-auto object-contain lg:h-12"
            />
          </Link>
          <span className="hidden h-8 border-l border-gray-200 sm:block" />
          <span className="hidden text-sm font-semibold text-rose-700 sm:block">
            OpenMetric
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-gray-600">
          <span className="hidden h-2 w-2 rounded-full bg-emerald-500 sm:block" />
          <span>Your data, your device</span>
        </div>
      </header>
      <aside className={`fixed bottom-0 left-0 top-[65px] z-40 hidden border-r border-gray-200 bg-white lg:block ${
        sidebarOpen ? 'w-60' : 'w-20'
      }`}>
        {sidebar}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation backdrop"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-black/40"
          />
          <aside className="absolute bottom-0 left-0 top-14 w-[min(19rem,88vw)] border-r border-gray-200 bg-white shadow-xl">
            {sidebar}
          </aside>
        </div>
      )}
      <div className={`min-h-screen pt-14 lg:pt-0 ${sidebarOpen ? 'lg:ml-60' : 'lg:ml-20'}`}>
        {storageError && (
          <div role="alert" className="border-b border-rose-200 bg-rose-50 px-[10px] py-3 text-sm text-rose-800">
            <strong className="font-semibold">Local storage could not be opened.</strong> {storageError}
            <button
              type="button"
              onClick={() => void initialize()}
              className="ml-2 font-semibold underline underline-offset-2"
            >
              Retry
            </button>
          </div>
        )}
        <main className="min-h-[calc(100vh-3.5rem)] px-[10px] py-[10px] lg:min-h-[calc(100vh-4.0625rem)]">
          {children}
        </main>
        <footer className="border-t border-gray-200 bg-white px-[10px] py-4 text-center text-xs text-gray-500">
          OpenMetric v0.1 · Local by default · Optional AI sends questions and aggregate evidence to Google ·{' '}
          <Link href="/intelligence/privacy" className="font-medium text-rose-700 hover:underline">
            Data and privacy
          </Link>
        </footer>
      </div>
    </div>
  );
}
