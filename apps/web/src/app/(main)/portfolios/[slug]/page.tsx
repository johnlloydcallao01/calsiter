import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { BlogPostContent } from '@/components/BlogPostContent';
import { BlogPostTableOfContents } from '@/components/BlogPostTableOfContents';
import { ContentComments } from '@/components/ContentComments';
import { DetailPageShell } from '@/components/DetailPageShell';
import { MobileBlogPostTableOfContents } from '@/components/MobileBlogPostTableOfContents';
import { getBlogHeadings } from '@/lib/blogTableOfContents';
import { getPublishedPortfolioBySlug } from '@/lib/portfolios';

type PortfolioPageProps = {
  params: Promise<{ slug: string }>;
};

export const revalidate = 300;

export async function generateMetadata({ params }: PortfolioPageProps): Promise<Metadata> {
  const { slug } = await params;
  const portfolio = await getPublishedPortfolioBySlug(slug);
  if (!portfolio) return { title: 'Portfolio not found | Calsiter' };

  const image =
    typeof portfolio.featuredImage === 'object'
      ? portfolio.featuredImage?.cloudinaryURL || portfolio.featuredImage?.url
      : undefined;
  const description = portfolio.seo?.description || portfolio.summary;

  return {
    title: `${portfolio.seo?.title || portfolio.title} | Calsiter`,
    description,
    openGraph: {
      title: portfolio.seo?.title || portfolio.title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function PortfolioPage({ params }: PortfolioPageProps) {
  const { slug } = await params;
  const portfolio = await getPublishedPortfolioBySlug(slug);
  if (!portfolio) notFound();

  const featuredImage =
    typeof portfolio.featuredImage === 'object' ? portfolio.featuredImage : null;
  const imageUrl = featuredImage?.cloudinaryURL || featuredImage?.url;
  const headings = getBlogHeadings(portfolio.description?.root);
  const categories =
    portfolio.categories?.flatMap((category) =>
      typeof category === 'number' ? [] : [category],
    ) ?? [];
  const tags =
    portfolio.tags?.flatMap((tag) => (typeof tag === 'number' ? [] : [tag])) ?? [];
  const services = (portfolio.relatedServices ?? []).flatMap((service) =>
    typeof service === 'number' ? [] : [service],
  );
  const relatedCaseStudy =
    portfolio.relatedCaseStudy && typeof portfolio.relatedCaseStudy === 'object'
      ? portfolio.relatedCaseStudy
      : null;
  const disciplines = (portfolio.disciplines ?? [])
    .map((item) => item.discipline)
    .filter((discipline): discipline is string => Boolean(discipline));

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-50 flex h-12 items-center justify-between gap-3 border-b border-gray-200 bg-white px-[10px] shadow-sm md:hidden">
        <Link
          href="/portfolios"
          className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-gray-600 hover:text-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-600"
        >
          <ArrowLeft aria-hidden="true" size={18} />
          All portfolios
        </Link>
        <MobileBlogPostTableOfContents title={portfolio.title} headings={headings} />
      </div>
      <div aria-hidden="true" className="h-12 md:hidden" />
      <DetailPageShell
        sidebar={<BlogPostTableOfContents title={portfolio.title} headings={headings} />}
      >
      <article className="overflow-hidden bg-white">
        <header className="w-full px-[10px] pt-[10px]">
          <div className="mb-8 hidden items-center justify-between gap-3 md:flex">
            <Link
              href="/portfolios"
              className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-gray-600 transition-colors hover:text-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-600"
            >
              <ArrowLeft aria-hidden="true" size={18} />
              All portfolios
            </Link>
          </div>

          {categories.length > 0 && (
            <ul className="mb-4 flex flex-wrap gap-2" aria-label="Portfolio categories">
              {categories.map((category) => (
                <li
                  key={category.id}
                  className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800"
                >
                  {category.name}
                </li>
              ))}
            </ul>
          )}

          <h1
            id="article-title"
            className="scroll-mt-24 text-3xl font-bold leading-tight tracking-tight text-gray-950 sm:text-4xl lg:text-5xl"
          >
            {portfolio.title}
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-gray-600 sm:text-xl">
            {portfolio.summary}
          </p>
          <dl className="mt-7 grid gap-4 border-t border-gray-100 pt-5 sm:grid-cols-3">
            {portfolio.clientName && (
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Client</dt>
                <dd className="mt-1 font-medium text-gray-900">{portfolio.clientName}</dd>
              </div>
            )}
            {portfolio.industry && (
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Industry</dt>
                <dd className="mt-1 font-medium text-gray-900">{portfolio.industry}</dd>
              </div>
            )}
            {portfolio.completionDate && (
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Completed</dt>
                <dd className="mt-1 font-medium text-gray-900">
                  {new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(
                    new Date(portfolio.completionDate),
                  )}
                </dd>
              </div>
            )}
          </dl>
        </header>

        {imageUrl && (
          <div className="px-[10px]">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-md bg-gray-100 shadow-sm lg:w-1/2">
              <Image
                src={imageUrl}
                alt={featuredImage?.alt || portfolio.title}
                fill
                priority
                unoptimized
                sizes="100vw"
                className="object-cover"
              />
            </div>
          </div>
        )}

        <div className="w-full px-[10px] py-9 sm:py-12">
          {portfolio.description?.root && (
            <div className="border-b border-gray-100 pb-8">
              <BlogPostContent content={portfolio.description.root} headings={headings} />
            </div>
          )}

          {disciplines.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 py-6">
              <span className="mr-1 text-sm font-semibold text-gray-700">Disciplines</span>
              {disciplines.map((discipline) => (
                <span
                  key={discipline}
                  className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700"
                >
                  {discipline}
                </span>
              ))}
            </div>
          )}

          {tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-6">
              <span className="mr-1 text-sm font-semibold text-gray-700">Topics</span>
              {tags.map((tag) => (
                <span
                  key={tag.id}
                  className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700"
                >
                  {tag.name}
                </span>
              ))}
            </div>
          )}

          {(services.length > 0 || relatedCaseStudy || portfolio.projectUrl) && (
            <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-6">
              {services.map((service) =>
                service.slug ? (
                  <Link
                    key={service.id}
                    href={`/services/${encodeURIComponent(service.slug)}`}
                    className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-200"
                  >
                    {service.name}
                  </Link>
                ) : (
                  <span
                    key={service.id}
                    className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700"
                  >
                    {service.name}
                  </span>
                ),
              )}
              {relatedCaseStudy?.slug && (
                <Link
                  href={`/case-studies/${encodeURIComponent(relatedCaseStudy.slug)}`}
                  className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-200"
                >
                  Related case study: {relatedCaseStudy.title}
                </Link>
              )}
              {portfolio.projectUrl && (
                <a
                  href={portfolio.projectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                >
                  View live project
                  <ExternalLink aria-hidden="true" size={13} />
                </a>
              )}
            </div>
          )}

          {(portfolio.gallery ?? []).some((image) => typeof image !== 'number') && (
            <section className="mt-8" aria-labelledby="portfolio-gallery-title">
              <h2 id="portfolio-gallery-title" className="mb-4 text-xl font-bold text-gray-950">
                Project gallery
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {(portfolio.gallery ?? []).flatMap((item, index) => {
                  if (typeof item === 'number') return [];
                  const src = item.cloudinaryURL || item.url;
                  if (!src) return [];
                  return [
                    <div
                      key={`${src}-${index}`}
                      className="relative aspect-[16/10] overflow-hidden rounded-xl bg-gray-100"
                    >
                      <Image
                        src={src}
                        alt={item.alt || `${portfolio.title} project image`}
                        fill
                        unoptimized
                        sizes="(max-width: 639px) 100vw, 50vw"
                        className="object-cover"
                      />
                    </div>,
                  ];
                })}
              </div>
            </section>
          )}
        </div>
      </article>

      <ContentComments
        contentType="portfolios"
        contentId={portfolio.id}
        returnPath={`/portfolios/${encodeURIComponent(portfolio.slug)}`}
      />
      </DetailPageShell>
    </>
  );
}
