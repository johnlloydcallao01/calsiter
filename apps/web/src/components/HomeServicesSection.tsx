'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useRef, useState } from 'react';
import type { PublishedService } from '@/lib/services';

const HOME_SERVICE_LIMIT = 8;

export function HomeServicesSection({ services }: { services: PublishedService[] }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  if (services.length === 0) return null;
  const visibleServices = services.slice(0, HOME_SERVICE_LIMIT);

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
      id="our-services"
      aria-labelledby="home-services-title"
      className="scroll-mt-20 mb-[15px]"
    >
      <div className="mb-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id="home-services-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
            Our Services
          </h2>
          {services.length > HOME_SERVICE_LIMIT && (
            <Link
              href="/services"
              aria-label="View all services"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 lg:hidden"
            >
              <ChevronRight aria-hidden="true" size={22} />
            </Link>
          )}
        </div>
        <p className="mt-1 text-sm text-gray-600">
          Digital support to help your business build, maintain, and grow its online presence.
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
          aria-label="Our services"
        >
          {visibleServices.map((service) => {
            const image =
              typeof service.featuredImage === 'object' ? service.featuredImage : null;
            const imageUrl = image?.cloudinaryURL || image?.url;

            return (
              <li
                key={service.id}
                className={`flex-none ${
                  visibleServices.length > 1
                    ? 'w-[calc(100%-3rem)] sm:w-[calc(50%-0.3125rem)] lg:w-auto'
                    : 'w-full lg:w-auto'
                }`}
              >
                <Link
                  href={`/services/${encodeURIComponent(service.slug)}`}
                  className="block h-full rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
                  aria-label={`View ${service.name}`}
                >
                  <article className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md">
                    {imageUrl && (
                      <div className="relative aspect-[4/5] w-full bg-gray-100">
                        <Image
                          src={imageUrl}
                          alt={image?.alt || service.name}
                          fill
                          unoptimized
                          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw"
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div className="flex h-full flex-col p-4">
                      <h3 className="line-clamp-2 text-lg font-semibold leading-snug text-gray-900">
                        {service.name}
                      </h3>
                      {service.shortDescription && (
                        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-gray-600">
                          {service.shortDescription}
                        </p>
                      )}
                    </div>
                  </article>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      {services.length > HOME_SERVICE_LIMIT && (
        <div className="mt-[10px] hidden justify-center lg:flex">
          <Link
            href="/services"
            className="rounded-lg bg-gray-100 px-4 py-2 text-gray-900 transition-colors hover:bg-gray-200"
          >
            Show more
          </Link>
        </div>
      )}
    </section>
  );
}
