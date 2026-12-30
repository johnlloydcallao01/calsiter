import Image from 'next/image';
import Link from 'next/link';
import { ConsultationRequestModal } from '@/components/ConsultationRequestModal';
import { HomeContentBrowser } from '@/components/HomeContentBrowser';
import { getHomeContent } from '@/lib/homeContent';

export const dynamic = 'force-static';

export default async function Home() {
  const {
    categories,
    tags,
    posts,
    services,
    portfolios,
    caseStudies,
    tools,
    testimonials,
  } = await getHomeContent();

  return (
    <div className="m-[10px] flex flex-col">
      <section
        aria-labelledby="home-banner-title"
        className="relative isolate mb-[15px] flex min-h-36 items-center overflow-hidden rounded-2xl bg-gradient-to-r from-[#111111] via-[#111111] to-[#be123c] px-[10px] py-5 shadow-sm sm:min-h-44 sm:py-6 lg:min-h-52 lg:py-8"
      >
        <Image
          src="/digital-marketing-banner.svg"
          alt=""
          fill
          unoptimized
          sizes="100vw"
          className="-z-10 object-cover object-center md:object-right"
        />
        <div className="w-full max-w-none text-white sm:max-w-md">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-rose-200 sm:text-sm">
            Calsiter Digital
          </p>
          <h1
            id="home-banner-title"
            className="text-xl font-bold leading-tight sm:text-2xl lg:text-3xl"
          >
            Grow your brand with Calsiter.
          </h1>
          <p className="mt-2 hidden text-sm text-gray-200 sm:block">
            Digital marketing built around measurable growth.
          </p>
          <div className="mt-3 flex flex-nowrap items-start gap-1 sm:gap-2 [&>button]:shrink-0 [&>button]:whitespace-nowrap [&>button]:px-2 [&>button]:text-xs [&>a]:shrink-0 [&>a]:whitespace-nowrap [&>a]:px-2 [&>a]:text-xs sm:[&>button]:px-4 sm:[&>button]:text-sm sm:[&>a]:px-4 sm:[&>a]:text-sm">
            <ConsultationRequestModal serviceOptions={services.map((service) => service.name)} />
            <Link
              href="/services"
              className="inline-flex items-center justify-center rounded-lg border border-white/70 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Our Services
            </Link>
          </div>
        </div>
      </section>

      <HomeContentBrowser
        categories={categories}
        tags={tags}
        posts={posts}
        services={services}
        portfolios={portfolios}
        caseStudies={caseStudies}
        tools={tools}
        testimonials={testimonials}
      />
    </div>
  );
}
