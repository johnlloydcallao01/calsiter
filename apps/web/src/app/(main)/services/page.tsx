import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ServicesDirectory } from '@/components/ServicesDirectory';
import { getContentCategories, getContentTags } from '@/lib/contentTaxonomy';
import { getPublishedServices } from '@/lib/services';

export const metadata = {
  title: 'Services | Calsiter',
  description:
    'Explore professional digital services, then search by keyword, category, or topic to find the right support for your business.',
};

export const dynamic = 'force-static';

export default async function ServicesPage() {
  const [services, categories, tags] = await Promise.all([
    getPublishedServices(),
    getContentCategories(),
    getContentTags(),
  ]);

  return (
    <div className="p-[10px]">
      <header className="relative isolate overflow-hidden rounded-3xl bg-gray-950 p-[10px] text-white shadow-sm">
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
            <span className="text-rose-300">Digital services</span> for your next stage
          </h1>
          <p className="mt-2 text-base leading-relaxed text-gray-300 sm:text-lg">
            Practical digital support for building your online presence, reaching the right audience,
            and improving how your business works. Search by service, category, or topic.
          </p>
        </div>
      </header>

      <ServicesDirectory services={services} categories={categories} tags={tags} />
    </div>
  );
}
