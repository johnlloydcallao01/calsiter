import Link from 'next/link';
import { ToolCard } from '@/components/ToolCard';
import type { PublishedTool } from '@/lib/tools';

const HOME_TOOL_LIMIT = 8;

export function HomeToolsSection({ tools }: { tools: PublishedTool[] }) {
  if (tools.length === 0) return null;
  const visibleTools = tools.slice(0, HOME_TOOL_LIMIT);

  return (
    <section
      id="business-tools"
      aria-labelledby="home-tools-title"
      className="scroll-mt-20 mb-[15px]"
    >
      <div className="mb-5">
        <h2 id="home-tools-title" className="text-xl font-bold text-gray-900 sm:text-2xl">
          Business Tools
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          Explore tools that support planning, creating, and growing your online presence.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {visibleTools.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>
      {tools.length > HOME_TOOL_LIMIT && (
        <div className="mt-[10px] flex justify-center">
          <Link
            href="/tools"
            className="rounded-lg bg-gray-100 px-4 py-2 text-gray-900 transition-colors hover:bg-gray-200"
          >
            Show more
          </Link>
        </div>
      )}
    </section>
  );
}
