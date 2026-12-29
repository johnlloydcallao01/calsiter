import { getCmsApiUrl, getCmsHeaders } from '@/lib/cmsApi';
import type { ContentTaxonomyRelations } from '@/lib/contentTaxonomy';

type CaseStudyImage = {
  url?: string | null;
  cloudinaryURL?: string | null;
  alt?: string | null;
};

type CaseStudyService = {
  id: number;
  name: string;
  slug?: string;
};

type CaseStudyResult = {
  metric: string;
  value: string;
  context?: string | null;
};

export type CaseStudyContentNode = {
  type: string;
  text?: string;
  tag?: string;
  format?: number | string;
  children?: CaseStudyContentNode[];
};

export type RichTextContent = {
  root?: CaseStudyContentNode;
};

export type PublishedCaseStudy = ContentTaxonomyRelations & {
  id: number;
  title: string;
  slug: string;
  executiveSummary: string;
  featuredImage?: number | CaseStudyImage | null;
  clientName?: string | null;
  industry: string;
  engagementType?: string | null;
  projectDuration?: string | null;
  relatedServices?: (number | CaseStudyService)[] | null;
  challenge?: RichTextContent | null;
  objectives?: { objective: string }[] | null;
  approach?: RichTextContent | null;
  execution?: RichTextContent | null;
  results?: CaseStudyResult[] | null;
  testimonial?: {
    quote?: string | null;
    attributionName?: string | null;
    attributionRole?: string | null;
  } | null;
  seo?: {
    title?: string | null;
    description?: string | null;
  } | null;
};

export async function getPublishedCaseStudies(): Promise<PublishedCaseStudy[]> {
  const caseStudies: PublishedCaseStudy[] = [];
  let page = 1;

  while (true) {
    const response = await fetch(
      `${getCmsApiUrl()}/case-studies?limit=100&page=${page}&depth=1&sort=displayOrder&where%5Bstatus%5D%5Bequals%5D=published`,
      {
        headers: getCmsHeaders(),
        next: { revalidate: 300, tags: ['case-studies'] },
      },
    );
    if (!response.ok) {
      throw new Error(`Failed to load case studies: ${response.status}`);
    }

    const data: {
      docs: PublishedCaseStudy[];
      hasNextPage: boolean;
      nextPage: number | null;
    } = await response.json();
    caseStudies.push(...data.docs);
    if (!data.hasNextPage) return caseStudies;
    if (!data.nextPage || data.nextPage <= page) {
      throw new Error('The CMS returned an invalid next page for case studies.');
    }
    page = data.nextPage;
  }
}

export async function getPublishedCaseStudyBySlug(
  slug: string,
): Promise<PublishedCaseStudy | null> {
  const query = new URLSearchParams({
    limit: '1',
    depth: '2',
    'where[slug][equals]': slug,
    'where[status][equals]': 'published',
  });
  const response = await fetch(`${getCmsApiUrl()}/case-studies?${query.toString()}`, {
    headers: getCmsHeaders(),
    next: { revalidate: 300, tags: ['case-studies', `case-study-${slug}`] },
  });
  if (!response.ok) {
    throw new Error(`Failed to load case study "${slug}": ${response.status}`);
  }

  const data: { docs: PublishedCaseStudy[] } = await response.json();
  return data.docs[0] ?? null;
}
