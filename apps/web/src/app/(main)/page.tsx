import Image from 'next/image';
import { HomeCaseStudiesSection } from '@/components/HomeCaseStudiesSection';
import { HomeBlogSections } from '@/components/HomeBlogSections';
import { HomeServicesSection } from '@/components/HomeServicesSection';
import { HomePortfoliosSection } from '@/components/HomePortfoliosSection';
import { HomeTestimonialsSection } from '@/components/HomeTestimonialsSection';
import { getPostCategories, getPostTags, getPublishedPosts } from '@/lib/blogPosts';
import { getPublishedCaseStudies } from '@/lib/caseStudies';
import { getPublishedServices } from '@/lib/services';
import { getPublishedPortfolios } from '@/lib/portfolios';
import { getPublishedTestimonials } from '@/lib/testimonials';

export const dynamic = 'force-static';

export default async function Home() {
  const [categories, allTags, posts, services, portfolios, caseStudies, testimonials] = await Promise.all([
    getPostCategories(),
    getPostTags(),
    getPublishedPosts(),
    getPublishedServices(),
    getPublishedPortfolios(),
    getPublishedCaseStudies(),
    getPublishedTestimonials(),
  ]);
  const assignedTagIDs = new Set(
    posts.flatMap((post) =>
      (post.tags ?? []).map((tag) => (typeof tag === 'number' ? tag : tag.id)),
    ),
  );
  const tags = allTags.filter((tag) => assignedTagIDs.has(tag.id));

  return (
    <div className="m-[10px] flex flex-col gap-[10px]">
      <section
        aria-labelledby="home-banner-title"
        className="relative isolate flex h-36 items-center overflow-hidden rounded-2xl bg-gradient-to-r from-[#111111] via-[#111111] to-[#d71c1a] px-6 shadow-sm sm:h-44 sm:px-10 lg:h-52 lg:px-12"
      >
        <Image
          src="/digital-marketing-banner.svg"
          alt=""
          fill
          unoptimized
          sizes="100vw"
          className="-z-10 object-cover object-center md:object-right"
        />
        <div className="max-w-[200px] text-white sm:max-w-md">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-rose-200 sm:text-sm">
            Calsiter Digital
          </p>
          <h1 id="home-banner-title" className="text-xl font-bold leading-tight sm:text-2xl lg:text-3xl">
            Grow your brand with Calsiter.
          </h1>
          <p className="mt-2 hidden text-sm text-gray-200 sm:block">
            Digital marketing built around measurable growth.
          </p>
          <button
            type="button"
            className="mt-3 inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-[#d71c1a] to-[#111111] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:from-[#bd1917] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d71c1a]"
          >
            Our Services
          </button>
        </div>
      </section>

      <HomeBlogSections categories={categories} tags={tags} posts={posts} />
      <HomeServicesSection services={services} />
      <HomePortfoliosSection portfolios={portfolios} />
      <HomeCaseStudiesSection caseStudies={caseStudies} />
      <HomeTestimonialsSection testimonials={testimonials} />
    </div>
  );
}
