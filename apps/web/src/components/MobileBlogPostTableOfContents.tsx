'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, X } from 'lucide-react';
import {
  BlogPostTableOfContents,
} from '@/components/BlogPostTableOfContents';
import type { BlogHeading } from '@/lib/blogTableOfContents';

export function MobileBlogPostTableOfContents({
  title,
  headings,
}: {
  title: string;
  headings: BlogHeading[];
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      triggerRef.current?.focus();
    };
  }, [open]);

  const closeAfterNavigation = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target instanceof Element && event.target.closest('a[data-toc-id]')) {
      setOpen(false);
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open table of contents"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 md:hidden"
      >
        <BookOpen aria-hidden="true" className="h-4 w-4" />
      </button>

      {open && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-article-toc-title"
          className="fixed inset-0 z-[2147483647] flex h-[100dvh] w-full flex-col bg-white"
        >
          <header className="flex shrink-0 items-center justify-between border-b border-gray-200 px-4 py-3">
            <h2 id="mobile-article-toc-title" className="text-base font-semibold text-gray-900">
              Table of contents
            </h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close table of contents"
              className="grid h-10 w-10 place-items-center rounded-full text-gray-600 transition-colors hover:bg-gray-100"
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </button>
          </header>
          <div className="min-h-0 flex-1" onClick={closeAfterNavigation}>
            <BlogPostTableOfContents title={title} headings={headings} variant="sidebar" />
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
