import { createElement, Fragment, type ReactNode } from 'react';
import sanitizeHtml from 'sanitize-html';
import type { BlogPostContentNode } from '@/lib/blogPosts';
import type { BlogHeading } from '@/lib/blogTableOfContents';

const headingStyles: Record<string, string> = {
  h1: 'mb-5 mt-10 text-3xl font-bold tracking-tight text-gray-950 sm:text-4xl',
  h2: 'mb-4 mt-10 text-2xl font-bold tracking-tight text-gray-950 sm:text-3xl',
  h3: 'mb-3 mt-8 text-xl font-bold text-gray-950 sm:text-2xl',
  h4: 'mb-3 mt-7 text-lg font-bold text-gray-950 sm:text-xl',
  h5: 'mb-2 mt-6 text-base font-bold text-gray-950 sm:text-lg',
  h6: 'mb-2 mt-6 text-base font-semibold text-gray-950',
};

function getAlignment(format: BlogPostContentNode['format']): string {
  if (format === 'center') return 'text-center';
  if (format === 'right' || format === 'end') return 'text-right';
  if (format === 'justify') return 'text-justify';
  return '';
}

function safeHref(href: string | undefined): string | null {
  if (!href) return null;
  if (href.startsWith('/') && !href.startsWith('//')) return href;
  if (href.startsWith('#')) return href;
  if (/^(https?:|mailto:|tel:)/i.test(href)) return href;
  return null;
}

function renderChildren(
  children: BlogPostContentNode[] | undefined,
  path: string,
  headingIds: Map<string, string>,
): ReactNode {
  return children?.map((child, index) => renderNode(child, `${path}-${index}`, headingIds)) ?? null;
}

function renderText(node: BlogPostContentNode, path: string): ReactNode {
  let content: ReactNode = node.text ?? '';
  const format = typeof node.format === 'number' ? node.format : 0;

  if (format & 16) content = <code className="rounded bg-gray-100 px-1.5 py-0.5 text-[0.9em] text-rose-800">{content}</code>;
  if (format & 32) content = <sub>{content}</sub>;
  if (format & 64) content = <sup>{content}</sup>;
  if (format & 8) content = <u>{content}</u>;
  if (format & 4) content = <s>{content}</s>;
  if (format & 2) content = <em>{content}</em>;
  if (format & 1) content = <strong>{content}</strong>;

  return <Fragment key={path}>{content}</Fragment>;
}

function renderNode(
  node: BlogPostContentNode,
  path: string,
  headingIds: Map<string, string>,
): ReactNode {
  if (node.type === 'text') return renderText(node, path);
  if (node.type === 'linebreak') return <br key={path} />;

  const children = renderChildren(node.children, path, headingIds);
  const alignment = getAlignment(node.format);

  if (node.type === 'root') return <Fragment key={path}>{children}</Fragment>;
  if (node.type === 'block' && node.fields?.blockType === 'html') {
    const html =
      typeof node.fields.html === 'string' ? sanitizeHtml(node.fields.html, {
        allowedTags: sanitizeHtml.defaults.allowedTags.concat([
          'img',
          'iframe',
          'section',
          'article',
          'div',
          'span',
          'table',
          'thead',
          'tbody',
          'tr',
          'th',
          'td',
        ]),
        allowedAttributes: {
          '*': ['class', 'id', 'style', 'aria-*', 'data-*'],
          a: ['href', 'name', 'target', 'rel'],
          img: ['src', 'srcset', 'alt', 'title', 'width', 'height', 'loading'],
          iframe: ['src', 'title', 'width', 'height', 'loading', 'allow', 'allowfullscreen'],
        },
        allowedSchemes: ['http', 'https', 'mailto', 'tel'],
        allowIframeRelativeUrls: false,
      }) : '';
    return (
      <div
        key={path}
        className="html-block my-6"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }
  if (node.type === 'paragraph') {
    return (
      <p key={path} className={`mb-6 text-base leading-8 text-gray-700 sm:text-lg ${alignment}`}>
        {children}
      </p>
    );
  }
  if (node.type === 'heading' && node.tag && headingStyles[node.tag]) {
    return createElement(
      node.tag,
      {
        key: path,
        id: headingIds.get(path),
        className: `${headingStyles[node.tag]} scroll-mt-24 ${alignment}`,
      },
      children,
    );
  }
  if (node.type === 'quote') {
    return (
      <blockquote
        key={path}
        className="my-8 border-l-4 border-rose-600 pl-5 text-xl italic leading-relaxed text-gray-700 sm:text-2xl"
      >
        {children}
      </blockquote>
    );
  }
  if (node.type === 'list') {
    const List = node.tag === 'ol' || node.format === 'number' ? 'ol' : 'ul';
    return (
      <List
        key={path}
        className={`mb-6 space-y-2 pl-7 text-base leading-8 text-gray-700 sm:text-lg ${
          List === 'ol' ? 'list-decimal' : 'list-disc'
        }`}
      >
        {children}
      </List>
    );
  }
  if (node.type === 'listitem') {
    return <li key={path} className="pl-1">{children}</li>;
  }
  if (node.type === 'link' || node.type === 'autolink') {
    const href = safeHref(node.fields?.url ?? node.url);
    if (!href) return <Fragment key={path}>{children}</Fragment>;
    const newTab = node.fields?.newTab === true;
    return (
      <a
        key={path}
        href={href}
        target={newTab ? '_blank' : undefined}
        rel={newTab ? 'noreferrer noopener' : undefined}
        className="font-medium text-rose-700 underline decoration-rose-300 underline-offset-4 hover:text-rose-900"
      >
        {children}
      </a>
    );
  }

  return <Fragment key={path}>{children}</Fragment>;
}

export function BlogPostContent({
  content,
  headings,
}: {
  content: BlogPostContentNode | null | undefined;
  headings: BlogHeading[];
}) {
  if (!content) return null;

  const headingIds = new Map(headings.map((heading) => [heading.path, heading.id]));
  return <div>{renderNode(content, 'content', headingIds)}</div>;
}
