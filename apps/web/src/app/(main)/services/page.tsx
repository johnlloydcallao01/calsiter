import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getPublishedServices } from '@/lib/services';

export const metadata = {
  title: 'Services | Calsiter',
  description: 'Digital services to help your business build, maintain, and grow online.',
};

export const dynamic = 'force-static';

export default async function ServicesPage() {
  const services = await getPublishedServices();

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
        <h1 className="text-3xl font-bold text-gray-950 sm:text-4xl">Our Services</h1>
        <p className="mt-2 text-lg text-gray-600">
          Digital support to help your business build, maintain, and grow its online presence.
        </p>
      </header>

      {services.length > 0 ? (
        <div className="mt-8 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {services.map((service) => {
            const image =
              typeof service.featuredImage === 'object' ? service.featuredImage : null;
            const imageUrl = image?.cloudinaryURL || image?.url;
            return (
              <Link
                key={service.id}
                href={`/services/${encodeURIComponent(service.slug)}`}
                className="block h-full rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
              >
                <article className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md">
                  {imageUrl && (
                    <div className="relative aspect-[4/5] w-full bg-gray-100">
                      <Image
                        src={imageUrl}
                        alt={image?.alt || service.name}
                        fill
                        unoptimized
                        sizes="(max-width: 639px) 50vw, (max-width: 1023px) 25vw, 25vw"
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="flex h-full flex-col p-4">
                    <h2 className="text-lg font-semibold leading-snug text-gray-900">
                      {service.name}
                    </h2>
                    {service.shortDescription && (
                      <p className="mt-2 text-sm leading-relaxed text-gray-600">
                        {service.shortDescription}
                      </p>
                    )}
                  </div>
                </article>
              </Link>
            );
          })}
        </div>
      ) : (
        <p className="mt-8 rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600">
          No services are available yet.
        </p>
      )}
    </div>
  );
}
