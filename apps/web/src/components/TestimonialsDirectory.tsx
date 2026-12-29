'use client';

import Image from 'next/image';
import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SearchableTaxonomyFilter } from '@/components/SearchableTaxonomyFilter';
import type {
  ContentCategory,
  ContentTag,
  ContentTaxonomyReference,
  ContentTaxonomyRelations,
} from '@/lib/contentTaxonomy';
import type { PublishedTestimonial } from '@/lib/testimonials';

type Props = {
  testimonials: PublishedTestimonial[];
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

export function TestimonialsDirectory({ testimonials, categories, tags }: Props) {
  const availableCategories = useMemo(() => {
    const assigned = getAssignedIDs(testimonials, 'categories');
    return categories.filter((category) => assigned.has(category.id));
  }, [categories, testimonials]);
  const availableTags = useMemo(() => {
    const assigned = getAssignedIDs(testimonials, 'tags');
    return tags.filter((tag) => assigned.has(tag.id));
  }, [tags, testimonials]);
  const [query, setQuery] = useState('');
  const [categorySlug, setCategorySlug] = useState('');
  const [tagSlug, setTagSlug] = useState('');

  const filteredTestimonials = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return testimonials.filter((testimonial) => {
      if (!matchesSelectedTerm(testimonial.categories, availableCategories, categorySlug)) {
        return false;
      }
      if (!matchesSelectedTerm(testimonial.tags, availableTags, tagSlug)) {
        return false;
      }
      if (!normalizedQuery) return true;

      const caseStudy =
        testimonial.caseStudy && typeof testimonial.caseStudy === 'object'
          ? testimonial.caseStudy
          : null;
      const searchableText = [
        testimonial.quote,
        testimonial.attributionName,
        testimonial.attributionRole,
        testimonial.organization,
        testimonial.organizationWebsite,
        ...(testimonial.relatedServices ?? []).flatMap((service) =>
          typeof service === 'number' ? [] : [service.name],
        ),
        caseStudy?.title,
        caseStudy?.industry,
        caseStudy?.executiveSummary,
        ...getTermNames(testimonial.categories, availableCategories),
        ...getTermNames(testimonial.tags, availableTags),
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
    query,
    tagSlug,
    testimonials,
  ]);

  const hasActiveFilters = Boolean(query.trim() || categorySlug || tagSlug);
  const clearFilters = () => {
    setQuery('');
    setCategorySlug('');
    setTagSlug('');
  };

  if (testimonials.length === 0) {
    return (
      <p className="mt-8 rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600">
        No testimonials are available yet.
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
                aria-label="Search testimonials"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search testimonials by quote, person, organization, or topic"
                className="h-11 w-full rounded-lg border border-gray-300 bg-gray-50 pl-10 pr-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 hover:border-gray-400 focus:border-rose-600 focus:bg-white focus:ring-4 focus:ring-rose-100"
              />
            </div>
          </label>

          <SearchableTaxonomyFilter
            id="testimonial-category-filter"
            label="Category"
            ariaLabel="Filter by category"
            allLabel="All categories"
            noResultsMessage="No matching categories"
            terms={availableCategories}
            value={categorySlug}
            onChange={setCategorySlug}
          />

          <SearchableTaxonomyFilter
            id="testimonial-tag-filter"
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
              ? `Showing ${filteredTestimonials.length} of ${testimonials.length} testimonials`
              : `${testimonials.length} ${testimonials.length === 1 ? 'testimonial' : 'testimonials'}`}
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

      {filteredTestimonials.length > 0 ? (
        <section aria-label="Testimonial results" className="mt-4">
          <h2 className="sr-only">Testimonials</h2>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {filteredTestimonials.map((testimonial) => {
              const portrait =
                typeof testimonial.portrait === 'object' ? testimonial.portrait : null;
              const portraitUrl = portrait?.cloudinaryURL || portrait?.url;
              return (
                <article
                  key={testimonial.id}
                  className="flex h-full flex-col justify-between rounded-2xl bg-[#111111] p-6 text-white shadow-sm"
                >
                  <blockquote className="font-serif text-xl leading-relaxed">
                    “{testimonial.quote}”
                  </blockquote>
                  <div className="mt-8 flex items-center gap-4 border-t border-white/15 pt-5">
                    {portraitUrl ? (
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full">
                        <Image
                          src={portraitUrl}
                          alt={portrait?.alt || testimonial.attributionName}
                          fill
                          unoptimized
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div
                        aria-hidden="true"
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#d71c1a] text-lg font-bold"
                      >
                        {testimonial.attributionName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold">{testimonial.attributionName}</p>
                      {(testimonial.attributionRole || testimonial.organization) && (
                        <p className="mt-1 text-sm text-gray-300">
                          {[testimonial.attributionRole, testimonial.organization]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="mt-4 rounded-xl border border-gray-200 bg-white p-8 text-center">
          <h2 className="font-semibold text-gray-900">No testimonials match these filters</h2>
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
