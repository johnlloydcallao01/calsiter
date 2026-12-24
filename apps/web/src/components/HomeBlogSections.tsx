'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { PostCategoryCarousel, type PostCategory } from '@/components/PostCategoryCarousel';
import { PostTagCarousel } from '@/components/PostTagCarousel';
import { BlogPostCard } from '@/components/BlogPostCard';
import type { BlogPost, PostTag } from '@/lib/blogPosts';

const HOME_POST_LIMIT = 8;

export function HomeBlogSections({
  categories,
  tags,
  posts,
}: {
  categories: PostCategory[];
  tags: PostTag[];
  posts: BlogPost[];
}) {
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string | null>(null);
  const [selectedTagSlug, setSelectedTagSlug] = useState<string | null>(null);

  useEffect(() => {
    const syncSelectedFilters = () => {
      const searchParams = new URLSearchParams(window.location.search);
      const categorySlug = searchParams.get('category');
      const tagSlug = searchParams.get('tag');
      setSelectedCategorySlug(
        categorySlug && categories.some((category) => category.slug === categorySlug)
          ? categorySlug
          : null,
      );
      setSelectedTagSlug(tagSlug && tags.some((tag) => tag.slug === tagSlug) ? tagSlug : null);
    };

    syncSelectedFilters();
    window.addEventListener('popstate', syncSelectedFilters);
    return () => window.removeEventListener('popstate', syncSelectedFilters);
  }, [categories, tags]);

  const selectCategory = (slug: string) => {
    const nextSlug = selectedCategorySlug === slug ? null : slug;
    const url = new URL(window.location.href);

    if (nextSlug) {
      url.searchParams.set('category', nextSlug);
    } else {
      url.searchParams.delete('category');
    }

    window.history.pushState(null, '', `${url.pathname}${url.search}${url.hash}`);
    setSelectedCategorySlug(nextSlug);
  };

  const selectTag = (slug: string) => {
    const nextSlug = selectedTagSlug === slug ? null : slug;
    const url = new URL(window.location.href);

    if (nextSlug) {
      url.searchParams.set('tag', nextSlug);
    } else {
      url.searchParams.delete('tag');
    }

    window.history.pushState(null, '', `${url.pathname}${url.search}${url.hash}`);
    setSelectedTagSlug(nextSlug);
  };

  const filteredPosts = useMemo(
    () => {
      const selectedTagID = tags.find((tag) => tag.slug === selectedTagSlug)?.id;

      return posts.filter((post) => {
        const matchesCategory =
          !selectedCategorySlug ||
          post.categories?.some(
            (category) =>
              typeof category !== 'number' && category.slug === selectedCategorySlug,
          );
        const matchesTag =
          !selectedTagSlug ||
          post.tags?.some((tag) =>
            typeof tag === 'number' ? tag === selectedTagID : tag.slug === selectedTagSlug,
          );

        return matchesCategory && matchesTag;
      });
    },
    [posts, selectedCategorySlug, selectedTagSlug, tags],
  );
  const visiblePosts = filteredPosts.slice(0, HOME_POST_LIMIT);

  return (
    <section id="posts" aria-labelledby="post-categories-title" className="scroll-mt-20">
        <div className="mb-5">
          <h2 id="post-categories-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
            Explore topics
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Ideas and insights to help your business grow.
          </p>
        </div>
        <PostCategoryCarousel
          categories={categories}
          selectedCategorySlug={selectedCategorySlug}
          onCategorySelect={selectCategory}
        />

        <div className="mt-[10px]">
          <PostTagCarousel
            tags={tags}
            selectedTagSlug={selectedTagSlug}
            onTagSelect={selectTag}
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
