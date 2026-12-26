import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getPublishedPortfolios } from '@/lib/portfolios';

export const metadata = {
  title: 'Portfolios | Calsiter',
  description: 'Browse Calsiter’s portfolio of digital work.',
};

export const dynamic = 'force-static';

export default async function PortfoliosPage() {
  const portfolios = await getPublishedPortfolios();

  return (
    <div className="m-[10px]">
      <header className="mb-[10px]">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            aria-label="Back to home"
            title="Back to home"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-sm transition-colors hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
          >
            <ArrowLeft aria-hidden="true" size={20} strokeWidth={2} />
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">All portfolios</h1>
        </div>
        <p className="mt-1 text-sm text-gray-600">
          Browse selected work across websites, search, advertising, and digital strategy.
        </p>
      </header>

      {portfolios.length > 0 ? (
        <section aria-label="All portfolios">
          <h2 className="sr-only">Portfolios</h2>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {portfolios.map((portfolio) => {
              const image = typeof portfolio.featuredImage === 'object' ? portfolio.featuredImage : null;
              const imageUrl = image?.cloudinaryURL || image?.url;
              const disciplines = (portfolio.disciplines ?? [])
                .map((item) => item.discipline)
                .filter((discipline): discipline is string => Boolean(discipline));

              return (
                <article
                  key={portfolio.id}
                  className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md"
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
                    {portfolio.projectUrl && (
                      <a
                        href={portfolio.projectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-auto inline-flex pt-3 text-sm font-semibold text-rose-700 hover:text-rose-800"
                      >
                        View project
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <p className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600">
          No portfolios are available yet.
        </p>
      )}
    </div>
  );
}
