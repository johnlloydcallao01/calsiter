import { getCmsApiUrl, getCmsHeaders } from '@/lib/cmsApi';

type TestimonialMedia = {
  url?: string | null;
  cloudinaryURL?: string | null;
  alt?: string | null;
};

type TestimonialService = {
  id: number;
  name: string;
};

export type PublishedTestimonial = {
  id: number;
  quote: string;
  attributionName: string;
  attributionRole?: string | null;
  organization?: string | null;
  isIllustrativeSample: boolean;
  portrait?: number | TestimonialMedia | null;
  organizationLogo?: number | TestimonialMedia | null;
  relatedServices?: (number | TestimonialService)[] | null;
};

export async function getPublishedTestimonials(): Promise<PublishedTestimonial[]> {
  const response = await fetch(
    `${getCmsApiUrl()}/testimonials?limit=100&depth=1&sort=displayOrder&where%5Bstatus%5D%5Bequals%5D=published`,
    {
      headers: getCmsHeaders(),
      next: { revalidate: 300, tags: ['testimonials'] },
    },
  );
  if (!response.ok) {
    throw new Error(`Failed to load testimonials: ${response.status}`);
  }

  const data: { docs: PublishedTestimonial[] } = await response.json();
  return process.env.NODE_ENV === 'production'
    ? data.docs.filter((testimonial) => !testimonial.isIllustrativeSample)
    : data.docs;
}
