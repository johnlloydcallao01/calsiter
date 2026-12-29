import Image from 'next/image';
import Link from 'next/link';
import type { PublishedPortfolio } from '@/lib/portfolios';

const HOME_PORTFOLIO_LIMIT = 8;

export function HomePortfoliosSection({ portfolios }: { portfolios: PublishedPortfolio[] }) {
  if (portfolios.length === 0) return null;
  const visiblePortfolios = portfolios.slice(0, HOME_PORTFOLIO_LIMIT);

  return (
    <section
      id="our-portfolios"
      aria-labelledby="home-portfolios-title"
      className="scroll-mt-20 mb-[15px]"
    >
      <div className="mb-5">
        <h2 id="home-portfolios-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
          Our Portfolios
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          Selected work across websites, search, advertising, and digital strategy.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {visiblePortfolios.map((portfolio) => {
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
                    sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw"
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
      {portfolios.length > HOME_PORTFOLIO_LIMIT && (
        <div className="mt-[10px] flex justify-center">
          <Link
            href="/portfolios"
            className="rounded-lg bg-gray-100 px-4 py-2 text-gray-900 transition-colors hover:bg-gray-200"
          >
            Show more
          </Link>
        </div>
      )}
    </section>
  );
}
