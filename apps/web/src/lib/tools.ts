import { getCmsApiUrl, getCmsHeaders } from '@/lib/cmsApi';
import type { ContentTaxonomyRelations } from '@/lib/contentTaxonomy';

type ToolLogo = {
  url?: string | null;
  cloudinaryURL?: string | null;
  alt?: string | null;
};

export type ToolContentNode = {
  type: string;
  text?: string;
  tag?: string;
  format?: number | string;
  url?: string;
  fields?: Record<string, unknown> & {
    url?: string;
    newTab?: boolean;
  };
  children?: ToolContentNode[];
};

export type PublishedTool = ContentTaxonomyRelations & {
  id: number;
  name: string;
  slug: string;
  vendorName?: string | null;
  tagline: string;
  summary: string;
  content?: { root?: ToolContentNode } | null;
  description?: { root?: ToolContentNode } | null;
  websiteUrl: string;
  documentationUrl?: string | null;
  pricingUrl?: string | null;
  logo?: number | ToolLogo | null;
  screenshots?: Array<number | ToolLogo> | null;
  platforms?: string[] | null;
  pricingModels?: string[] | null;
  hasFreeTier?: boolean | null;
  pricingNote?: string | null;
  verificationStatus?: 'unverified' | 'checking' | 'verified' | 'outdated' | null;
  features?: Array<{ feature?: string | null }> | null;
  useCases?: Array<{ useCase?: string | null }> | null;
  affiliateDisclosure?: string | null;
  displayOrder?: number | null;
  seo?: {
    title?: string | null;
    description?: string | null;
    focusKeyword?: string | null;
  } | null;
};

export async function getPublishedTools(): Promise<PublishedTool[]> {
  const tools: PublishedTool[] = [];
  let page = 1;

  while (true) {
    const params = new URLSearchParams({
      limit: '100',
      page: String(page),
      depth: '1',
      sort: 'displayOrder',
      'where[status][equals]': 'published',
    });
    const response = await fetch(`${getCmsApiUrl()}/tools?${params.toString()}`, {
      headers: getCmsHeaders(),
      next: { revalidate: 300, tags: ['tools'] },
    });
    if (!response.ok) {
      throw new Error(`Failed to load tools: ${response.status}`);
    }

    const data = (await response.json()) as {
      docs: PublishedTool[];
      hasNextPage?: boolean;
    };
    tools.push(...data.docs);
    if (!data.hasNextPage) return tools;
    page += 1;
  }
}

export async function getPublishedToolBySlug(slug: string): Promise<PublishedTool | null> {
  const params = new URLSearchParams({
    limit: '1',
    depth: '2',
    'where[slug][equals]': slug,
    'where[status][equals]': 'published',
  });
  const response = await fetch(`${getCmsApiUrl()}/tools?${params.toString()}`, {
    headers: getCmsHeaders(),
    next: { revalidate: 300, tags: ['tools', `tool-${slug}`] },
  });
  if (!response.ok) {
    throw new Error(`Failed to load tool "${slug}": ${response.status}`);
  }

  const data = (await response.json()) as { docs: PublishedTool[] };
  return data.docs[0] ?? null;
}
