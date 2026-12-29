import { getCmsApiUrl, getCmsHeaders } from '@/lib/cmsApi';

export type ContentCategory = {
  id: number;
  name: string;
  slug: string;
  media?: {
    icon?: {
      url?: string | null;
      cloudinaryURL?: string | null;
      alt?: string | null;
    } | null;
  } | null;
};

export type ContentTag = {
  id: number;
  name: string;
  slug: string;
};

export type ContentTaxonomyReference = number | ContentCategory | ContentTag;

export type ContentTaxonomyRelations = {
  categories?: ContentTaxonomyReference[] | null;
  tags?: ContentTaxonomyReference[] | null;
};

type TaxonomyCollection = 'post-categories' | 'post-tags';

async function getTaxonomyDocs<T>(
  collection: TaxonomyCollection,
  cacheTag: string,
): Promise<T[]> {
  const docs: T[] = [];
  let page = 1;

  while (true) {
    const params = new URLSearchParams({
      limit: '100',
      page: String(page),
      sort: 'name',
    });
    if (collection === 'post-categories') params.set('depth', '1');

    const response = await fetch(
      `${getCmsApiUrl()}/${collection}?${params.toString()}`,
      {
        headers: getCmsHeaders(),
        next: { revalidate: 300, tags: [cacheTag] },
      },
    );
    if (!response.ok) {
      throw new Error(`Failed to load ${cacheTag}: ${response.status}`);
    }

    const data: {
      docs: T[];
      hasNextPage: boolean;
      nextPage: number | null;
    } = await response.json();
    docs.push(...data.docs);

    if (!data.hasNextPage) return docs;
    if (!data.nextPage || data.nextPage <= page) {
      throw new Error(`The CMS returned an invalid next page for ${cacheTag}.`);
    }
    page = data.nextPage;
  }
}

export function getContentCategories(): Promise<ContentCategory[]> {
  return getTaxonomyDocs<ContentCategory>('post-categories', 'post-categories');
}

export function getContentTags(): Promise<ContentTag[]> {
  return getTaxonomyDocs<ContentTag>('post-tags', 'post-tags');
}
