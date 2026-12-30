import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { BlogPostContent } from '@/components/BlogPostContent';
import { BlogPostTableOfContents } from '@/components/BlogPostTableOfContents';
import { ContentComments } from '@/components/ContentComments';
import { DetailPageShell } from '@/components/DetailPageShell';
import { MobileBlogPostTableOfContents } from '@/components/MobileBlogPostTableOfContents';
import type { BlogHeading } from '@/lib/blogTableOfContents';
import { getBlogHeadings } from '@/lib/blogTableOfContents';
import {
  getPublishedCaseStudies,
  getPublishedCaseStudyBySlug,
} from '@/lib/caseStudies';

type CaseStudyPageProps = {
  params: Promise<{ slug: string }>;
};

export const revalidate = 300;

export async function generateMetadata({
  params,
}: CaseStudyPageProps): Promise<Metadata> {
  const { slug } = await params;
  const caseStudy = await getPublishedCaseStudyBySlug(slug);
  if (!caseStudy) return { title: 'Case study not found | Calsiter' };

  const image =
    typeof caseStudy.featuredImage === 'object'
      ? caseStudy.featuredImage?.cloudinaryURL || caseStudy.featuredImage?.url
      : undefined;
  return {
    title: `${caseStudy.seo?.title || caseStudy.title} | Calsiter`,
    description: caseStudy.seo?.description || caseStudy.executiveSummary,
    openGraph: {
      title: caseStudy.seo?.title || caseStudy.title,
      description: caseStudy.seo?.description || caseStudy.executiveSummary,
      images: image ? [image] : undefined,
    },
  };
}

export default async function CaseStudyPage({ params }: CaseStudyPageProps) {
  const { slug } = await params;
  const [caseStudy, caseStudies] = await Promise.all([
    getPublishedCaseStudyBySlug(slug),
    getPublishedCaseStudies(),
  ]);
  if (!caseStudy) notFound();

  const featuredImage =
    typeof caseStudy.featuredImage === 'object' ? caseStudy.featuredImage : null;
  const imageUrl = featuredImage?.cloudinaryURL || featuredImage?.url;
  const relatedServices = (caseStudy.relatedServices ?? []).flatMap((service) =>
    typeof service === 'number' ? [] : [service],
  );
  const challengeHeadings = getBlogHeadings(caseStudy.challenge?.root, 'challenge');
  const approachHeadings = getBlogHeadings(caseStudy.approach?.root, 'approach');
  const executionHeadings = getBlogHeadings(caseStudy.execution?.root, 'execution');
  const headings: BlogHeading[] = [
    { id: 'challenge', title: 'Challenge', level: 2, path: 'challenge' },
    ...challengeHeadings.filter((heading) => heading.level > 2),
    { id: 'objectives', title: 'Objectives', level: 2, path: 'objectives' },
    { id: 'approach', title: 'Approach', level: 2, path: 'approach' },
    ...approachHeadings.filter((heading) => heading.level > 2),
    { id: 'execution', title: 'Execution', level: 2, path: 'execution' },
    ...executionHeadings.filter((heading) => heading.level > 2),
    { id: 'results', title: 'Results', level: 2, path: 'results' },
  ];
  const relatedCaseStudies = caseStudies
    .filter((item) => item.slug !== caseStudy.slug)
    .slice(0, 3);

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-50 flex h-12 items-center justify-between gap-3 border-b border-gray-200 bg-white px-[10px] shadow-sm md:hidden">
        <Link
          href="/case-studies"
          className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-gray-600 hover:text-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-600"
        >
          <ArrowLeft aria-hidden="true" size={18} />
          All case studies
        </Link>
        <MobileBlogPostTableOfContents title={caseStudy.title} headings={headings} />
      </div>
      <div aria-hidden="true" className="h-12 md:hidden" />
      <DetailPageShell
        sidebar={
          <BlogPostTableOfContents title={caseStudy.title} headings={headings} />
        }
      >
      <article className="overflow-hidden bg-white">
        <header className="w-full px-[10px] pt-[10px]">
          <div className="mb-8 hidden items-center justify-between gap-3 md:flex">
            <Link
              href="/case-studies"
              className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-gray-600 transition-colors hover:text-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-600"
            >
              <ArrowLeft aria-hidden="true" size={18} />
              All case studies
            </Link>
          </div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-rose-700">
            Illustrative case study
          </p>
          <h1
            id="article-title"
            className="scroll-mt-24 text-3xl font-bold leading-tight tracking-tight text-gray-950 sm:text-4xl lg:text-5xl"
          >
            {caseStudy.title}
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-gray-600 sm:text-xl">
            {caseStudy.executiveSummary}
          </p>
          <dl className="mt-7 grid gap-4 border-t border-gray-100 pt-5 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Industry</dt>
              <dd className="mt-1 font-medium text-gray-900">{caseStudy.industry}</dd>
            </div>
            {caseStudy.engagementType && (
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Engagement</dt>
                <dd className="mt-1 font-medium text-gray-900">{caseStudy.engagementType}</dd>
              </div>
            )}
            {caseStudy.projectDuration && (
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Duration</dt>
                <dd className="mt-1 font-medium text-gray-900">{caseStudy.projectDuration}</dd>
              </div>
            )}
          </dl>
        </header>

        {imageUrl && (
          <div className="px-[10px]">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-md bg-gray-100 shadow-sm lg:w-1/2">
              <Image
                src={imageUrl}
                alt={featuredImage?.alt || caseStudy.title}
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
          <section id="challenge" className="scroll-mt-24 border-b border-gray-100 pb-8">
            <h2 className="mb-5 text-2xl font-bold text-gray-950 sm:text-3xl">Challenge</h2>
            <BlogPostContent
              content={caseStudy.challenge?.root}
              headings={challengeHeadings}
            />
          </section>

          {caseStudy.objectives && caseStudy.objectives.length > 0 && (
            <section id="objectives" className="scroll-mt-24 border-b border-gray-100 py-8">
              <h2 className="mb-5 text-2xl font-bold text-gray-950 sm:text-3xl">Objectives</h2>
              <ul className="space-y-3">
                {caseStudy.objectives.map((objective, index) => (
                  <li key={`${objective.objective}-${index}`} className="flex gap-3 text-gray-700">
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-rose-600" />
                    <span>{objective.objective}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section id="approach" className="scroll-mt-24 border-b border-gray-100 py-8">
            <h2 className="mb-5 text-2xl font-bold text-gray-950 sm:text-3xl">Approach</h2>
            <BlogPostContent
              content={caseStudy.approach?.root}
              headings={approachHeadings}
            />
          </section>

          <section id="execution" className="scroll-mt-24 border-b border-gray-100 py-8">
            <h2 className="mb-5 text-2xl font-bold text-gray-950 sm:text-3xl">Execution</h2>
            <BlogPostContent
              content={caseStudy.execution?.root}
              headings={executionHeadings}
            />
          </section>

          {caseStudy.results && caseStudy.results.length > 0 && (
            <section id="results" className="scroll-mt-24 py-8">
              <h2 className="mb-5 text-2xl font-bold text-gray-950 sm:text-3xl">Results</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {caseStudy.results.map((result, index) => (
                  <div key={`${result.metric}-${index}`} className="rounded-xl border border-gray-200 p-4">
                    <p className="text-sm font-semibold text-gray-900">{result.metric}</p>
                    <p className="mt-2 text-gray-700">{result.value}</p>
                    {result.context && (
                      <p className="mt-2 text-xs text-gray-500">{result.context}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {relatedServices.length > 0 && (
            <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-6">
              <span className="mr-1 text-sm font-semibold text-gray-700">Related services</span>
              {relatedServices.map((service) => (
                <Link
                  key={service.id}
                  href={service.slug ? `/services/${encodeURIComponent(service.slug)}` : '/services'}
                  className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-200"
                >
                  {service.name}
                </Link>
              ))}
            </div>
          )}
        </div>
      </article>

      <ContentComments
        contentType="case-studies"
        contentId={caseStudy.id}
        returnPath={`/case-studies/${encodeURIComponent(caseStudy.slug)}`}
      />

      {relatedCaseStudies.length > 0 && (
        <section className="mt-8 px-[10px]" aria-labelledby="related-case-studies-title">
          <div className="mb-5">
            <h2 id="related-case-studies-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
              More case studies
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
            {relatedCaseStudies.map((relatedCaseStudy) => (
              <Link
                key={relatedCaseStudy.id}
                href={`/case-studies/${encodeURIComponent(relatedCaseStudy.slug)}`}
                className="block"
              >
                <article className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                  <div className="p-4">
                    <p className="text-xs text-gray-500">{relatedCaseStudy.industry}</p>
                    <h3 className="mt-1 text-lg font-semibold text-gray-900">
                      {relatedCaseStudy.title}
                    </h3>
                  </div>
                </article>
              </Link>
            ))}
          </div>
        </section>
      )}
      </DetailPageShell>
    </>
  );
}
