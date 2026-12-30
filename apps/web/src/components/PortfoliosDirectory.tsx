'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SearchableTaxonomyFilter } from '@/components/SearchableTaxonomyFilter';
import type {
  ContentCategory,
  ContentTag,
  ContentTaxonomyReference,
  ContentTaxonomyRelations,
} from '@/lib/contentTaxonomy';
import type { PortfolioContentNode, PublishedPortfolio } from '@/lib/portfolios';

type Props = {
  portfolios: PublishedPortfolio[];
  categories: ContentCategory[];
  tags: ContentTag[];
};

function getAssignedIDs(
  records: ContentTaxonomyRelations[],
  field: 'categories' | 'tags',
): Set<number> {
  const ids = new Set<number>();
  for (const record of records) {
    for (const relation of record[field] ?? []) {
      if (typeof relation === 'number') {
        ids.add(relation);
      } else if (relation) {
        ids.add(relation.id);
      }
    }
  }
  return ids;
}

function matchesSelectedTerm<T extends { id: number; slug: string }>(
  relations: ContentTaxonomyReference[] | null | undefined,
  terms: T[],
  selectedSlug: string,
): boolean {
  if (!selectedSlug) return true;

  const selectedTerm = terms.find((term) => term.slug === selectedSlug);
  if (!selectedTerm) return false;

  return (
    relations?.some((relation) => {
      if (typeof relation === 'number') return relation === selectedTerm.id;
      return relation?.id === selectedTerm.id || relation?.slug === selectedSlug;
    }) ?? false
  );
}

function getTermNames<T extends { id: number; name: string }>(
  relations: ContentTaxonomyReference[] | null | undefined,
  terms: T[],
): string[] {
  return (relations ?? []).flatMap((relation) => {
    if (typeof relation === 'number') {
      const term = terms.find((item) => item.id === relation);
      return term ? [term.name] : [];
    }
    return relation ? [relation.name] : [];
  });
}

function getPortfolioText(node?: PortfolioContentNode | null): string {
  if (!node) return '';
  return [node.text, ...(node.children ?? []).map(getPortfolioText)].filter(Boolean).join(' ');
}

export function PortfoliosDirectory({ portfolios, categories, tags }: Props) {
  const availableCategories = useMemo(() => {
    const assigned = getAssignedIDs(portfolios, 'categories');
    return categories.filter((category) => assigned.has(category.id));
  }, [categories, portfolios]);
  const availableTags = useMemo(() => {
    const assigned = getAssignedIDs(portfolios, 'tags');
    return tags.filter((tag) => assigned.has(tag.id));
  }, [portfolios, tags]);
  const [query, setQuery] = useState('');
  const [categorySlug, setCategorySlug] = useState('');
  const [tagSlug, setTagSlug] = useState('');

  const filteredPortfolios = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return portfolios.filter((portfolio) => {
      if (!matchesSelectedTerm(portfolio.categories, availableCategories, categorySlug)) {
        return false;
      }
      if (!matchesSelectedTerm(portfolio.tags, availableTags, tagSlug)) {
        return false;
      }
      if (!normalizedQuery) return true;

      const relatedCaseStudy =
        portfolio.relatedCaseStudy && typeof portfolio.relatedCaseStudy === 'object'
          ? portfolio.relatedCaseStudy
          : null;
      const searchableText = [
        portfolio.title,
        portfolio.summary,
        getPortfolioText(portfolio.description?.root),
        portfolio.clientName,
        portfolio.industry,
        ...(portfolio.disciplines ?? []).map((item) => item.discipline),
        ...(portfolio.relatedServices ?? []).flatMap((service) =>
          typeof service === 'number' ? [] : [service.name],
        ),
        relatedCaseStudy?.title,
        relatedCaseStudy?.industry,
        relatedCaseStudy?.executiveSummary,
        portfolio.projectUrl,
        portfolio.completionDate,
        portfolio.seo?.title,
        portfolio.seo?.description,
        portfolio.seo?.focusKeyword,
        ...getTermNames(portfolio.categories, availableCategories),
        ...getTermNames(portfolio.tags, availableTags),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchableText.includes(normalizedQuery);
    });
  }, [
    availableCategories,
    availableTags,
    categorySlug,
    portfolios,
    query,
    tagSlug,
  ]);

  const hasActiveFilters = Boolean(query.trim() || categorySlug || tagSlug);
  const clearFilters = () => {
    setQuery('');
    setCategorySlug('');
    setTagSlug('');
  };

  if (portfolios.length === 0) {
    return (
      <p className="mt-8 rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600">
        No portfolios are available yet.
      </p>
    );
  }

  return (
    <div className="mt-8">
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-md">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1.5fr)_repeat(2,minmax(0,1fr))]">
          <label className="grid gap-1 self-end">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-gray-500">
              Search
            </span>
            <div className="relative">
              <Search
                aria-hidden="true"
                size={18}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              />
              <input
                type="search"
                aria-label="Search portfolios"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search portfolios by title, client, industry, or topic"
                className="h-11 w-full rounded-lg border border-gray-300 bg-gray-50 pl-10 pr-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 hover:border-gray-400 focus:border-rose-600 focus:bg-white focus:ring-4 focus:ring-rose-100"
              />
            </div>
          </label>

          <SearchableTaxonomyFilter
            id="portfolio-category-filter"
            label="Category"
            ariaLabel="Filter by category"
            allLabel="All categories"
            noResultsMessage="No matching categories"
            terms={availableCategories}
            value={categorySlug}
            onChange={setCategorySlug}
          />

          <SearchableTaxonomyFilter
            id="portfolio-tag-filter"
            label="Tag"
            ariaLabel="Filter by tag"
            allLabel="All tags"
            noResultsMessage="No matching tags"
            terms={availableTags}
            value={tagSlug}
            onChange={setTagSlug}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
          <p role="status" aria-live="polite" className="text-sm text-gray-600">
            {hasActiveFilters
              ? `Showing ${filteredPortfolios.length} of ${portfolios.length} portfolios`
              : `${portfolios.length} ${portfolios.length === 1 ? 'portfolio' : 'portfolios'}`}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
            >
              <X aria-hidden="true" size={16} />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {filteredPortfolios.length > 0 ? (
        <section aria-label="Portfolio results" className="mt-4">
          <h2 className="sr-only">Portfolios</h2>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {filteredPortfolios.map((portfolio) => {
              const image =
                typeof portfolio.featuredImage === 'object' ? portfolio.featuredImage : null;
              const imageUrl = image?.cloudinaryURL || image?.url;
              const disciplines = (portfolio.disciplines ?? [])
                .map((item) => item.discipline)
                .filter((discipline): discipline is string => Boolean(discipline));

              return (
                <article
                  key={portfolio.id}
                  className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md"
                >
                  <Link
                    href={`/portfolios/${encodeURIComponent(portfolio.slug)}`}
                    className="flex flex-1 flex-col rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
                    aria-label={`View ${portfolio.title}`}
                  >
                    {imageUrl && (
                      <div className="relative aspect-[16/9] w-full bg-gray-100">
                        <Image
                          src={imageUrl}
                          alt={image?.alt || portfolio.title}
                          fill
                          unoptimized
                          sizes="(max-width: 639px) 50vw, (max-width: 1023px) 25vw, 25vw"
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div className="flex h-full flex-col p-4">
                      {(portfolio.industry || disciplines[0]) && (
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-rose-700">
                          {portfolio.industry || disciplines[0]}
                        </p>
                      )}
                      <h3 className="line-clamp-2 text-lg font-semibold leading-snug text-gray-900">
                        {portfolio.title}
                      </h3>
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-gray-600">
                        {portfolio.summary}
                      </p>
                    </div>
                  </Link>
                  {portfolio.projectUrl && (
                    <a
                      href={portfolio.projectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mx-4 mb-4 mt-auto inline-flex text-sm font-semibold text-rose-700 hover:text-rose-800"
                    >
                      View project
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="mt-4 rounded-xl border border-gray-200 bg-white p-8 text-center">
          <h2 className="font-semibold text-gray-900">No portfolios match these filters</h2>
          <p className="mt-1 text-sm text-gray-600">
            Try a different search term or adjust your filters.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
            >
              Clear search and filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
