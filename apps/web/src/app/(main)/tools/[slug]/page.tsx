import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { BlogPostContent } from '@/components/BlogPostContent';
import { BlogPostTableOfContents } from '@/components/BlogPostTableOfContents';
import { ContentComments } from '@/components/ContentComments';
import { DetailPageShell } from '@/components/DetailPageShell';
import { MobileBlogPostTableOfContents } from '@/components/MobileBlogPostTableOfContents';
import { ToolCard } from '@/components/ToolCard';
import type { BlogHeading } from '@/lib/blogTableOfContents';
import { getBlogHeadings } from '@/lib/blogTableOfContents';
import type { ContentTaxonomyReference } from '@/lib/contentTaxonomy';
import {
  getPublishedToolBySlug,
  getPublishedTools,
  type PublishedTool,
  type ToolContentNode,
} from '@/lib/tools';

type ToolPageProps = {
  params: Promise<{ slug: string }>;
};

export const revalidate = 300;

const platformLabels: Record<string, string> = {
  api: 'API',
  android: 'Android',
  'browser-extension': 'Browser extension',
  ios: 'iOS',
  linux: 'Linux',
  macos: 'macOS',
  web: 'Web',
  windows: 'Windows',
};

const pricingLabels: Record<string, string> = {
  contact: 'Contact for pricing',
  enterprise: 'Enterprise',
  free: 'Free',
  freemium: 'Freemium',
  'one-time': 'One-time',
  paid: 'Paid',
  subscription: 'Subscription',
  'usage-based': 'Usage-based',
};

function getRelationIDs(relations: ContentTaxonomyReference[] | null | undefined): Set<number> {
  return new Set(
    (relations ?? []).flatMap((relation) =>
      typeof relation === 'number' ? [relation] : [relation.id],
    ),
  );
}

function getPopulatedRecords(
  relations: ContentTaxonomyReference[] | null | undefined,
): Exclude<ContentTaxonomyReference, number>[] {
  return (relations ?? []).filter(
    (relation): relation is Exclude<ContentTaxonomyReference, number> =>
      typeof relation !== 'number',
  );
}

function getRelatedTools(tool: PublishedTool, tools: PublishedTool[]): PublishedTool[] {
  const categoryIDs = getRelationIDs(tool.categories);
  const tagIDs = getRelationIDs(tool.tags);
  const otherTools = tools.filter((item) => item.slug !== tool.slug);
  const matchingTools = otherTools.filter(
    (item) =>
      [...getRelationIDs(item.categories)].some((id) => categoryIDs.has(id)) ||
      [...getRelationIDs(item.tags)].some((id) => tagIDs.has(id)),
  );
  return [...matchingTools, ...otherTools.filter((item) => !matchingTools.includes(item))].slice(
    0,
    3,
  );
}

function getWordCount(node: ToolContentNode | null | undefined): number {
  if (!node) return 0;
  const ownWords =
    typeof node.text === 'string' ? node.text.trim().split(/\s+/).filter(Boolean).length : 0;
  return ownWords + (node.children?.reduce((total, child) => total + getWordCount(child), 0) ?? 0);
}

function displayLabel(value: string, labels: Record<string, string>): string {
  return labels[value] ?? value.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export async function generateMetadata({ params }: ToolPageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = await getPublishedToolBySlug(slug);
  if (!tool) return { title: 'Tool not found | Calsiter' };

  const logo = typeof tool.logo === 'object' ? tool.logo : null;
  const image = logo?.cloudinaryURL || logo?.url;
  const description = tool.seo?.description || tool.summary;

  return {
    title: `${tool.seo?.title || tool.name} | Calsiter`,
    description,
    openGraph: {
      title: tool.seo?.title || tool.name,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function ToolPage({ params }: ToolPageProps) {
  const { slug } = await params;
  const [tool, tools] = await Promise.all([
    getPublishedToolBySlug(slug),
    getPublishedTools(),
  ]);
  if (!tool) notFound();

  const logo = typeof tool.logo === 'object' ? tool.logo : null;
  const logoUrl = logo?.cloudinaryURL || logo?.url;
  const categories = getPopulatedRecords(tool.categories);
  const tags = getPopulatedRecords(tool.tags);
  const descriptionHeadings = getBlogHeadings(tool.description?.root, 'tool-overview');
  const contentHeadings = getBlogHeadings(tool.content?.root, 'tool-insights');
  const headings: BlogHeading[] = [
    ...(tool.description?.root
      ? [{ id: 'tool-overview', title: 'Tool overview', level: 2, path: 'tool-overview' }]
      : []),
    ...descriptionHeadings,
    ...(tool.content?.root
      ? [{ id: 'tool-insights', title: 'Our perspective', level: 2, path: 'tool-insights' }]
      : []),
    ...contentHeadings,
  ];
  const relatedTools = getRelatedTools(tool, tools);
  const wordCount =
    getWordCount(tool.description?.root) + getWordCount(tool.content?.root);
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 220));
  const screenshots =
    tool.screenshots?.flatMap((screenshot) =>
      typeof screenshot === 'object' ? [screenshot] : [],
    ) ?? [];
  const platforms = (tool.platforms ?? []).map((platform) =>
    displayLabel(platform, platformLabels),
  );
  const pricingModels = (tool.pricingModels ?? []).map((model) =>
    displayLabel(model, pricingLabels),
  );

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-50 flex h-12 items-center justify-between gap-3 border-b border-gray-200 bg-white px-[10px] shadow-sm md:hidden">
        <Link
          href="/tools"
          className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-gray-600 hover:text-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-600"
        >
          <ArrowLeft aria-hidden="true" size={18} />
          All tools
        </Link>
        <MobileBlogPostTableOfContents title={tool.name} headings={headings} />
      </div>
      <div aria-hidden="true" className="h-12 md:hidden" />
      <DetailPageShell
        sidebar={<BlogPostTableOfContents title={tool.name} headings={headings} />}
      >
        <article className="overflow-hidden bg-white">
          <header className="w-full px-[10px] pt-[10px]">
            <div className="mb-8 hidden items-center justify-between gap-3 md:flex">
              <Link
                href="/tools"
                className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-gray-600 transition-colors hover:text-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-600"
              >
                <ArrowLeft aria-hidden="true" size={18} />
                All tools
              </Link>
            </div>

            {categories.length > 0 && (
              <ul className="mb-4 flex flex-wrap gap-2" aria-label="Tool categories">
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

            <div className="flex items-center gap-4">
              {logoUrl && (
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-gray-100 bg-gray-50 sm:h-20 sm:w-20">
                  <Image
                    src={logoUrl}
                    alt={logo?.alt || `${tool.name} logo`}
                    fill
                    priority
                    unoptimized
                    sizes="(max-width: 639px) 64px, 80px"
                    className="object-contain p-2"
                  />
                </div>
              )}
              <div className="min-w-0">
                <h1
                  id="article-title"
                  className="scroll-mt-24 text-3xl font-bold leading-tight tracking-tight text-gray-950 sm:text-4xl lg:text-5xl"
                >
                  {tool.name}
                </h1>
                <p className="mt-2 text-lg font-semibold leading-relaxed text-gray-800 sm:text-xl">
                  {tool.tagline}
                </p>
              </div>
            </div>
            <p className="mt-3 text-base leading-relaxed text-gray-600 sm:text-lg">
              {tool.summary}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-gray-100 pt-5 text-sm text-gray-600">
              {tool.vendorName && <span className="font-semibold text-gray-900">{tool.vendorName}</span>}
              {tool.vendorName && <span aria-hidden="true" className="text-gray-300">•</span>}
              <span>{readingMinutes} min read</span>
              {tool.verificationStatus === 'verified' && (
                <>
                  <span aria-hidden="true" className="text-gray-300">•</span>
                  <span className="font-medium text-emerald-700">Verified</span>
                </>
              )}
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={tool.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
              >
                Visit website
                <ArrowUpRight aria-hidden="true" size={16} />
              </a>
              {tool.documentationUrl && (
                <a
                  href={tool.documentationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-gray-400 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
                >
                  Documentation
                </a>
              )}
              {tool.pricingUrl && (
                <a
                  href={tool.pricingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:border-gray-400 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
                >
                  Pricing
                </a>
              )}
            </div>
          </header>

          {(pricingModels.length > 0 || platforms.length > 0 || tool.hasFreeTier) && (
            <section
              className="mt-8 grid gap-3 px-[10px] sm:grid-cols-2"
              aria-label="Tool details"
            >
              {pricingModels.length > 0 && (
                <div className="rounded-xl border border-gray-200 p-4">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Pricing
                  </h2>
                  <p className="mt-2 font-medium text-gray-900">
                    {pricingModels.join(', ')}
                    {tool.hasFreeTier ? ' · Free tier available' : ''}
                  </p>
                  {tool.pricingNote && (
                    <p className="mt-1 text-sm leading-relaxed text-gray-600">{tool.pricingNote}</p>
                  )}
                </div>
              )}
              {platforms.length > 0 && (
                <div className="rounded-xl border border-gray-200 p-4">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Available on
                  </h2>
                  <p className="mt-2 font-medium text-gray-900">{platforms.join(', ')}</p>
                </div>
              )}
              {tool.hasFreeTier && pricingModels.length === 0 && (
                <div className="rounded-xl border border-gray-200 p-4">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Pricing
                  </h2>
                  <p className="mt-2 font-medium text-gray-900">Free tier available</p>
                  {tool.pricingNote && (
                    <p className="mt-1 text-sm leading-relaxed text-gray-600">{tool.pricingNote}</p>
                  )}
                </div>
              )}
            </section>
          )}

          {screenshots.length > 0 && (
            <section className="mt-8 px-[10px]" aria-label="Tool screenshots">
              <div className="grid gap-3 sm:grid-cols-2">
                {screenshots.map((screenshot, index) => {
                  const imageUrl = screenshot.cloudinaryURL || screenshot.url;
                  if (!imageUrl) return null;
                  return (
                    <div
                      key={`${imageUrl}-${index}`}
                      className="relative aspect-[16/9] overflow-hidden rounded-xl bg-gray-100"
                    >
                      <Image
                        src={imageUrl}
                        alt={screenshot.alt || `${tool.name} screenshot ${index + 1}`}
                        fill
                        unoptimized
                        sizes="(max-width: 639px) 100vw, 50vw"
                        className="object-cover"
                      />
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <div className="w-full px-[10px] py-9 sm:py-12">
            {tool.description?.root && (
              <section id="tool-overview" className="border-b border-gray-100 pb-8">
                <h2 className="mb-5 text-2xl font-bold tracking-tight text-gray-950 sm:text-3xl">
                  Tool overview
                </h2>
                <BlogPostContent
                  content={tool.description.root}
                  headings={descriptionHeadings}
                />
              </section>
            )}

            {tool.content?.root && (
              <section
                id="tool-insights"
                className={`pb-8 ${tool.description?.root ? 'pt-8' : ''}`}
              >
                <h2 className="mb-5 text-2xl font-bold tracking-tight text-gray-950 sm:text-3xl">
                  Our perspective
                </h2>
                <BlogPostContent content={tool.content.root} headings={contentHeadings} />
              </section>
            )}

            {Boolean(tool.features?.length || tool.useCases?.length) && (
              <section className="grid gap-8 border-t border-gray-100 pt-8 sm:grid-cols-2">
                {Boolean(tool.features?.length) && (
                  <div>
                    <h2 className="text-xl font-bold text-gray-950">Key features</h2>
                    <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-700">
                      {tool.features?.flatMap((item, index) =>
                        item.feature ? [<li key={`${item.feature}-${index}`}>{item.feature}</li>] : [],
                      )}
                    </ul>
                  </div>
                )}
                {Boolean(tool.useCases?.length) && (
                  <div>
                    <h2 className="text-xl font-bold text-gray-950">Use cases</h2>
                    <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-700">
                      {tool.useCases?.flatMap((item, index) =>
                        item.useCase ? [<li key={`${item.useCase}-${index}`}>{item.useCase}</li>] : [],
                      )}
                    </ul>
                  </div>
                )}
              </section>
            )}

            {tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-6">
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

            {tool.affiliateDisclosure && (
              <p className="mt-6 rounded-lg bg-gray-50 p-3 text-xs leading-relaxed text-gray-600">
                {tool.affiliateDisclosure}
              </p>
            )}
          </div>
        </article>

        <ContentComments
          contentType="tools"
          contentId={tool.id}
          returnPath={`/tools/${encodeURIComponent(tool.slug)}`}
        />

        {relatedTools.length > 0 && (
          <section className="mt-8 px-[10px]" aria-labelledby="related-tools-title">
            <div className="mb-5">
              <h2 id="related-tools-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
                Related tools
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                Explore more tools for your next stage.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
              {relatedTools.map((relatedTool) => (
                <ToolCard key={relatedTool.id} tool={relatedTool} />
              ))}
            </div>
          </section>
        )}
      </DetailPageShell>
    </>
  );
}
