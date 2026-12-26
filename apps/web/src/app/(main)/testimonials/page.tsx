import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getPublishedTestimonials } from '@/lib/testimonials';

export const metadata = {
  title: 'Testimonials | Calsiter',
  description: 'Read testimonials from Calsiter clients.',
};

export const dynamic = 'force-static';

export default async function TestimonialsPage() {
  const testimonials = await getPublishedTestimonials();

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
          <h1 className="text-2xl font-bold text-gray-900">All testimonials</h1>
        </div>
        <p className="mt-1 text-sm text-gray-600">
          See how thoughtful digital partnerships help businesses move forward.
        </p>
      </header>

      {testimonials.length > 0 ? (
        <section aria-label="All testimonials">
          <h2 className="sr-only">Testimonials</h2>
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {testimonials.map((testimonial) => {
              const portrait = typeof testimonial.portrait === 'object' ? testimonial.portrait : null;
              const portraitUrl = portrait?.cloudinaryURL || portrait?.url;
              return (
                <article
                  key={testimonial.id}
                  className="flex h-full flex-col justify-between rounded-2xl bg-[#111111] p-6 text-white shadow-sm"
                >
                  <blockquote className="font-serif text-xl leading-relaxed">
                    “{testimonial.quote}”
                  </blockquote>
                  <div className="mt-8 flex items-center gap-4 border-t border-white/15 pt-5">
                    {portraitUrl ? (
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full">
                        <Image src={portraitUrl} alt={portrait?.alt || testimonial.attributionName} fill unoptimized sizes="48px" className="object-cover" />
                      </div>
                    ) : (
                      <div aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#d71c1a] text-lg font-bold">
                        {testimonial.attributionName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold">{testimonial.attributionName}</p>
                      {(testimonial.attributionRole || testimonial.organization) && (
                        <p className="mt-1 text-sm text-gray-300">
                          {[testimonial.attributionRole, testimonial.organization].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <p className="rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-600">
          No testimonials are available yet.
        </p>
      )}
    </div>
  );
}
