import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { TestimonialsDirectory } from '@/components/TestimonialsDirectory';
import { getContentCategories, getContentTags } from '@/lib/contentTaxonomy';
import { getPublishedTestimonials } from '@/lib/testimonials';

export const metadata = {
  title: 'Testimonials | Calsiter',
  description:
    'Read client testimonials and search by quote, person, organization, category, or topic.',
};

export const dynamic = 'force-static';

export default async function TestimonialsPage() {
  const [testimonials, categories, tags] = await Promise.all([
    getPublishedTestimonials(),
    getContentCategories(),
    getContentTags(),
  ]);

  return (
    <div className="p-[10px]">
      <header className="relative isolate overflow-hidden rounded-3xl bg-gray-950 p-6 text-white shadow-sm sm:p-9 lg:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-28 -top-32 h-96 w-96 rounded-full bg-rose-700/25 blur-3xl"
        />
        <div className="relative">
          <Link
            href="/"
            className="mb-5 inline-flex items-center gap-2 rounded-lg text-sm font-medium text-rose-200 transition-colors hover:text-rose-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-400"
          >
            <ArrowLeft aria-hidden="true" size={18} />
            Home
          </Link>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            <span className="text-rose-300">Testimonials</span> for your next stage
          </h1>
          <p className="mt-2 text-base leading-relaxed text-gray-300 sm:text-lg">
            Hear how thoughtful digital partnerships help businesses move forward. Search by quote,
            person, organization, category, or topic.
          </p>
        </div>
      </header>

      <TestimonialsDirectory
        testimonials={testimonials}
        categories={categories}
        tags={tags}
      />
    </div>
  );
}
