import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { BlogPostCard } from '@/components/BlogPostCard';
import { ContentComments } from '@/components/ContentComments';
import { BlogPostContent } from '@/components/BlogPostContent';
import { BlogPostTableOfContents } from '@/components/BlogPostTableOfContents';
import { DetailPageShell } from '@/components/DetailPageShell';
import { MobileBlogPostTableOfContents } from '@/components/MobileBlogPostTableOfContents';
import { getBlogHeadings } from '@/lib/blogTableOfContents';
import {
  getPublishedPostBySlug,
  getPublishedPosts,
  type BlogPost,
  type BlogPostContentNode,
} from '@/lib/blogPosts';

type BlogPostPageProps = {
  params: Promise<{ slug: string }>;
};

export const revalidate = 300;

function getPostAuthor(post: BlogPost): string {
  if (!post.author || typeof post.author === 'number') return 'Calsiter';
  return [post.author.firstName, post.author.lastName].filter(Boolean).join(' ') || 'Calsiter';
}

function getWordCount(node: BlogPostContentNode | null | undefined): number {
  if (!node) return 0;
  const ownWords =
    typeof node.text === 'string'
      ? node.text.trim().split(/\s+/).filter(Boolean).length
      : 0;
  const childWords =
    node.children?.reduce<number>((total, child) => total + getWordCount(child), 0) ?? 0;
  return ownWords + childWords;
}

function getRelatedPosts(post: BlogPost, posts: BlogPost[]): BlogPost[] {
  const categoryIds = new Set(
    (post.categories ?? []).flatMap((category) =>
      typeof category === 'number' ? [category] : [category.id],
    ),
  );
  const otherPosts = posts.filter((item) => item.slug !== post.slug);
  const matchingPosts = otherPosts.filter((item) =>
    item.categories?.some((category) =>
      categoryIds.has(typeof category === 'number' ? category : category.id),
    ),
  );
  return [...matchingPosts, ...otherPosts.filter((item) => !matchingPosts.includes(item))].slice(0, 3);
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);
  if (!post) return { title: 'Article not found | Calsiter' };

  const image =
    typeof post.featuredImage === 'object'
      ? post.featuredImage?.cloudinaryURL || post.featuredImage?.url
      : undefined;
  const description = post.seo?.description || post.excerpt || undefined;

  return {
    title: `${post.seo?.title || post.title} | Calsiter`,
    description,
    openGraph: {
      type: 'article',
      title: post.seo?.title || post.title,
      description,
      publishedTime: post.publishedAt || undefined,
      images: image ? [image] : undefined,
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const [post, posts] = await Promise.all([
    getPublishedPostBySlug(slug),
    getPublishedPosts(),
  ]);
  if (!post) notFound();

  const featuredImage =
    typeof post.featuredImage === 'object' ? post.featuredImage : null;
  const imageUrl = featuredImage?.cloudinaryURL || featuredImage?.url;
  const categories =
    post.categories?.flatMap((category) =>
      typeof category === 'number' ? [] : [category],
    ) ?? [];
  const tags =
    post.tags?.flatMap((tag) => (typeof tag === 'number' ? [] : [tag])) ?? [];
  const publishedDate = post.publishedAt
    ? new Intl.DateTimeFormat('en', {
        dateStyle: 'long',
        timeZone: 'UTC',
      }).format(new Date(post.publishedAt))
    : null;
  const wordCount = getWordCount(post.content?.root);
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 220));
  const relatedPosts = getRelatedPosts(post, posts);
  const headings = getBlogHeadings(post.content?.root);

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-50 flex h-12 items-center justify-between gap-3 border-b border-gray-200 bg-white px-[10px] shadow-sm md:hidden">
        <Link
          href="/blog"
          className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-gray-600 hover:text-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-600"
        >
          <ArrowLeft aria-hidden="true" size={18} />
          All articles
        </Link>
        <MobileBlogPostTableOfContents title={post.title} headings={headings} />
      </div>
      <div aria-hidden="true" className="h-12 md:hidden" />
      <DetailPageShell sidebar={<BlogPostTableOfContents title={post.title} headings={headings} />}>
        <article className="overflow-hidden bg-white">
        <header className="w-full px-[10px] pt-[10px]">
          <div className="mb-8 hidden items-center justify-between gap-3 md:flex">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-gray-600 transition-colors hover:text-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-600"
            >
              <ArrowLeft aria-hidden="true" size={18} />
              All articles
            </Link>
          </div>

          {categories.length > 0 && (
            <ul className="mb-4 flex flex-wrap gap-2" aria-label="Article categories">
              {categories.map((category) => (
                <li
                  key={category.id}
                  className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800"
                >
                  {category.name}
                </li>
              ))}
            </ul>
          )}

          <h1
            id="article-title"
            className="scroll-mt-24 text-3xl font-bold leading-tight tracking-tight text-gray-950 sm:text-4xl lg:text-5xl"
          >
            {post.title}
          </h1>
          {post.excerpt && (
            <p className="mt-5 text-lg leading-relaxed text-gray-600 sm:text-xl">
              {post.excerpt}
            </p>
          )}

          <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-gray-100 pt-5 text-sm text-gray-600">
            <span className="font-semibold text-gray-900">{getPostAuthor(post)}</span>
            {publishedDate && (
              <>
                <span aria-hidden="true" className="text-gray-300">•</span>
                <time dateTime={post.publishedAt ?? undefined}>{publishedDate}</time>
              </>
            )}
            <span aria-hidden="true" className="text-gray-300">•</span>
            <span>{readingMinutes} min read</span>
          </div>
        </header>

        {imageUrl && (
          <div className="px-[10px]">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-md bg-gray-100 shadow-sm lg:w-1/2">
              <Image
                src={imageUrl}
                alt={featuredImage?.alt || post.title}
                fill
                priority
                unoptimized
                sizes="100vw"
                className="object-cover"
              />
            </div>
          </div>
        )}

        <div className="w-full px-[10px] py-9 sm:py-12">
          <div className="border-b border-gray-100 pb-8">
            <BlogPostContent content={post.content?.root} headings={headings} />
          </div>

          {tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-6">
              <span className="mr-1 text-sm font-semibold text-gray-700">Topics</span>
              {tags.map((tag) => (
                <span
                  key={tag.id}
                  className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700"
                >
                  {tag.name}
                </span>
              ))}
            </div>
          )}
        </div>
        </article>

        <ContentComments
          contentType="posts"
          contentId={post.id}
          returnPath={`/blog/${encodeURIComponent(post.slug)}`}
        />

        {relatedPosts.length > 0 && (
          <section className="mt-8 px-[10px]" aria-labelledby="related-posts-title">
          <div className="mb-5">
            <h2 id="related-posts-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
              More ideas for you
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Continue exploring practical insights for your business.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
            {relatedPosts.map((relatedPost) => (
              <BlogPostCard key={relatedPost.id} post={relatedPost} />
            ))}
          </div>
          </section>
        )}
      </DetailPageShell>
    </>
  );
}
