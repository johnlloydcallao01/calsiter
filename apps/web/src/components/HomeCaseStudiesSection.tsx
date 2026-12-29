import Image from 'next/image';
import Link from 'next/link';
import type { PublishedCaseStudy } from '@/lib/caseStudies';

const HOME_CASE_STUDY_LIMIT = 8;

export function HomeCaseStudiesSection({
  caseStudies,
}: {
  caseStudies: PublishedCaseStudy[];
}) {
  if (caseStudies.length === 0) return null;
  const visibleCaseStudies = caseStudies.slice(0, HOME_CASE_STUDY_LIMIT);

  return (
    <section
      id="case-studies"
      aria-labelledby="home-case-studies-title"
      className="scroll-mt-20 mb-[15px]"
    >
      <div className="mb-5">
        <h2 id="home-case-studies-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
          Case Studies
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          Illustrative examples of digital strategy and execution. Client profiles and outcomes are
          fictional.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {visibleCaseStudies.map((caseStudy) => {
          const image =
            typeof caseStudy.featuredImage === 'object' ? caseStudy.featuredImage : null;
          const imageUrl = image?.cloudinaryURL || image?.url;
          const relatedServices = (caseStudy.relatedServices ?? []).flatMap((service) =>
            typeof service === 'number' ? [] : [service.name],
          );
          const featuredResult = caseStudy.results?.[0];

          return (
            <Link
              key={caseStudy.id}
              href={`/case-studies/${encodeURIComponent(caseStudy.slug)}`}
              className="block h-full rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
              aria-label={`View ${caseStudy.title}`}
            >
              <article className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md">
                {imageUrl && (
                  <div className="relative aspect-[16/9] w-full bg-gray-100">
                    <Image
                      src={imageUrl}
                      alt={image?.alt || caseStudy.title}
                      fill
                      unoptimized
                      sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw"
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="flex h-full flex-col p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">
                    Illustrative sample
                  </p>
                  <p className="mt-2 text-xs font-medium text-gray-500">{caseStudy.industry}</p>
                  <h3 className="mt-1 line-clamp-2 text-lg font-semibold leading-snug text-gray-900">
                    {caseStudy.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-gray-600">
                    {caseStudy.executiveSummary}
                  </p>
                  {featuredResult && (
                    <p className="mt-3 border-l-2 border-rose-600 pl-3 text-sm text-gray-700">
                      <span className="font-semibold">{featuredResult.metric}: </span>
                      {featuredResult.value}
                    </p>
                  )}
                  {relatedServices.length > 0 && (
                    <ul className="mt-auto flex flex-wrap gap-1.5 pt-3" aria-label="Related services">
                      {relatedServices.map((service) => (
                        <li
                          key={service}
                          className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-700"
                        >
                          {service}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            </Link>
          );
        })}
      </div>
      {caseStudies.length > HOME_CASE_STUDY_LIMIT && (
        <div className="mt-[10px] flex justify-center">
          <Link
            href="/case-studies"
            className="rounded-lg bg-gray-100 px-4 py-2 text-gray-900 transition-colors hover:bg-gray-200"
          >
            Show more
          </Link>
        </div>
      )}
    </section>
  );
}
