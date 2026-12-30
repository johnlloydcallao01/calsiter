import { getCmsApiUrl, getCmsHeaders } from '@/lib/cmsApi';
import type { ContentTaxonomyRelations } from '@/lib/contentTaxonomy';
import type { BlogPostContentNode } from '@/lib/blogPosts';

type PortfolioImage = {
  url?: string | null;
  cloudinaryURL?: string | null;
  alt?: string | null;
};

export type PortfolioContentNode = BlogPostContentNode;

type PortfolioImageReference = number | PortfolioImage;
type PortfolioServiceReference = number | { id: number; name: string; slug?: string };
type PortfolioCaseStudyReference =
  | number
  | {
      id: number;
      title: string;
      slug?: string;
      industry?: string;
      executiveSummary?: string;
    }
  | null;

export type PublishedPortfolio = ContentTaxonomyRelations & {
  id: number;
  title: string;
  slug: string;
  summary: string;
  description?: { root?: PortfolioContentNode } | null;
  featuredImage?: number | PortfolioImage | null;
  gallery?: PortfolioImageReference[] | null;
  clientName?: string | null;
  industry?: string | null;
  disciplines?: Array<{ discipline?: string | null }> | null;
  relatedServices?: PortfolioServiceReference[] | null;
  relatedCaseStudy?: PortfolioCaseStudyReference;
  projectUrl?: string | null;
  completionDate?: string | null;
  featured?: boolean | null;
  displayOrder?: number | null;
  seo?: {
    title?: string | null;
    description?: string | null;
    focusKeyword?: string | null;
  } | null;
};

export async function getPublishedPortfolios(): Promise<PublishedPortfolio[]> {
  const portfolios: PublishedPortfolio[] = [];
  let page = 1;

  while (true) {
    const params = new URLSearchParams({
      limit: '100',
      page: String(page),
      depth: '1',
      sort: 'displayOrder',
      'where[status][equals]': 'published',
    });
    const response = await fetch(`${getCmsApiUrl()}/portfolios?${params.toString()}`, {
      headers: getCmsHeaders(),
      next: { revalidate: 300, tags: ['portfolios'] },
    });
    if (!response.ok) {
      throw new Error(`Failed to load portfolios: ${response.status}`);
    }

    const data = await response.json() as {
      docs: PublishedPortfolio[];
      hasNextPage?: boolean;
    };
    portfolios.push(...data.docs);
    if (!data.hasNextPage) return portfolios;
    page += 1;
  }
}

export async function getPublishedPortfolioBySlug(
  slug: string,
): Promise<PublishedPortfolio | null> {
  const query = new URLSearchParams({
    limit: '1',
    depth: '2',
    'where[slug][equals]': slug,
    'where[status][equals]': 'published',
  });
  const response = await fetch(`${getCmsApiUrl()}/portfolios?${query.toString()}`, {
    headers: getCmsHeaders(),
    next: { revalidate: 300, tags: ['portfolios', `portfolio-${slug}`] },
  });
  if (!response.ok) {
    throw new Error(`Failed to load portfolio "${slug}": ${response.status}`);
  }

  const data: { docs: PublishedPortfolio[] } = await response.json();
  return data.docs[0] ?? null;
}
