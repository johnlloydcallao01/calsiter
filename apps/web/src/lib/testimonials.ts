import { getCmsApiUrl, getCmsHeaders } from '@/lib/cmsApi';
import type { ContentTaxonomyRelations } from '@/lib/contentTaxonomy';

type TestimonialMedia = {
  url?: string | null;
  cloudinaryURL?: string | null;
  alt?: string | null;
};

type TestimonialService = {
  id: number;
  name: string;
};

type TestimonialCaseStudy = {
  id: number;
  title: string;
  industry?: string;
  executiveSummary?: string;
};

export type PublishedTestimonial = ContentTaxonomyRelations & {
  id: number;
  quote: string;
  attributionName: string;
  attributionRole?: string | null;
  organization?: string | null;
  organizationWebsite?: string | null;
  isIllustrativeSample: boolean;
  portrait?: number | TestimonialMedia | null;
  organizationLogo?: number | TestimonialMedia | null;
  relatedServices?: (number | TestimonialService)[] | null;
  caseStudy?: number | TestimonialCaseStudy | null;
};

export async function getPublishedTestimonials(): Promise<PublishedTestimonial[]> {
  const testimonials: PublishedTestimonial[] = [];
  let page = 1;

  while (true) {
    const response = await fetch(
      `${getCmsApiUrl()}/testimonials?limit=100&page=${page}&depth=1&sort=displayOrder&where%5Bstatus%5D%5Bequals%5D=published`,
      {
        headers: getCmsHeaders(),
        next: { revalidate: 300, tags: ['testimonials'] },
      },
    );
    if (!response.ok) {
      throw new Error(`Failed to load testimonials: ${response.status}`);
    }

    const data: {
      docs: PublishedTestimonial[];
      hasNextPage: boolean;
      nextPage: number | null;
    } = await response.json();
    testimonials.push(...data.docs);
    if (!data.hasNextPage) break;
    if (!data.nextPage || data.nextPage <= page) {
      throw new Error('The CMS returned an invalid next page for testimonials.');
    }
    page = data.nextPage;
  }

  return process.env.NODE_ENV === 'production'
    ? testimonials.filter((testimonial) => !testimonial.isIllustrativeSample)
    : testimonials;
}
