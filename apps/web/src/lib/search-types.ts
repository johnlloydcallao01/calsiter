export type SearchCategory = 'posts' | 'services' | 'case-studies' | 'testimonials';

export type SearchResult = {
  id: string;
  title: string;
  subtitle?: string;
  type: SearchCategory;
  href: string;
  thumbnail?: string;
};

export type SearchSuggestion = Omit<SearchResult, 'title'> & { label: string };

export const SEARCH_CATEGORY_LABELS: Record<SearchCategory, string> = {
  posts: 'Posts',
  services: 'Services',
  'case-studies': 'Case Studies',
  testimonials: 'Testimonials',
};
