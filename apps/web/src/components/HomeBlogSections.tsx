'use client';

import Link from 'next/link';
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
  const visiblePosts = posts.slice(0, HOME_POST_LIMIT);

  return (
    <section
      id="posts"
      aria-labelledby="content-categories-title"
      className="scroll-mt-20 mb-[15px]"
    >
      <div className="mb-5">
        <h2 id="content-categories-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
          Explore content
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          Browse posts, services, portfolios, case studies, Business Tools, and testimonials by topic.
        </p>
      </div>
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

      <div className="mt-[10px]">
        {visiblePosts.length > 0 ? (
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {visiblePosts.map((post) => (
              <BlogPostCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600">
            No posts match these topics yet.
          </p>
        )}
        {posts.length > HOME_POST_LIMIT && (
          <div className="mt-[10px] flex justify-center">
            <Link
              href="/blog"
              className="rounded-lg bg-gray-100 px-4 py-2 text-gray-900 transition-colors hover:bg-gray-200"
            >
              Show more
            </Link>
          </div>
        )}
        </div>
    </section>
  );
}
