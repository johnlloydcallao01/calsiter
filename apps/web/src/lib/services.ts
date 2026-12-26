import { getCmsApiUrl, getCmsHeaders } from '@/lib/cmsApi';

type ServiceImage = {
  url?: string | null;
  cloudinaryURL?: string | null;
  alt?: string | null;
};

export type ServiceContentNode = {
  type: string;
  text?: string;
  tag?: string;
  format?: number | string;
  url?: string;
  fields?: {
    url?: string;
    newTab?: boolean;
  };
  children?: ServiceContentNode[];
};

export type PublishedService = {
  id: number;
  name: string;
  slug: string;
  description?: { root?: ServiceContentNode } | null;
  shortDescription?: string | null;
  displayOrder?: number | null;
  featuredImage?: number | ServiceImage | null;
  publishedAt?: string | null;
  seo?: {
    title?: string | null;
    description?: string | null;
  } | null;
};

export async function getPublishedServices(): Promise<PublishedService[]> {
  const response = await fetch(
    `${getCmsApiUrl()}/services?limit=100&depth=1&sort=displayOrder&where%5Bstatus%5D%5Bequals%5D=published`,
    {
      headers: getCmsHeaders(),
      next: { revalidate: 300, tags: ['services'] },
    },
  );
  if (!response.ok) {
    throw new Error(`Failed to load services: ${response.status}`);
  }

  const data: { docs: PublishedService[] } = await response.json();
  return data.docs;
}

export async function getPublishedServiceBySlug(slug: string): Promise<PublishedService | null> {
  const query = new URLSearchParams({
    limit: '1',
    depth: '1',
    'where[slug][equals]': slug,
    'where[status][equals]': 'published',
  });
  const response = await fetch(`${getCmsApiUrl()}/services?${query.toString()}`, {
    headers: getCmsHeaders(),
    next: { revalidate: 300, tags: ['services', `service-${slug}`] },
  });
  if (!response.ok) {
    throw new Error(`Failed to load service "${slug}": ${response.status}`);
  }

  const data: { docs: PublishedService[] } = await response.json();
  return data.docs[0] ?? null;
}
