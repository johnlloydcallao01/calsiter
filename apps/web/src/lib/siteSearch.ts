import { getCmsApiUrl, getCmsHeaders } from '@/lib/cmsApi';
import type { SearchCategory, SearchResult, SearchSuggestion } from '@/lib/search-types';

type PayloadDoc = Record<string, unknown>;

type CollectionSearchConfig = {
  slug: string;
  category: SearchCategory;
  fields: string[];
  titleField: string;
  subtitleFields: string[];
  href: (doc: PayloadDoc) => string;
};

const COLLECTIONS: CollectionSearchConfig[] = [
  {
    slug: 'posts',
    category: 'posts',
    fields: ['title', 'excerpt'],
    titleField: 'title',
    subtitleFields: ['excerpt'],
    href: (doc) => `/blog/${encodeURIComponent(String(doc.slug ?? doc.id))}`,
  },
  {
    slug: 'services',
    category: 'services',
    fields: ['name', 'shortDescription'],
    titleField: 'name',
    subtitleFields: ['shortDescription'],
    href: (doc) => `/services/${encodeURIComponent(String(doc.slug ?? doc.id))}`,
  },
  {
    slug: 'case-studies',
    category: 'case-studies',
    fields: ['title', 'executiveSummary', 'clientName', 'industry'],
    titleField: 'title',
    subtitleFields: ['executiveSummary', 'clientName', 'industry'],
    href: (doc) => `/case-studies/${encodeURIComponent(String(doc.slug ?? doc.id))}`,
  },
  {
    slug: 'testimonials',
    category: 'testimonials',
    fields: ['quote', 'attributionName', 'organization'],
    titleField: 'attributionName',
    subtitleFields: ['quote', 'organization'],
    href: () => '/#our-testimonials',
  },
];

function text(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (value && typeof value === 'object' && 'name' in value) return text((value as { name?: unknown }).name);
  return '';
}

function mediaUrl(value: unknown): string | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const media = value as { cloudinaryURL?: unknown; url?: unknown; thumbnailURL?: unknown };
  const candidate = [media.cloudinaryURL, media.url, media.thumbnailURL].find((item) => typeof item === 'string' && item);
  if (typeof candidate !== 'string') return undefined;
  if (/^https?:\/\//i.test(candidate)) return candidate;
  if (candidate.startsWith('/')) {
    const cms = new URL(getCmsApiUrl());
    return `${cms.origin}${candidate}`;
  }
  return candidate;
}

function thumbnail(doc: PayloadDoc, category: SearchCategory): string | undefined {
  const field = category === 'testimonials' ? doc.portrait : category === 'case-studies' ? doc.featuredImage : category === 'services' ? doc.featuredImage : doc.featuredImage;
  return mediaUrl(field);
}

async function searchCollection(config: CollectionSearchConfig, query: string, limit: number): Promise<SearchResult[]> {
  const params = new URLSearchParams({
    limit: String(limit),
    depth: '1',
    sort: '-updatedAt',
  });
  config.fields.forEach((field, index) => {
    params.set(`where[or][${index}][${field}][contains]`, query);
  });
  params.set('where[status][equals]', 'published');

  const response = await fetch(`${getCmsApiUrl()}/${config.slug}?${params.toString()}`, {
    headers: getCmsHeaders(),
    cache: 'no-store',
  });
  if (!response.ok) return [];
  const data = await response.json() as { docs?: PayloadDoc[] };
  return (data.docs ?? [])
    .filter((doc) => config.category !== 'testimonials' || doc.permissionToPublish === true || doc.isIllustrativeSample === true)
    .map((doc) => {
      const title = text(doc[config.titleField]) || 'Untitled';
      const subtitle = config.subtitleFields.map((field) => text(doc[field])).find(Boolean);
      const result: SearchResult = {
        id: String(doc.id),
        title,
        subtitle: subtitle || config.category,
        type: config.category,
        href: config.href(doc),
      };
      const image = thumbnail(doc, config.category);
      if (image) result.thumbnail = image;
      return result;
    });
}

export async function searchSite(query: string, limit: number, suggestions = false): Promise<{ results: SearchResult[]; suggestions: SearchSuggestion[] }> {
  const groups = await Promise.all(COLLECTIONS.map((config) => searchCollection(config, query, limit)));
  const results = groups.flat();
  return {
    results,
    suggestions: results.slice(0, 8).map(({ title, ...result }) => ({ ...result, label: title })),
  };
}
