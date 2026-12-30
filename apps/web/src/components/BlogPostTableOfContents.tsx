'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { MouseEvent } from 'react';
import type { BlogHeading } from '@/lib/blogTableOfContents';

function navigateToHeading(event: MouseEvent<HTMLAnchorElement>, id: string) {
  event.preventDefault();
  const target = document.getElementById(id);
  if (!target) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({
    behavior: prefersReducedMotion ? 'auto' : 'smooth',
    block: 'start',
  });
  window.history.pushState(null, '', `#${id}`);
}

type TableOfContentsItem = {
  id: string;
  title: string;
  level: number;
  children: TableOfContentsItem[];
};

function buildItems(title: string, headings: BlogHeading[]): TableOfContentsItem[] {
  const root: TableOfContentsItem = {
    id: 'article-title',
    title,
    level: 1,
    children: [],
  };
  let currentH2: TableOfContentsItem | null = null;

  for (const heading of headings) {
    if (heading.level === 2) {
      currentH2 = { ...heading, children: [] };
      root.children.push(currentH2);
      continue;
    }
    if (heading.level > 2 && currentH2) {
      currentH2.children.push({ ...heading, children: [] });
    }
  }

  return [root];
}

function TocDetails({
  item,
  activeId,
}: {
  item: TableOfContentsItem;
  activeId: string;
}) {
  const [open, setOpen] = useState(true);

  return (
    <div className="group">
      <div className="grid grid-cols-[28px_minmax(0,1fr)] items-center">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          className="flex h-9 w-7 cursor-pointer items-center justify-center rounded-md text-gray-500 hover:bg-gray-50"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className={`h-4 w-4 fill-none stroke-current transition-transform ${open ? 'rotate-90' : ''}`}
          >
            <path d="m7.5 4.5 5 5.5-5 5.5" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <a
          href={`#${item.id}`}
          onClick={(event) => navigateToHeading(event, item.id)}
          data-toc-id={item.id}
          aria-current={activeId === item.id ? 'location' : undefined}
          className={`block rounded-md px-2 py-2 text-sm font-semibold transition-colors ${
            activeId === item.id
            ? 'bg-gray-100 text-gray-900'
              : 'text-gray-800 hover:bg-gray-50 hover:text-rose-700'
          }`}
        >
          {item.title}
        </a>
      </div>
      {open && (
        <ol className="ml-7 mt-1 border-l border-gray-200 pl-3">
          {item.children.map((child) => (
            <li key={child.id}>
              <a
                href={`#${child.id}`}
                onClick={(event) => navigateToHeading(event, child.id)}
                data-toc-id={child.id}
                aria-current={activeId === child.id ? 'location' : undefined}
                className={`block rounded-r-md py-1.5 text-sm leading-relaxed transition-colors ${
                  activeId === child.id
                    ? 'bg-gray-50 font-semibold text-gray-900'
                    : 'text-gray-600 hover:text-rose-700'
                }`}
                style={{ paddingLeft: `${Math.max(0, child.level - 3) * 10}px` }}
              >
                {child.title}
              </a>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function TableOfContentsLinks({
  items,
  activeId,
}: {
  items: TableOfContentsItem[];
  activeId: string;
}) {
  return (
    <div className="space-y-2">
      {items.map((item) => {
        if (item.level === 1) {
          return (
            <div key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={(event) => navigateToHeading(event, item.id)}
                data-toc-id={item.id}
                aria-current={activeId === item.id ? 'location' : undefined}
                className={`block rounded-md px-2 py-2 text-sm font-semibold transition-colors ${
                  activeId === item.id
                    ? 'bg-gray-100 text-gray-900'
                    : 'text-gray-900 hover:bg-gray-50 hover:text-rose-700'
                }`}
              >
                {item.title}
              </a>
              {item.children.length > 0 && (
                <div className="mt-1">
                  <TableOfContentsLinks items={item.children} activeId={activeId} />
                </div>
              )}
            </div>
          );
        }

        return item.children.length > 0 ? (
          <TocDetails key={item.id} item={item} activeId={activeId} />
        ) : (
          <a
            key={item.id}
            href={`#${item.id}`}
            onClick={(event) => navigateToHeading(event, item.id)}
            data-toc-id={item.id}
            aria-current={activeId === item.id ? 'location' : undefined}
            className={`block rounded-md px-2 py-2 text-sm font-semibold transition-colors ${
              activeId === item.id
                ? 'bg-gray-100 text-gray-900'
                : 'text-gray-800 hover:bg-gray-50 hover:text-rose-700'
            }`}
          >
            {item.title}
          </a>
        );
      })}
    </div>
  );
}

export function DetailPageTableOfContents({
  title,
  headings,
  variant = 'responsive',
}: {
  title: string;
  headings: BlogHeading[];
  variant?: 'responsive' | 'sidebar';
}) {
  const isSidebar = variant === 'sidebar';
  const items = buildItems(title, headings);
  const [activeId, setActiveId] = useState('article-title');
  const desktopSidebarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const targets = ['article-title', ...headings.map((heading) => heading.id)]
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);
    if (targets.length === 0) return;

    const updateActiveHeading = () => {
      const readingLine = Math.min(window.innerHeight * 0.28, 160);
      let current = targets[0];
      for (const target of targets) {
        if (target.getBoundingClientRect().top <= readingLine) current = target;
        else break;
      }
      if (current?.id) setActiveId(current.id);
    };

    updateActiveHeading();
    window.addEventListener('scroll', updateActiveHeading, { passive: true });
    window.addEventListener('resize', updateActiveHeading);
    return () => {
      window.removeEventListener('scroll', updateActiveHeading);
      window.removeEventListener('resize', updateActiveHeading);
    };
  }, [headings]);

  useEffect(() => {
    const sidebar = desktopSidebarRef.current;
    if (!sidebar) return;
    const activeLink = sidebar.querySelector<HTMLElement>(
      `[data-toc-id="${CSS.escape(activeId)}"]`,
    );
    if (!activeLink) return;
    const sidebarRect = sidebar.getBoundingClientRect();
    const linkRect = activeLink.getBoundingClientRect();
    if (linkRect.top < sidebarRect.top + 8) {
      sidebar.scrollBy({ top: linkRect.top - sidebarRect.top - 8, behavior: 'smooth' });
    } else if (linkRect.bottom > sidebarRect.bottom - 8) {
      sidebar.scrollBy({ top: linkRect.bottom - sidebarRect.bottom + 8, behavior: 'smooth' });
    }
  }, [activeId]);

  return (
    <aside
      aria-label="Article navigation"
      className={isSidebar ? 'h-full bg-white' : 'hidden px-[10px] pt-[10px] md:block lg:px-0 lg:pt-0'}
    >
      {!isSidebar && (
        <details className="hidden rounded-lg border border-gray-200 bg-white p-3 shadow-sm md:block lg:hidden">
          <summary className="cursor-pointer text-sm font-semibold text-gray-900">
            On this page
          </summary>
          <Link
            href="/"
            className="mt-3 flex items-center gap-2 rounded-md px-2 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50 hover:text-rose-700"
          >
            Home
          </Link>
          <nav aria-label="Table of contents" className="mt-3">
            <TableOfContentsLinks
              items={items}
              activeId={activeId}
            />
          </nav>
        </details>
      )}

      <div
        ref={desktopSidebarRef}
        className={
          isSidebar
            ? 'h-full overflow-y-auto bg-white p-3'
            : 'sticky top-16 hidden h-[calc(100vh-4rem)] overflow-y-auto border-r border-gray-200 bg-white p-3 lg:block'
        }
        style={{ scrollbarWidth: 'thin', scrollbarColor: '#cbd5e1 transparent' }}
      >
        <Link
          href="/"
          className="mx-3 mb-2 flex items-center gap-2 rounded-md px-2 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50 hover:text-rose-700"
        >
          Home
        </Link>
        <h2 className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
          On this page
        </h2>
        <nav aria-label="Table of contents" className="px-3">
          <TableOfContentsLinks items={items} activeId={activeId} />
        </nav>
      </div>
    </aside>
  );
}

export const BlogPostTableOfContents = DetailPageTableOfContents;
