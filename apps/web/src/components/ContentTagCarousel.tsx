'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ContentTag } from '@/lib/contentTaxonomy';

export function ContentTagCarousel({
  tags,
  selectedTagSlug,
  onTagSelect,
}: {
  tags: ContentTag[];
  selectedTagSlug: string | null;
  onTagSelect: (slug: string) => void;
}) {
  const trackRef = useRef<HTMLUListElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
    tagSlug: string | null;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const updateScrollButtons = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    setCanScrollLeft(track.scrollLeft > 1);
    setCanScrollRight(track.scrollLeft + track.clientWidth < track.scrollWidth - 1);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const observer = new ResizeObserver(updateScrollButtons);
    observer.observe(track);
    track.addEventListener('scroll', updateScrollButtons, { passive: true });
    updateScrollButtons();

    return () => {
      observer.disconnect();
      track.removeEventListener('scroll', updateScrollButtons);
    };
  }, [updateScrollButtons, tags.length]);

  const scroll = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;

    track.scrollBy({
      left: direction * Math.round(track.clientWidth * 0.7),
      behavior: 'smooth',
    });
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLUListElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;

    const track = trackRef.current;
    if (!track) return;

    const target =
      event.target instanceof Element
        ? event.target.closest<HTMLButtonElement>('[data-tag-slug]')
        : null;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: track.scrollLeft,
      moved: false,
      tagSlug: target?.dataset.tagSlug ?? null,
    };
    suppressClickRef.current = false;
    track.setPointerCapture(event.pointerId);
    setIsDragging(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLUListElement>) => {
    const drag = dragRef.current;
    const track = trackRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !track) return;

    if (Math.abs(event.clientX - drag.startX) > 4) {
      drag.moved = true;
    }
    track.scrollLeft = drag.startScrollLeft - (event.clientX - drag.startX);
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLUListElement>) => {
    const drag = dragRef.current;
    if (drag?.pointerId !== event.pointerId) return;

    suppressClickRef.current = drag.moved || Boolean(drag.tagSlug);
    if (!drag.moved && drag.tagSlug) {
      onTagSelect(drag.tagSlug);
    }
    dragRef.current = null;
    setIsDragging(false);
  };

  return (
    <div className="relative">
      {canScrollLeft && (
        <button
          type="button"
          onClick={() => scroll(-1)}
          aria-label="Scroll content tags left"
          className="absolute left-2 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-gray-600 shadow-lg transition-colors hover:bg-gray-50 lg:flex"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m15 19-7-7 7-7" />
          </svg>
        </button>
      )}
      {canScrollRight && (
        <button
          type="button"
          onClick={() => scroll(1)}
          aria-label="Scroll content tags right"
          className="absolute right-2 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-gray-600 shadow-lg transition-colors hover:bg-gray-50 lg:flex"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m9 5 7 7-7 7" />
          </svg>
        </button>
      )}

      <div className="overflow-hidden px-2.5">
        <ul
          ref={trackRef}
          className={`flex w-full select-none gap-2 overflow-x-auto py-1 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          style={{ scrollbarWidth: 'none', touchAction: 'pan-x pan-y', overscrollBehaviorX: 'contain' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          aria-label="Content tags"
        >
          {tags.map((tag) => (
            <li key={tag.id} className="flex-none">
              <button
                type="button"
                data-tag-slug={tag.slug}
                aria-pressed={selectedTagSlug === tag.slug}
                onClick={(event) => {
                  if (suppressClickRef.current && event.detail > 0) {
                    suppressClickRef.current = false;
                    return;
                  }
                  suppressClickRef.current = false;
                  onTagSelect(tag.slug);
                }}
                className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 ${
                  selectedTagSlug === tag.slug
                    ? 'bg-gray-900 text-white hover:bg-gray-800'
                    : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
                }`}
              >
                {tag.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
