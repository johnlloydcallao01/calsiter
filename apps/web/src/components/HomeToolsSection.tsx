'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useRef, useState } from 'react';
import { ToolCard } from '@/components/ToolCard';
import type { PublishedTool } from '@/lib/tools';

const HOME_TOOL_LIMIT = 8;
const TOOLS_PER_SLIDE = 3;

export function HomeToolsSection({ tools }: { tools: PublishedTool[] }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  if (tools.length === 0) return null;
  const visibleTools = tools.slice(0, HOME_TOOL_LIMIT);
  const toolSlides: PublishedTool[][] = [];
  for (let index = 0; index < visibleTools.length; index += TOOLS_PER_SLIDE) {
    toolSlides.push(visibleTools.slice(index, index + TOOLS_PER_SLIDE));
  }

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
      id="business-tools"
      aria-labelledby="home-tools-title"
      className="scroll-mt-20 mb-[15px]"
    >
      <div className="mb-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id="home-tools-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
            Business Tools
          </h2>
          {tools.length > HOME_TOOL_LIMIT && (
            <Link
              href="/intelligence/tools"
              aria-label="View all business tools"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 lg:hidden"
            >
              <ChevronRight aria-hidden="true" size={22} />
            </Link>
          )}
        </div>
        <p className="mt-1 text-sm text-gray-600">
          Explore tools that support planning, creating, and growing your online presence.
        </p>
      </div>

      <div className="overflow-hidden lg:hidden">
        <ul
          ref={trackRef}
          className={`flex w-full snap-x snap-mandatory gap-2.5 overflow-x-auto py-1 ${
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
          aria-label="Business tools"
        >
          {toolSlides.map((slide, index) => (
            <li key={slide[0].id} className="w-[85%] flex-none snap-start last:w-full">
              <ul
                className="flex flex-col gap-2.5"
                aria-label={`Business tools slide ${index + 1}`}
              >
                {slide.map((tool) => (
                  <li key={tool.id}>
                    <ToolCard tool={tool} variant="row" />
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
      <div className="hidden grid-cols-2 gap-2.5 lg:grid lg:grid-cols-4">
        {visibleTools.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>
      {tools.length > HOME_TOOL_LIMIT && (
        <div className="mt-[10px] hidden justify-center lg:flex">
          <Link
            href="/tools"
            className="rounded-lg bg-gray-100 px-4 py-2 text-gray-900 transition-colors hover:bg-gray-200"
          >
            Show more
          </Link>
        </div>
      )}
    </section>
  );
}
