import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { BlogPostCard } from '@/components/BlogPostCard';
import { getPublishedPosts } from '@/lib/blogPosts';

export const metadata = {
  title: 'Blog | Calsiter',
  description: 'Browse all of Calsiter’s business growth articles and insights.',
};

export const dynamic = 'force-static';

export default async function BlogPage() {
  const posts = await getPublishedPosts();

  return (
    <div className="m-[10px]">
      <header className="mb-[10px]">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            aria-label="Back to home"
            title="Back to home"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-sm transition-colors hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
          >
            <ArrowLeft aria-hidden="true" size={20} strokeWidth={2} />
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">All blog posts</h1>
        </div>
        <p className="mt-1 text-sm text-gray-600">
          Browse all of our ideas and insights for growing your business.
        </p>
      </header>

      {posts.length > 0 ? (
        <section aria-label="All blog posts">
          <h2 className="sr-only">Blog posts</h2>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {posts.map((post) => (
              <BlogPostCard key={post.id} post={post} />
            ))}
          </div>
        </section>
      ) : (
        <p className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600">
          No blog posts are available yet.
        </p>
      )}
    </div>
  );
}
