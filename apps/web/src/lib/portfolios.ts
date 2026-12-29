import { getCmsApiUrl, getCmsHeaders } from '@/lib/cmsApi';
import type { ContentTaxonomyRelations } from '@/lib/contentTaxonomy';

type PortfolioImage = {
  url?: string | null;
  cloudinaryURL?: string | null;
  alt?: string | null;
};

export type PortfolioContentNode = {
  text?: string;
  children?: PortfolioContentNode[];
};

type PortfolioServiceReference = number | { name: string };
type PortfolioCaseStudyReference =
  | number
  | {
      title: string;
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
