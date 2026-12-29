'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ContentCategory } from '@/lib/contentTaxonomy';

export function ContentCategoryCarousel({
  categories,
  selectedCategorySlug,
  onCategorySelect,
}: {
  categories: ContentCategory[];
  selectedCategorySlug: string | null;
  onCategorySelect: (slug: string) => void;
}) {
  const trackRef = useRef<HTMLUListElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
    categorySlug: string | null;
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
  }, [updateScrollButtons, categories.length]);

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
        ? event.target.closest<HTMLButtonElement>('[data-category-slug]')
        : null;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: track.scrollLeft,
      moved: false,
      categorySlug: target?.dataset.categorySlug ?? null,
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

    suppressClickRef.current = drag.moved || Boolean(drag.categorySlug);
    if (!drag.moved && drag.categorySlug) {
      onCategorySelect(drag.categorySlug);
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
          aria-label="Scroll topics left"
          className="absolute left-2 top-8 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-gray-600 shadow-lg transition-colors hover:bg-gray-50 lg:flex"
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
          aria-label="Scroll topics right"
          className="absolute right-2 top-8 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-gray-600 shadow-lg transition-colors hover:bg-gray-50 lg:flex"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m9 5 7 7-7 7" />
          </svg>
        </button>
      )}

      <div className="overflow-hidden px-2.5">
        <ul
          ref={trackRef}
          className={`flex w-full select-none gap-4 overflow-x-auto pt-2.5 lg:gap-12 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          style={{ scrollbarWidth: 'none', touchAction: 'pan-x pan-y', overscrollBehaviorX: 'contain' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          aria-label="Content categories"
        >
          {categories.map((category) => {
            const icon = category.media?.icon;
            const imageUrl =
              (typeof icon?.cloudinaryURL === 'string' && icon.cloudinaryURL) ||
              (typeof icon?.url === 'string' && icon.url);

            return (
              <li key={category.id} className="w-16 flex-none min-[1500px]:w-20">
                <button
                  type="button"
                  data-category-slug={category.slug}
                  aria-pressed={selectedCategorySlug === category.slug}
                  onClick={(event) => {
                    if (suppressClickRef.current && event.detail > 0) {
                      suppressClickRef.current = false;
                      return;
                    }
                    suppressClickRef.current = false;
                    onCategorySelect(category.slug);
                  }}
                  className="group flex w-full flex-col items-center space-y-2 rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
                >
                  <div
                    className={`relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-gray-100 text-lg font-semibold text-gray-500 transition-transform duration-200 group-hover:scale-105 min-[1500px]:h-20 min-[1500px]:w-20 ${selectedCategorySlug === category.slug ? 'ring-2 ring-rose-600 ring-offset-2' : ''}`}
                  >
                    {imageUrl ? (
                      <Image
                        src={imageUrl}
                        alt={icon?.alt || category.name}
                        fill
                        unoptimized
                        sizes="80px"
                        draggable={false}
                        className="rounded-full object-cover"
                      />
                    ) : (
                      <span aria-hidden="true">{category.name.charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  <span
                    className={`w-full whitespace-nowrap text-center text-xs font-medium leading-tight transition-colors group-hover:text-gray-900 min-[1500px]:text-sm ${selectedCategorySlug === category.slug ? 'text-rose-700' : 'text-gray-600'}`}
                  >
                    {category.name}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
