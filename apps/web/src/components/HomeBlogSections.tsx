'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useRef, useState } from 'react';
import { ContentCategoryCarousel } from '@/components/ContentCategoryCarousel';
import { ContentTagCarousel } from '@/components/ContentTagCarousel';
import { BlogPostCard } from '@/components/BlogPostCard';
import type { BlogPost } from '@/lib/blogPosts';
import type { ContentCategory, ContentTag } from '@/lib/contentTaxonomy';

const HOME_POST_LIMIT = 8;

export function HomeBlogSections({
  categories,
  tags,
  posts,
  selectedCategorySlug,
  selectedTagSlug,
  onCategorySelect,
  onTagSelect,
}: {
  categories: ContentCategory[];
  tags: ContentTag[];
  posts: BlogPost[];
  selectedCategorySlug: string | null;
  selectedTagSlug: string | null;
  onCategorySelect: (slug: string) => void;
  onTagSelect: (slug: string) => void;
}) {
  const postTrackRef = useRef<HTMLUListElement>(null);
  const postDragRef = useRef<{
    pointerId: number;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  } | null>(null);
  const suppressPostClickRef = useRef(false);
  const [isDraggingPosts, setIsDraggingPosts] = useState(false);
  const visiblePosts = posts.slice(0, HOME_POST_LIMIT);

  const handlePostPointerDown = (event: React.PointerEvent<HTMLUListElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;

    const track = postTrackRef.current;
    if (!track || track.scrollWidth <= track.clientWidth) return;

    postDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: track.scrollLeft,
      moved: false,
    };
    suppressPostClickRef.current = false;
    setIsDraggingPosts(true);
  };

  const handlePostPointerMove = (event: React.PointerEvent<HTMLUListElement>) => {
    const drag = postDragRef.current;
    const track = postTrackRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !track) return;

    if (!drag.moved && Math.abs(event.clientX - drag.startX) > 4) {
      drag.moved = true;
      track.setPointerCapture(event.pointerId);
    }
    if (drag.moved) {
      track.scrollLeft = drag.startScrollLeft - (event.clientX - drag.startX);
    }
  };

  const handlePostPointerEnd = (event: React.PointerEvent<HTMLUListElement>) => {
    const drag = postDragRef.current;
    if (drag?.pointerId !== event.pointerId) return;

    suppressPostClickRef.current = drag.moved;
    postDragRef.current = null;
    setIsDraggingPosts(false);
  };

  return (
    <section
      id="posts"
      aria-labelledby="content-categories-title"
      className="scroll-mt-20 mb-[15px]"
    >
      <ContentCategoryCarousel
        categories={categories}
        selectedCategorySlug={selectedCategorySlug}
        onCategorySelect={onCategorySelect}
      />

      <div className="mt-[10px]">
        <ContentTagCarousel
          tags={tags}
          selectedTagSlug={selectedTagSlug}
          onTagSelect={onTagSelect}
        />
      </div>

      <div className="mt-[15px] mb-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id="content-categories-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
            Explore content
          </h2>
          {posts.length > HOME_POST_LIMIT && (
            <Link
              href="/blog"
              aria-label="View all posts"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 lg:hidden"
            >
              <ChevronRight aria-hidden="true" size={22} />
            </Link>
          )}
        </div>
        <p className="mt-1 text-sm text-gray-600">
          Browse posts, services, portfolios, case studies, Business Tools, and testimonials by topic.
        </p>
      </div>

      <div className="mt-[10px]">
        {visiblePosts.length > 0 ? (
          <div className="overflow-hidden">
            <ul
              ref={postTrackRef}
              className={`flex w-full gap-2.5 overflow-x-auto py-1 lg:grid lg:grid-cols-4 lg:overflow-visible lg:cursor-default ${
                isDraggingPosts ? 'cursor-grabbing' : 'cursor-grab'
              }`}
              style={{
                scrollbarWidth: 'none',
                touchAction: 'pan-x pan-y',
                overscrollBehaviorX: 'contain',
              }}
              onPointerDown={handlePostPointerDown}
              onPointerMove={handlePostPointerMove}
              onPointerUp={handlePostPointerEnd}
              onPointerCancel={handlePostPointerEnd}
              onClickCapture={(event) => {
                if (!suppressPostClickRef.current || event.detail === 0) return;
                event.preventDefault();
                event.stopPropagation();
                suppressPostClickRef.current = false;
              }}
              aria-label="Explore content posts"
            >
              {visiblePosts.map((post) => (
                <li
                  key={post.id}
                  className={`flex-none ${
                    visiblePosts.length > 1
                      ? 'w-[calc(100%-3rem)] sm:w-[calc(50%-0.3125rem)] lg:w-auto'
                      : 'w-full lg:w-auto'
                  }`}
                >
                  <BlogPostCard post={post} />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600">
            No posts match these topics yet.
          </p>
        )}
      </div>
      {posts.length > HOME_POST_LIMIT && (
        <div className="mt-[10px] hidden justify-center lg:flex">
          <Link
            href="/blog"
            className="rounded-lg bg-gray-100 px-4 py-2 text-gray-900 transition-colors hover:bg-gray-200"
          >
            Show more
          </Link>
        </div>
      )}
    </section>
  );
}
