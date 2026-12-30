'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useRef, useState } from 'react';
import type { PublishedCaseStudy } from '@/lib/caseStudies';

const HOME_CASE_STUDY_LIMIT = 8;

export function HomeCaseStudiesSection({
  caseStudies,
}: {
  caseStudies: PublishedCaseStudy[];
}) {
  const trackRef = useRef<HTMLUListElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  if (caseStudies.length === 0) return null;
  const visibleCaseStudies = caseStudies.slice(0, HOME_CASE_STUDY_LIMIT);

  const handlePointerDown = (event: React.PointerEvent<HTMLUListElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;

    const track = trackRef.current;
    if (!track || track.scrollWidth <= track.clientWidth) return;

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: track.scrollLeft,
      moved: false,
    };
    suppressClickRef.current = false;
    setIsDragging(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLUListElement>) => {
    const drag = dragRef.current;
    const track = trackRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !track) return;

    if (!drag.moved && Math.abs(event.clientX - drag.startX) > 4) {
      drag.moved = true;
      track.setPointerCapture(event.pointerId);
    }
    if (drag.moved) {
      track.scrollLeft = drag.startScrollLeft - (event.clientX - drag.startX);
    }
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLUListElement>) => {
    const drag = dragRef.current;
    if (drag?.pointerId !== event.pointerId) return;

    suppressClickRef.current = drag.moved;
    dragRef.current = null;
    setIsDragging(false);
  };

  return (
    <section
      id="case-studies"
      aria-labelledby="home-case-studies-title"
      className="scroll-mt-20 mb-[15px]"
    >
      <div className="mb-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id="home-case-studies-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
            Case Studies
          </h2>
          {caseStudies.length > HOME_CASE_STUDY_LIMIT && (
            <Link
              href="/case-studies"
              aria-label="View all case studies"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 lg:hidden"
            >
              <ChevronRight aria-hidden="true" size={22} />
            </Link>
          )}
        </div>
        <p className="mt-1 text-sm text-gray-600">
          Illustrative examples of digital strategy and execution. Client profiles and outcomes are
          fictional.
        </p>
      </div>

      <div className="overflow-hidden">
        <ul
          ref={trackRef}
          className={`flex w-full gap-2.5 overflow-x-auto py-1 lg:grid lg:grid-cols-4 lg:overflow-visible lg:cursor-default ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{
            scrollbarWidth: 'none',
            touchAction: 'pan-x pan-y',
            overscrollBehaviorX: 'contain',
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onClickCapture={(event) => {
            if (!suppressClickRef.current || event.detail === 0) return;
            event.preventDefault();
            event.stopPropagation();
            suppressClickRef.current = false;
          }}
          aria-label="Case studies"
        >
          {visibleCaseStudies.map((caseStudy) => {
            const image =
              typeof caseStudy.featuredImage === 'object' ? caseStudy.featuredImage : null;
            const imageUrl = image?.cloudinaryURL || image?.url;
            const relatedServices = (caseStudy.relatedServices ?? []).flatMap((service) =>
              typeof service === 'number' ? [] : [service.name],
            );
            const featuredResult = caseStudy.results?.[0];

            return (
              <li
                key={caseStudy.id}
                className={`flex-none ${
                  visibleCaseStudies.length > 1
                    ? 'w-[calc(100%-3rem)] sm:w-[calc(50%-0.3125rem)] lg:w-auto'
                    : 'w-full lg:w-auto'
                }`}
              >
                <Link
                  href={`/case-studies/${encodeURIComponent(caseStudy.slug)}`}
                  className="block h-full rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
                  aria-label={`View ${caseStudy.title}`}
                >
                  <article className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md">
                    {imageUrl && (
                      <div className="relative aspect-[16/9] w-full bg-gray-100">
                        <Image
                          src={imageUrl}
                          alt={image?.alt || caseStudy.title}
                          fill
                          unoptimized
                          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw"
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div className="flex h-full flex-col p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">
                        Illustrative sample
                      </p>
                      <p className="mt-2 text-xs font-medium text-gray-500">
                        {caseStudy.industry}
                      </p>
                      <h3 className="mt-1 line-clamp-2 text-lg font-semibold leading-snug text-gray-900">
                        {caseStudy.title}
                      </h3>
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-gray-600">
                        {caseStudy.executiveSummary}
                      </p>
                      {featuredResult && (
                        <p className="mt-3 border-l-2 border-rose-600 pl-3 text-sm text-gray-700">
                          <span className="font-semibold">{featuredResult.metric}: </span>
                          {featuredResult.value}
                        </p>
                      )}
                      {relatedServices.length > 0 && (
                        <ul
                          className="mt-auto flex flex-wrap gap-1.5 pt-3"
                          aria-label="Related services"
                        >
                          {relatedServices.map((service) => (
                            <li
                              key={service}
                              className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-700"
                            >
                              {service}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </article>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      {caseStudies.length > HOME_CASE_STUDY_LIMIT && (
        <div className="mt-[10px] hidden justify-center lg:flex">
          <Link
            href="/case-studies"
            className="rounded-lg bg-gray-100 px-4 py-2 text-gray-900 transition-colors hover:bg-gray-200"
          >
            Show more
          </Link>
        </div>
      )}
    </section>
  );
}
