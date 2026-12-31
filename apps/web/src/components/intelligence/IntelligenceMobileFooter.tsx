'use client';

import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Database, FileBarChart, FolderKanban, Home, Menu, Upload, X } from 'lucide-react';
import Link from 'next/link';

const focusableSelector = 'a[href], button:not([disabled])';

function isPathActive(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(`${path}/`);
}

export function IntelligenceMobileFooter() {
  const pathname = usePathname();
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const workspaceTriggerRef = useRef<HTMLButtonElement>(null);
  const workspaceDialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const workspaceActive =
    isPathActive(pathname, '/intelligence/datasets') ||
    isPathActive(pathname, '/intelligence/projects');
  const homeActive = pathname === '/intelligence';
  const importActive = pathname === '/intelligence/import';
  const reportsActive = isPathActive(pathname, '/intelligence/reports');
  const moreActive = pathname === '/intelligence/menu';

  useEffect(() => {
    if (!workspaceOpen) return;

    const previousFocus = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const previousOverflow = document.body.style.overflow;
    const animationFrame = requestAnimationFrame(() => closeButtonRef.current?.focus());
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setWorkspaceOpen(false);
        return;
      }
      if (event.key !== 'Tab') return;

      const focusableElements =
        workspaceDialogRef.current?.querySelectorAll<HTMLElement>(focusableSelector);
      if (!focusableElements?.length) {
        event.preventDefault();
        workspaceDialogRef.current?.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelAnimationFrame(animationFrame);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [workspaceOpen]);

  const footerItemClass = (active: boolean) =>
    `flex min-w-0 flex-1 flex-col items-center justify-center p-1 transition-colors ${
      active ? 'text-gray-900' : 'text-gray-600'
    }`;
  const footerLabelClass = (active: boolean) =>
    `mt-1 max-w-full truncate text-[11px] font-medium leading-none ${
      active ? 'font-semibold text-gray-900' : 'text-gray-600'
    }`;

  return (
    <>
      <div
        data-theme-surface="mobile-footer"
        className="fixed bottom-0 left-0 right-0 z-50 h-[55px] border-t border-gray-200 bg-white md:hidden"
      >
        <nav aria-label="Intelligence mobile navigation" className="flex h-full items-center justify-around px-1">
          <Link
            href="/intelligence"
            aria-label="Home"
            aria-current={homeActive ? 'page' : undefined}
            className={footerItemClass(homeActive)}
          >
            <Home aria-hidden="true" className="h-5 w-5" />
            <span className={footerLabelClass(homeActive)}>Home</span>
          </Link>

          <button
            ref={workspaceTriggerRef}
            type="button"
            aria-label="Workspace"
            aria-haspopup="dialog"
            aria-expanded={workspaceOpen}
            aria-current={workspaceActive ? 'page' : undefined}
            onClick={() => setWorkspaceOpen(true)}
            className={footerItemClass(workspaceActive)}
          >
            <FolderKanban aria-hidden="true" className="h-5 w-5" />
            <span className={footerLabelClass(workspaceActive)}>Workspace</span>
          </button>

          <Link
            href="/intelligence/import"
            aria-label="Import"
            aria-current={importActive ? 'page' : undefined}
            className={footerItemClass(importActive)}
          >
            <span
              className={`-mt-2 flex h-10 w-10 items-center justify-center rounded-full border bg-white shadow-lg ${
                importActive
                  ? 'border-gray-300 bg-gray-100 text-gray-900'
                  : 'border-gray-200 text-gray-600'
              }`}
            >
              <Upload aria-hidden="true" className="h-5 w-5" />
            </span>
            <span className={footerLabelClass(importActive)}>Import</span>
          </Link>

          <Link
            href="/intelligence/reports"
            aria-label="Reports"
            aria-current={reportsActive ? 'page' : undefined}
            className={footerItemClass(reportsActive)}
          >
            <FileBarChart aria-hidden="true" className="h-5 w-5" />
            <span className={footerLabelClass(reportsActive)}>Reports</span>
          </Link>

          <Link
            href="/intelligence/menu"
            aria-label="More"
            aria-current={moreActive ? 'page' : undefined}
            className={footerItemClass(moreActive)}
          >
            <Menu aria-hidden="true" className="h-5 w-5" />
            <span className={footerLabelClass(moreActive)}>More</span>
          </Link>
        </nav>
      </div>

      {workspaceOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[60] flex items-end bg-black/40">
            <button
              type="button"
              aria-label="Close workspace menu"
              onClick={() => setWorkspaceOpen(false)}
              className="absolute inset-0"
            />
            <section
              ref={workspaceDialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="intelligence-workspace-menu-title"
              tabIndex={-1}
              className="relative max-h-[80dvh] w-full overflow-y-auto rounded-t-2xl border-t border-gray-200 bg-white px-4 pb-6 pt-3 shadow-xl"
            >
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-gray-300" />
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2
                    id="intelligence-workspace-menu-title"
                    className="text-lg font-semibold text-gray-950"
                  >
                    Workspace
                  </h2>
                  <p className="mt-1 text-sm text-gray-600">Open your saved work.</p>
                </div>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={() => setWorkspaceOpen(false)}
                  aria-label="Close workspace menu"
                  className="grid h-10 w-10 place-items-center rounded-full text-gray-600 transition hover:bg-gray-100"
                >
                  <X aria-hidden="true" className="h-5 w-5" />
                </button>
              </div>
              <nav aria-label="Workspace pages" className="space-y-2">
                <Link
                  href="/intelligence/datasets"
                  aria-current={isPathActive(pathname, '/intelligence/datasets') ? 'page' : undefined}
                  onClick={() => setWorkspaceOpen(false)}
                  className="flex items-center gap-3 rounded-xl border border-gray-200 p-3 transition hover:border-rose-200 hover:bg-rose-50/50"
                >
                  <Database aria-hidden="true" className="h-5 w-5 shrink-0 text-gray-600" />
                  <span>
                    <span className="block font-semibold text-gray-900">My datasets</span>
                    <span className="mt-0.5 block text-sm text-gray-600">
                      Browse and analyze saved datasets.
                    </span>
                  </span>
                </Link>
                <Link
                  href="/intelligence/projects"
                  aria-current={isPathActive(pathname, '/intelligence/projects') ? 'page' : undefined}
                  onClick={() => setWorkspaceOpen(false)}
                  className="flex items-center gap-3 rounded-xl border border-gray-200 p-3 transition hover:border-rose-200 hover:bg-rose-50/50"
                >
                  <FolderKanban aria-hidden="true" className="h-5 w-5 shrink-0 text-gray-600" />
                  <span>
                    <span className="block font-semibold text-gray-900">My projects</span>
                    <span className="mt-0.5 block text-sm text-gray-600">
                      Organize related datasets and reports.
                    </span>
                  </span>
                </Link>
              </nav>
            </section>
          </div>,
          document.body,
        )}
    </>
  );
}
