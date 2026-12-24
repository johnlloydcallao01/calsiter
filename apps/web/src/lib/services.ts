import { getCmsApiUrl, getCmsHeaders } from '@/lib/cmsApi';

type ServiceImage = {
  url?: string | null;
  cloudinaryURL?: string | null;
  alt?: string | null;
};

export type PublishedService = {
  id: number;
  name: string;
  slug: string;
  shortDescription?: string | null;
  displayOrder?: number | null;
  featuredImage?: number | ServiceImage | null;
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
