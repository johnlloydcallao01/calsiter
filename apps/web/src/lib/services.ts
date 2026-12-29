import { getCmsApiUrl, getCmsHeaders } from '@/lib/cmsApi';
import type { ContentTaxonomyRelations } from '@/lib/contentTaxonomy';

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

export type PublishedService = ContentTaxonomyRelations & {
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
  const services: PublishedService[] = [];
  let page = 1;

  while (true) {
    const response = await fetch(
      `${getCmsApiUrl()}/services?limit=100&page=${page}&depth=1&sort=displayOrder&where%5Bstatus%5D%5Bequals%5D=published`,
      {
        headers: getCmsHeaders(),
        next: { revalidate: 300, tags: ['services'] },
      },
    );
    if (!response.ok) {
      throw new Error(`Failed to load services: ${response.status}`);
    }

    const data: {
      docs: PublishedService[];
      hasNextPage: boolean;
      nextPage: number | null;
    } = await response.json();
    services.push(...data.docs);
    if (!data.hasNextPage) return services;
    if (!data.nextPage || data.nextPage <= page) {
      throw new Error('The CMS returned an invalid next page for services.');
    }
    page = data.nextPage;
  }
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
