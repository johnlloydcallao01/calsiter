import Image from 'next/image';
import Link from 'next/link';
import type { PublishedService } from '@/lib/services';

const HOME_SERVICE_LIMIT = 8;

export function HomeServicesSection({ services }: { services: PublishedService[] }) {
  if (services.length === 0) return null;
  const visibleServices = services.slice(0, HOME_SERVICE_LIMIT);

  return (
    <section
      id="our-services"
      aria-labelledby="home-services-title"
      className="scroll-mt-20 mb-[15px]"
    >
      <div className="mb-5">
        <h2 id="home-services-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
          Our Services
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          Digital support to help your business build, maintain, and grow its online presence.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {visibleServices.map((service) => {
          const image =
            typeof service.featuredImage === 'object' ? service.featuredImage : null;
          const imageUrl = image?.cloudinaryURL || image?.url;

          return (
            <Link
              key={service.id}
              href={`/services/${encodeURIComponent(service.slug)}`}
              className="block h-full rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
              aria-label={`View ${service.name}`}
            >
              <article className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md">
                {imageUrl && (
                  <div className="relative aspect-[4/5] w-full bg-gray-100">
                    <Image
                      src={imageUrl}
                      alt={image?.alt || service.name}
                      fill
                      unoptimized
                      sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 25vw"
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="flex h-full flex-col p-4">
                  <h3 className="line-clamp-2 text-lg font-semibold leading-snug text-gray-900">
                    {service.name}
                  </h3>
                  {service.shortDescription && (
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-gray-600">
                      {service.shortDescription}
                    </p>
                  )}
                </div>
              </article>
            </Link>
          );
        })}
      </div>
      {services.length > HOME_SERVICE_LIMIT && (
        <div className="mt-[10px] flex justify-center">
          <Link
            href="/services"
            className="rounded-lg bg-gray-100 px-4 py-2 text-gray-900 transition-colors hover:bg-gray-200"
          >
            Show more
          </Link>
        </div>
      )}
    </section>
  );
}
