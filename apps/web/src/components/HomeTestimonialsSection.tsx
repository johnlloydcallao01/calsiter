'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import type { PublishedTestimonial } from '@/lib/testimonials';

const HOME_TESTIMONIAL_LIMIT = 8;

export function HomeTestimonialsSection({
  testimonials,
}: {
  testimonials: PublishedTestimonial[];
}) {
  const trackRef = useRef<HTMLUListElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  if (testimonials.length === 0) return null;
  const visibleTestimonials = testimonials.slice(0, HOME_TESTIMONIAL_LIMIT);

  const handlePointerDown = (event: React.PointerEvent<HTMLUListElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    if ((event.target as HTMLElement).closest('a, button, input, select, textarea')) return;
    const track = trackRef.current;
    if (!track) return;

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: track.scrollLeft,
      moved: false,
    };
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
    if (drag.moved) {
      track.scrollLeft = drag.startScrollLeft - (event.clientX - drag.startX);
    }
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLUListElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setIsDragging(false);
  };

  return (
    <section
      id="our-testimonials"
      aria-labelledby="home-testimonials-title"
      className="scroll-mt-20 mb-[15px]"
    >
      <div className="mb-5">
        <h2 id="home-testimonials-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
          Client Testimonials
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          See how thoughtful digital partnerships help businesses move forward.
        </p>
      </div>

      <div className="overflow-hidden px-2.5">
        <ul
          ref={trackRef}
          className={`flex w-full select-none gap-4 overflow-x-auto py-1 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          style={{
            scrollbarWidth: 'none',
            touchAction: 'pan-x pan-y',
            overscrollBehaviorX: 'contain',
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          aria-label="Client testimonials"
        >
          {visibleTestimonials.map((testimonial) => {
            const portrait =
              typeof testimonial.portrait === 'object' ? testimonial.portrait : null;
            const portraitUrl = portrait?.cloudinaryURL || portrait?.url;
            const relatedServices = (testimonial.relatedServices ?? []).flatMap((service) =>
              typeof service === 'number' ? [] : [service.name],
            );

            return (
              <li
                key={testimonial.id}
                className="w-[calc(100%-3rem)] flex-none snap-start sm:w-[calc(50%-2rem)]"
              >
                <article className="flex h-full flex-col justify-between rounded-2xl bg-[#111111] p-6 text-white shadow-sm sm:p-8">
                  <div>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 48 36"
                      className="mb-5 h-8 w-10 fill-[#d71c1a]"
                    >
                      <path d="M0 36V21.6C0 8.4 6.4 2 19.2 0v8.4c-6.4 1.6-9.6 5.2-9.6 10.8h9.6V36H0Zm28.8 0V21.6C28.8 8.4 35.2 2 48 0v8.4c-6.4 1.6-9.6 5.2-9.6 10.8H48V36H28.8Z" />
                    </svg>
                    <blockquote>
                      <p className="font-serif text-xl leading-relaxed sm:text-2xl">
                        “{testimonial.quote}”
                      </p>
                    </blockquote>
                    {relatedServices.length > 0 && (
                      <ul className="mt-6 flex flex-wrap gap-2" aria-label="Related services">
                        {relatedServices.map((service) => (
                          <li
                            key={service}
                            className="rounded-full border border-white/20 px-3 py-1 text-xs text-gray-200"
                          >
                            {service}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="mt-8 flex items-center gap-4 border-t border-white/15 pt-5">
                    {portraitUrl ? (
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-white/10">
                        <Image
                          src={portraitUrl}
                          alt={portrait?.alt || testimonial.attributionName}
                          fill
                          unoptimized
                          sizes="48px"
                          draggable={false}
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div
                        aria-hidden="true"
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#d71c1a] text-lg font-bold text-white"
                      >
                        {testimonial.attributionName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold">{testimonial.attributionName}</p>
                      {(testimonial.attributionRole || testimonial.organization) && (
                        <p className="mt-1 text-sm text-gray-300">
                          {[testimonial.attributionRole, testimonial.organization]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
          {testimonials.length > HOME_TESTIMONIAL_LIMIT && (
            <li className="w-[calc(100%-3rem)] flex-none snap-start sm:w-[calc(50%-2rem)]">
              <Link
                href="/testimonials"
                className="flex h-full min-h-80 items-center justify-center rounded-2xl border border-gray-200 bg-gray-50 p-8 text-center shadow-sm transition-colors hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
              >
                <span>
                  <span className="block text-xl font-bold text-gray-900">Show more</span>
                  <span className="mt-2 block text-sm text-gray-600">
                    View all testimonials
                  </span>
                </span>
              </Link>
            </li>
          )}
        </ul>
      </div>
    </section>
  );
}
