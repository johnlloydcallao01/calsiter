import { getCmsApiUrl, getCmsHeaders } from '@/lib/cmsApi';
import type { BlogPost } from '@/lib/blogPosts';
import type { PublishedCaseStudy } from '@/lib/caseStudies';
import type { ContentCategory, ContentTag } from '@/lib/contentTaxonomy';
import type { PublishedPortfolio } from '@/lib/portfolios';
import type { PublishedService } from '@/lib/services';
import type { PublishedTestimonial } from '@/lib/testimonials';
import type { PublishedTool } from '@/lib/tools';

export type HomeContent = {
  categories: ContentCategory[];
  tags: ContentTag[];
  posts: BlogPost[];
  services: PublishedService[];
  portfolios: PublishedPortfolio[];
  caseStudies: PublishedCaseStudy[];
  tools: PublishedTool[];
  testimonials: PublishedTestimonial[];
};

export async function getHomeContent(): Promise<HomeContent> {
  const response = await fetch(`${getCmsApiUrl()}/public-home-content`, {
    headers: getCmsHeaders(),
    next: {
      revalidate: 300,
      tags: [
        'posts',
        'services',
        'portfolios',
        'case-studies',
        'tools',
        'testimonials',
        'post-categories',
        'post-tags',
      ],
    },
  });
  if (!response.ok) {
    throw new Error(`Failed to load homepage content: ${response.status}`);
  }

  const content = (await response.json()) as HomeContent;
  return {
    ...content,
    testimonials:
      process.env.NODE_ENV === 'production'
        ? content.testimonials.filter((testimonial) => !testimonial.isIllustrativeSample)
        : content.testimonials,
  };
}
