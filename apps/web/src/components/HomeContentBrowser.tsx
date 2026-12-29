'use client';

import { useEffect, useMemo, useState } from 'react';
import { HomeBlogSections } from '@/components/HomeBlogSections';
import { HomeCaseStudiesSection } from '@/components/HomeCaseStudiesSection';
import { HomePortfoliosSection } from '@/components/HomePortfoliosSection';
import { HomeServicesSection } from '@/components/HomeServicesSection';
import { HomeTestimonialsSection } from '@/components/HomeTestimonialsSection';
import { HomeToolsSection } from '@/components/HomeToolsSection';
import type { BlogPost } from '@/lib/blogPosts';
import type { PublishedCaseStudy } from '@/lib/caseStudies';
import type { ContentCategory, ContentTag, ContentTaxonomyReference, ContentTaxonomyRelations } from '@/lib/contentTaxonomy';
import type { PublishedPortfolio } from '@/lib/portfolios';
import type { PublishedService } from '@/lib/services';
import type { PublishedTestimonial } from '@/lib/testimonials';
import type { PublishedTool } from '@/lib/tools';

type Props = {
  categories: ContentCategory[];
  tags: ContentTag[];
  posts: BlogPost[];
  services: PublishedService[];
  portfolios: PublishedPortfolio[];
  caseStudies: PublishedCaseStudy[];
  tools: PublishedTool[];
  testimonials: PublishedTestimonial[];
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
  selectedSlug: string | null,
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

function filterContent<T extends ContentTaxonomyRelations>(
  records: T[],
  categories: ContentCategory[],
  tags: ContentTag[],
  selectedCategorySlug: string | null,
  selectedTagSlug: string | null,
): T[] {
  return records.filter(
    (record) =>
      matchesSelectedTerm(record.categories, categories, selectedCategorySlug) &&
      matchesSelectedTerm(record.tags, tags, selectedTagSlug),
  );
}

export function HomeContentBrowser({
  categories,
  tags,
  posts,
  services,
  portfolios,
  caseStudies,
  tools,
  testimonials,
}: Props) {
  const allContent = useMemo(
    () => [...posts, ...services, ...portfolios, ...caseStudies, ...tools, ...testimonials],
    [posts, services, portfolios, caseStudies, tools, testimonials],
  );
  const availableCategories = useMemo(() => {
    const assigned = getAssignedIDs(allContent, 'categories');
    return categories.filter((category) => assigned.has(category.id));
  }, [allContent, categories]);
  const availableTags = useMemo(() => {
    const assigned = getAssignedIDs(allContent, 'tags');
    return tags.filter((tag) => assigned.has(tag.id));
  }, [allContent, tags]);
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string | null>(null);
  const [selectedTagSlug, setSelectedTagSlug] = useState<string | null>(null);

  useEffect(() => {
    const syncSelectedFilters = () => {
      const searchParams = new URLSearchParams(window.location.search);
      const categorySlug = searchParams.get('category');
      const tagSlug = searchParams.get('tag');
      setSelectedCategorySlug(
        categorySlug && availableCategories.some((category) => category.slug === categorySlug)
          ? categorySlug
          : null,
      );
      setSelectedTagSlug(
        tagSlug && availableTags.some((tag) => tag.slug === tagSlug) ? tagSlug : null,
      );
    };

    syncSelectedFilters();
    window.addEventListener('popstate', syncSelectedFilters);
    return () => window.removeEventListener('popstate', syncSelectedFilters);
  }, [availableCategories, availableTags]);

  const selectCategory = (slug: string) => {
    const nextSlug = selectedCategorySlug === slug ? null : slug;
    const url = new URL(window.location.href);
    if (nextSlug) {
      url.searchParams.set('category', nextSlug);
    } else {
      url.searchParams.delete('category');
    }
    window.history.pushState(null, '', `${url.pathname}${url.search}${url.hash}`);
    setSelectedCategorySlug(nextSlug);
  };

  const selectTag = (slug: string) => {
    const nextSlug = selectedTagSlug === slug ? null : slug;
    const url = new URL(window.location.href);
    if (nextSlug) {
      url.searchParams.set('tag', nextSlug);
    } else {
      url.searchParams.delete('tag');
    }
    window.history.pushState(null, '', `${url.pathname}${url.search}${url.hash}`);
    setSelectedTagSlug(nextSlug);
  };

  const filteredPosts = useMemo(
    () =>
      filterContent(posts, availableCategories, availableTags, selectedCategorySlug, selectedTagSlug),
    [posts, availableCategories, availableTags, selectedCategorySlug, selectedTagSlug],
  );
  const filteredServices = useMemo(
    () =>
      filterContent(services, availableCategories, availableTags, selectedCategorySlug, selectedTagSlug),
    [services, availableCategories, availableTags, selectedCategorySlug, selectedTagSlug],
  );
  const filteredPortfolios = useMemo(
    () =>
      filterContent(portfolios, availableCategories, availableTags, selectedCategorySlug, selectedTagSlug),
    [portfolios, availableCategories, availableTags, selectedCategorySlug, selectedTagSlug],
  );
  const filteredCaseStudies = useMemo(
    () =>
      filterContent(caseStudies, availableCategories, availableTags, selectedCategorySlug, selectedTagSlug),
    [caseStudies, availableCategories, availableTags, selectedCategorySlug, selectedTagSlug],
  );
  const filteredTools = useMemo(
    () =>
      filterContent(tools, availableCategories, availableTags, selectedCategorySlug, selectedTagSlug),
    [tools, availableCategories, availableTags, selectedCategorySlug, selectedTagSlug],
  );
  const filteredTestimonials = useMemo(
    () =>
      filterContent(testimonials, availableCategories, availableTags, selectedCategorySlug, selectedTagSlug),
    [testimonials, availableCategories, availableTags, selectedCategorySlug, selectedTagSlug],
  );

  return (
    <>
      <HomeBlogSections
        categories={availableCategories}
        tags={availableTags}
        posts={filteredPosts}
        selectedCategorySlug={selectedCategorySlug}
        selectedTagSlug={selectedTagSlug}
        onCategorySelect={selectCategory}
        onTagSelect={selectTag}
      />
      <HomeServicesSection services={filteredServices} />
      <HomePortfoliosSection portfolios={filteredPortfolios} />
      <HomeCaseStudiesSection caseStudies={filteredCaseStudies} />
      <HomeToolsSection tools={filteredTools} />
      <HomeTestimonialsSection testimonials={filteredTestimonials} />
    </>
  );
}
