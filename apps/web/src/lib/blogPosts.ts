import type { PostCategory } from '@/components/PostCategoryCarousel';
import { getCmsApiUrl, getCmsHeaders } from '@/lib/cmsApi';

type PopulatedPostCategory = {
  id: number;
  name: string;
  slug: string;
};

export type PostTag = {
  id: number;
  name: string;
  slug: string;
};

type PostThumbnail = {
  url?: string | null;
  cloudinaryURL?: string | null;
  alt?: string | null;
};

export type BlogPostContentNode = {
  type: string;
  text?: string;
  tag?: string;
  format?: number | string;
  url?: string;
  fields?: Record<string, unknown> & {
    url?: string;
    newTab?: boolean;
  };
  children?: BlogPostContentNode[];
};

type PopulatedPostAuthor = {
  firstName?: string | null;
  lastName?: string | null;
};

export type BlogPost = {
  id: number;
  title: string;
  slug: string;
  content?: { root?: BlogPostContentNode } | null;
  excerpt?: string | null;
  publishedAt?: string | null;
  featuredImage?: number | PostThumbnail | null;
  categories?: (number | PopulatedPostCategory)[] | null;
  tags?: (number | PostTag)[] | null;
  author?: number | PopulatedPostAuthor | null;
  seo?: {
    title?: string | null;
    description?: string | null;
  } | null;
};

export async function getPostCategories(): Promise<PostCategory[]> {
  const response = await fetch(`${getCmsApiUrl()}/post-categories?limit=100&depth=1&sort=name`, {
    headers: getCmsHeaders(),
    next: { revalidate: 300, tags: ['post-categories'] },
  });
  if (!response.ok) {
    throw new Error(`Failed to load post categories: ${response.status}`);
  }

  const data: { docs: PostCategory[] } = await response.json();
  return data.docs;
}

export async function getPostTags(): Promise<PostTag[]> {
  const response = await fetch(`${getCmsApiUrl()}/post-tags?limit=1000&sort=name`, {
    headers: getCmsHeaders(),
    next: { revalidate: 300, tags: ['post-tags'] },
  });
  if (!response.ok) {
    throw new Error(`Failed to load post tags: ${response.status}`);
  }

  const data: { docs: PostTag[] } = await response.json();
  return data.docs;
}

export async function getPublishedPosts(): Promise<BlogPost[]> {
  const posts: BlogPost[] = [];
  let page = 1;

  while (true) {
    const response = await fetch(
      `${getCmsApiUrl()}/posts?limit=100&page=${page}&depth=1&sort=-publishedAt&where%5Bstatus%5D%5Bequals%5D=published`,
      {
        headers: getCmsHeaders(),
        next: { revalidate: 300, tags: ['posts'] },
      },
    );
    if (!response.ok) {
      throw new Error(`Failed to load blog posts: ${response.status}`);
    }

    const data: {
      docs: BlogPost[];
      hasNextPage: boolean;
      nextPage: number | null;
    } = await response.json();
    posts.push(...data.docs);

    if (!data.hasNextPage) return posts;
    if (!data.nextPage || data.nextPage <= page) {
      throw new Error('The CMS returned an invalid next page for blog posts.');
    }
    page = data.nextPage;
  }
}

export async function getPublishedPostBySlug(slug: string): Promise<BlogPost | null> {
  const query = new URLSearchParams({
    limit: '1',
    depth: '2',
    'where[slug][equals]': slug,
    'where[status][equals]': 'published',
  });
  const response = await fetch(`${getCmsApiUrl()}/posts?${query.toString()}`, {
    headers: getCmsHeaders(),
    next: { revalidate: 300, tags: ['posts', `post-${slug}`] },
  });
  if (!response.ok) {
    throw new Error(`Failed to load blog post "${slug}": ${response.status}`);
  }

  const data: { docs: BlogPost[] } = await response.json();
  return data.docs[0] ?? null;
}
