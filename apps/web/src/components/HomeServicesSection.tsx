import Image from 'next/image';
import type { PublishedService } from '@/lib/services';

export function HomeServicesSection({ services }: { services: PublishedService[] }) {
  if (services.length === 0) return null;

  return (
    <section id="our-services" aria-labelledby="home-services-title" className="scroll-mt-20">
      <div className="mb-5">
        <h2 id="home-services-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
          Our Services
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          Digital support to help your business build, maintain, and grow its online presence.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {services.map((service) => {
          const image =
            typeof service.featuredImage === 'object' ? service.featuredImage : null;
          const imageUrl = image?.cloudinaryURL || image?.url;

          return (
            <article
              key={service.id}
              className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
            >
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
          );
        })}
      </div>
    </section>
  );
}
