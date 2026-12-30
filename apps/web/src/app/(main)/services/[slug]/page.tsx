import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { BlogPostContent } from '@/components/BlogPostContent';
import { BlogPostTableOfContents } from '@/components/BlogPostTableOfContents';
import { ConsultationRequestModal } from '@/components/ConsultationRequestModal';
import { ContentComments } from '@/components/ContentComments';
import { DetailPageShell } from '@/components/DetailPageShell';
import { MobileBlogPostTableOfContents } from '@/components/MobileBlogPostTableOfContents';
import { getBlogHeadings } from '@/lib/blogTableOfContents';
import { getPublishedServiceBySlug, getPublishedServices } from '@/lib/services';

type ServicePageProps = {
  params: Promise<{ slug: string }>;
};

export const revalidate = 300;

export async function generateMetadata({ params }: ServicePageProps): Promise<Metadata> {
  const { slug } = await params;
  const service = await getPublishedServiceBySlug(slug);
  if (!service) return { title: 'Service not found | Calsiter' };

  const image =
    typeof service.featuredImage === 'object'
      ? service.featuredImage?.cloudinaryURL || service.featuredImage?.url
      : undefined;
  return {
    title: `${service.seo?.title || service.name} | Calsiter`,
    description: service.seo?.description || service.shortDescription || undefined,
    openGraph: {
      title: service.seo?.title || service.name,
      description: service.seo?.description || service.shortDescription || undefined,
      images: image ? [image] : undefined,
    },
  };
}

export default async function ServicePage({ params }: ServicePageProps) {
  const { slug } = await params;
  const [service, services] = await Promise.all([
    getPublishedServiceBySlug(slug),
    getPublishedServices(),
  ]);
  if (!service) notFound();

  const featuredImage =
    typeof service.featuredImage === 'object' ? service.featuredImage : null;
  const imageUrl = featuredImage?.cloudinaryURL || featuredImage?.url;
  const headings = getBlogHeadings(service.description?.root);
  const relatedServices = services.filter((item) => item.slug !== service.slug).slice(0, 3);

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-50 flex h-12 items-center justify-between gap-3 border-b border-gray-200 bg-white px-[10px] shadow-sm md:hidden">
        <Link
          href="/services"
          className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-gray-600 hover:text-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-600"
        >
          <ArrowLeft aria-hidden="true" size={18} />
          All services
        </Link>
        <MobileBlogPostTableOfContents title={service.name} headings={headings} />
      </div>
      <div aria-hidden="true" className="h-12 md:hidden" />
      <DetailPageShell
        sidebar={<BlogPostTableOfContents title={service.name} headings={headings} />}
      >
      <article className="overflow-hidden bg-white">
        <header className="w-full px-[10px] pt-[10px]">
          <div className="mb-8 hidden items-center justify-between gap-3 md:flex">
            <Link
              href="/services"
              className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-gray-600 transition-colors hover:text-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-600"
            >
              <ArrowLeft aria-hidden="true" size={18} />
              All services
            </Link>
          </div>
          <h1
            id="article-title"
            className="scroll-mt-24 text-3xl font-bold leading-tight tracking-tight text-gray-950 sm:text-4xl lg:text-5xl"
          >
            {service.name}
          </h1>
          {service.shortDescription && (
            <p className="mt-5 text-lg leading-relaxed text-gray-600 sm:text-xl">
              {service.shortDescription}
            </p>
          )}
        </header>

        {imageUrl && (
          <div className="px-[10px]">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-md bg-gray-100 shadow-sm lg:w-1/2">
              <Image
                src={imageUrl}
                alt={featuredImage?.alt || service.name}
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
          <div className="border-b border-gray-100 pb-8">
            <BlogPostContent content={service.description?.root} headings={headings} />
          </div>
        </div>
      </article>

      <ContentComments
        contentType="services"
        contentId={service.id}
        returnPath={`/services/${encodeURIComponent(service.slug)}`}
      />

      <section
        aria-labelledby="service-discussion-heading"
        className="mt-8 flex flex-col gap-5 rounded-3xl bg-gray-950 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-8"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-rose-300">
            Your next step
          </p>
          <h2
            id="service-discussion-heading"
            className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
          >
            Let’s talk about what you’re working toward.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-gray-300">
            Tell us what you want to improve. We’ll review your goals and help you identify a
            practical next step for {service.name}.
          </p>
        </div>
        <ConsultationRequestModal service={{ id: service.id, name: service.name }} />
      </section>

      {relatedServices.length > 0 && (
        <section className="mt-8 px-[10px]" aria-labelledby="related-services-title">
          <div className="mb-5">
            <h2 id="related-services-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
              Related services
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
            {relatedServices.map((relatedService) => {
              const image =
                typeof relatedService.featuredImage === 'object'
                  ? relatedService.featuredImage
                  : null;
              const imageUrl = image?.cloudinaryURL || image?.url;
              return (
                <Link
                  key={relatedService.id}
                  href={`/services/${encodeURIComponent(relatedService.slug)}`}
                  className="block h-full rounded-xl"
                >
                  <article className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                    {imageUrl && (
                      <div className="relative aspect-[16/9] w-full bg-gray-100">
                        <Image
                          src={imageUrl}
                          alt={image?.alt || relatedService.name}
                          fill
                          unoptimized
                          sizes="(max-width: 1023px) 50vw, 33vw"
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div className="p-4">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {relatedService.name}
                      </h3>
                      {relatedService.shortDescription && (
                        <p className="mt-2 text-sm text-gray-600">
                          {relatedService.shortDescription}
                        </p>
                      )}
                    </div>
                  </article>
                </Link>
              );
            })}
          </div>
        </section>
      )}
      </DetailPageShell>
    </>
  );
}
