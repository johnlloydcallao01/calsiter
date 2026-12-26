import Image from 'next/image';
import Link from 'next/link';
import type { BlogPost } from '@/lib/blogPosts';

function getCategoryNames(categories: BlogPost['categories']): string[] {
  return categories?.flatMap((category) => (typeof category === 'number' ? [] : [category.name])) ?? [];
}

export function BlogPostCard({ post }: { post: BlogPost }) {
  const postCategories = getCategoryNames(post.categories);
  const thumbnail = typeof post.featuredImage === 'object' ? post.featuredImage : null;
  const thumbnailUrl = thumbnail?.cloudinaryURL || thumbnail?.url;

  return (
    <Link
      href={`/blog/${encodeURIComponent(post.slug)}`}
      className="block h-full rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
      aria-label={`Read ${post.title}`}
    >
      <article className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md">
        {thumbnailUrl && (
          <div className="relative aspect-[16/9] w-full bg-gray-100">
            <Image
              src={thumbnailUrl}
              alt={thumbnail?.alt || post.title}
              fill
              unoptimized
              sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw"
              className="object-cover"
            />
          </div>
        )}
        <div className="flex h-full flex-col p-4">
          {postCategories.length > 0 && (
            <ul className="mb-2.5 flex flex-wrap gap-1.5" aria-label="Post categories">
              {postCategories.map((name) => (
                <li
                  key={name}
                  className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-800"
                >
                  {name}
                </li>
              ))}
            </ul>
          )}
          <h3 className="line-clamp-2 text-lg font-semibold leading-snug text-gray-900">
            {post.title}
          </h3>
          {post.excerpt && (
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-gray-600">{post.excerpt}</p>
          )}
          {post.publishedAt && (
            <time className="mt-auto pt-3 text-xs text-gray-500" dateTime={post.publishedAt}>
              {new Intl.DateTimeFormat('en', {
                dateStyle: 'medium',
                timeZone: 'UTC',
              }).format(new Date(post.publishedAt))}
            </time>
          )}
        </div>
      </article>
    </Link>
  );
}
