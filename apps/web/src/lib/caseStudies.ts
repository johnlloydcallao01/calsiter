import { getCmsApiUrl, getCmsHeaders } from '@/lib/cmsApi';

type CaseStudyImage = {
  url?: string | null;
  cloudinaryURL?: string | null;
  alt?: string | null;
};

type CaseStudyService = {
  id: number;
  name: string;
};

type CaseStudyResult = {
  metric: string;
  value: string;
};

export type PublishedCaseStudy = {
  id: number;
  title: string;
  slug: string;
  executiveSummary: string;
  featuredImage?: number | CaseStudyImage | null;
  clientName?: string | null;
  industry: string;
  relatedServices?: (number | CaseStudyService)[] | null;
  results?: CaseStudyResult[] | null;
};

export async function getPublishedCaseStudies(): Promise<PublishedCaseStudy[]> {
  const response = await fetch(
    `${getCmsApiUrl()}/case-studies?limit=100&depth=1&sort=displayOrder&where%5Bstatus%5D%5Bequals%5D=published`,
    {
      headers: getCmsHeaders(),
      next: { revalidate: 300, tags: ['case-studies'] },
    },
  );
  if (!response.ok) {
    throw new Error(`Failed to load case studies: ${response.status}`);
  }

  const data: { docs: PublishedCaseStudy[] } = await response.json();
  return data.docs;
}
