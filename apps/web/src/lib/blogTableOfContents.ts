import type { BlogPostContentNode } from '@/lib/blogPosts';

export type BlogHeading = {
  id: string;
  title: string;
  level: number;
  path: string;
};

function getNodeText(node: BlogPostContentNode): string {
  if (typeof node.text === 'string') return node.text;
  return node.children?.map(getNodeText).join('') ?? '';
}

function slugifyHeading(value: string): string {
  return (
    value
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'section'
  );
}

export function getBlogHeadings(
  content: BlogPostContentNode | null | undefined,
  prefix = 'article',
): BlogHeading[] {
  if (!content) return [];

  const headings: BlogHeading[] = [];
  const slugCounts = new Map<string, number>();

  const visit = (node: BlogPostContentNode, path: string) => {
    if (node.type === 'heading' && node.tag && /^h[1-6]$/.test(node.tag)) {
      const title = getNodeText(node).trim();
      if (title) {
        const baseId = `${prefix}-${slugifyHeading(title)}`;
        const occurrence = (slugCounts.get(baseId) ?? 0) + 1;
        slugCounts.set(baseId, occurrence);
        headings.push({
          id: occurrence === 1 ? baseId : `${baseId}-${occurrence}`,
          title,
          level: Number(node.tag.slice(1)),
          path,
        });
      }
    }

    node.children?.forEach((child, index) => visit(child, `${path}-${index}`));
  };

  visit(content, 'content');
  return headings;
}
