import Image from 'next/image';
import type { PublishedTool } from '@/lib/tools';

export function ToolCard({ tool }: { tool: PublishedTool }) {
  const logo = typeof tool.logo === 'object' ? tool.logo : null;
  const logoUrl = logo?.cloudinaryURL || logo?.url;

  return (
    <a
      href={tool.websiteUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Visit ${tool.name} website (opens in a new tab)`}
      className="block h-full rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
    >
      <article className="flex h-full flex-col rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md">
        <div className="flex items-center gap-3">
          {logoUrl ? (
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-gray-50">
              <Image
                src={logoUrl}
                alt={logo?.alt || `${tool.name} logo`}
                fill
                unoptimized
                sizes="48px"
                className="object-contain p-1"
              />
            </div>
          ) : (
            <div
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-lg font-semibold text-gray-600"
            >
              {tool.name.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            {tool.vendorName && (
              <p className="truncate text-xs font-medium text-gray-500">{tool.vendorName}</p>
            )}
            <h3 className="line-clamp-2 text-lg font-semibold leading-snug text-gray-900">
              {tool.name}
            </h3>
          </div>
        </div>
        <p className="mt-3 line-clamp-2 text-sm font-medium text-gray-800">{tool.tagline}</p>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-gray-600">{tool.summary}</p>
        <span className="mt-auto inline-flex pt-3 text-sm font-semibold text-rose-700">
          Visit website
        </span>
      </article>
    </a>
  );
}
