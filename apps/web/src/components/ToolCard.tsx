import Image from 'next/image';
import type { PublishedTool } from '@/lib/tools';

export function ToolCard({
  tool,
  variant = 'card',
}: {
  tool: PublishedTool;
  variant?: 'card' | 'row';
}) {
  const isRow = variant === 'row';
  const logo = typeof tool.logo === 'object' ? tool.logo : null;
  const logoUrl = logo?.cloudinaryURL || logo?.url;
  const logoElement = logoUrl ? (
    <div
      className={`relative shrink-0 overflow-hidden rounded-lg bg-gray-50 ${
        isRow ? 'h-16 w-16 sm:h-20 sm:w-20' : 'h-12 w-12'
      }`}
    >
      <Image
        src={logoUrl}
        alt={logo?.alt || `${tool.name} logo`}
        fill
        unoptimized
        sizes={isRow ? '(max-width: 639px) 64px, 80px' : '48px'}
        className="object-contain p-1"
      />
    </div>
  ) : (
    <div
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-lg bg-gray-100 text-lg font-semibold text-gray-600 ${
        isRow ? 'h-16 w-16 sm:h-20 sm:w-20' : 'h-12 w-12'
      }`}
    >
      {tool.name.charAt(0).toUpperCase()}
    </div>
  );
  const heading = (
    <div className="min-w-0">
      {tool.vendorName && (
        <p className="truncate text-xs font-medium text-gray-500">{tool.vendorName}</p>
      )}
      <h3 className="line-clamp-2 text-lg font-semibold leading-snug text-gray-900">
        {tool.name}
      </h3>
    </div>
  );
  const supportingContent = (
    <>
      <p
        className={`truncate text-sm font-medium text-gray-800 ${
          isRow ? 'mt-1' : 'mt-3'
        }`}
      >
        {tool.tagline}
      </p>
      <p
        className={`text-sm leading-relaxed text-gray-600 ${
          isRow ? 'mt-1 line-clamp-2' : 'mt-2 line-clamp-3'
        }`}
      >
        {tool.summary}
      </p>
      <span
        className={`inline-flex pt-3 text-sm font-semibold text-rose-700 ${
          isRow ? 'mt-1' : 'mt-auto'
        }`}
      >
        Visit website
      </span>
    </>
  );

  return (
    <a
      href={tool.websiteUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Visit ${tool.name} website (opens in a new tab)`}
      className="block h-full rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
    >
      <article
        className={`flex h-full rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md ${
          isRow
            ? 'min-h-28 items-center gap-3 p-3 sm:gap-4 sm:p-4'
            : 'flex-col p-4'
        }`}
      >
        {isRow && logoElement}
        <div className={isRow ? 'min-w-0 flex-1' : 'flex items-center gap-3'}>
          {!isRow && logoElement}
          {heading}
          {isRow && supportingContent}
        </div>
        {!isRow && supportingContent}
      </article>
    </a>
  );
}
