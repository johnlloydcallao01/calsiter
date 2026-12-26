import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getPublishedCaseStudies } from '@/lib/caseStudies';

export const metadata = {
  title: 'Case Studies | Calsiter',
  description: 'Explore Calsiter digital strategy and execution case studies.',
};

export const dynamic = 'force-static';

export default async function CaseStudiesPage() {
  const caseStudies = await getPublishedCaseStudies();

  return (
    <div className="p-[10px]">
      <header>
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-2 rounded-lg text-sm font-medium text-gray-600 hover:text-rose-700"
        >
          <ArrowLeft aria-hidden="true" size={18} />
          Home
        </Link>
        <h1 className="text-3xl font-bold text-gray-950 sm:text-4xl">Case Studies</h1>
        <p className="mt-2 text-lg text-gray-600">
          Illustrative examples of digital strategy and execution.
        </p>
      </header>

      {caseStudies.length > 0 ? (
        <div className="mt-8 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {caseStudies.map((caseStudy) => {
            const image =
              typeof caseStudy.featuredImage === 'object'
                ? caseStudy.featuredImage
                : null;
            const imageUrl = image?.cloudinaryURL || image?.url;
            return (
              <Link
                key={caseStudy.id}
                href={`/case-studies/${encodeURIComponent(caseStudy.slug)}`}
                className="block h-full rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
              >
                <article className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md">
                  {imageUrl && (
                    <div className="relative aspect-[16/9] w-full bg-gray-100">
                      <Image
                        src={imageUrl}
                        alt={image?.alt || caseStudy.title}
                        fill
                        unoptimized
                        sizes="(max-width: 639px) 50vw, (max-width: 1023px) 25vw, 25vw"
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="p-4">
                    <p className="text-xs font-medium text-gray-500">
                      {caseStudy.industry}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold leading-snug text-gray-900">
                      {caseStudy.title}
                    </h2>
                    <p className="mt-2 line-clamp-3 text-sm text-gray-600">
                      {caseStudy.executiveSummary}
                    </p>
                  </div>
                </article>
              </Link>
            );
          })}
        </div>
      ) : (
        <p className="mt-8 rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600">
          No case studies are available yet.
        </p>
      )}
    </div>
  );
}
