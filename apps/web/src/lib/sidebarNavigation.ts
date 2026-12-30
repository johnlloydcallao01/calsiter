import type { IconName } from '@/types';

export type SidebarNavigationItem = {
  label: string;
  icon: IconName;
  href: string;
  description: string;
};

export type SidebarNavigationGroup = {
  label: string;
  items: SidebarNavigationItem[];
};

export const legalLinks = [
  { label: 'Terms and Conditions', href: '/terms' },
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Cookie Policy', href: '/cookies' },
];

export const sidebarMenuGroups: SidebarNavigationGroup[] = [
  {
    label: 'Overview',
    items: [
      {
        label: 'Home',
        icon: 'home',
        href: '/',
        description: 'Return to the Calsiter homepage and featured content.',
      },
      {
        label: 'Our Services',
        icon: 'consulting',
        href: '/services',
        description: 'Explore digital services designed around your business goals.',
      },
      {
        label: 'Our Process',
        icon: 'strategy',
        href: '/our-process',
        description: 'See how projects move from discovery to delivery.',
      },
      {
        label: 'Why Choose Us',
        icon: 'growth',
        href: '/why-choose-us',
        description: 'Learn what makes Calsiter a practical digital partner.',
      },
      {
        label: 'Our Company',
        icon: 'leadership',
        href: '/our-company',
        description: 'Get to know the people and principles behind Calsiter.',
      },
    ],
  },
  {
    label: 'Marketing & Content',
    items: [
      {
        label: 'Posts',
        icon: 'news',
        href: '/blog',
        description: 'Ideas and guidance for making better digital decisions.',
      },
      {
        label: 'Case Studies',
        icon: 'innovation',
        href: '/case-studies',
        description: 'Explore the work and outcomes behind selected projects.',
      },
      {
        label: 'Our Portfolios',
        icon: 'trending',
        href: '/portfolios',
        description: 'Browse examples of creative and digital work.',
      },
      {
        label: 'Business Tools',
        icon: 'integrations',
        href: '/tools',
        description: 'Discover tools for planning, creating, and growing online.',
      },
      {
        label: 'Intelligence',
        icon: 'trending',
        href: '/intelligence',
        description: 'Explore research and data-powered perspectives.',
      },
    ],
  },
  {
    label: 'Leads & Conversion',
    items: [
      {
        label: 'Free Audit',
        icon: 'api',
        href: '/free-audit',
        description: 'Request a review of your current digital presence.',
      },
      {
        label: 'Contact Us',
        icon: 'feedback',
        href: '/contact-us',
        description: 'Get in touch with the Calsiter team.',
      },
      {
        label: 'Our Testimonials',
        icon: 'feedback',
        href: '/testimonials',
        description: 'Hear how clients describe working with Calsiter.',
      },
      {
        label: 'FAQs',
        icon: 'help',
        href: '/faqs',
        description: 'Find answers to common questions about our work.',
      },
    ],
  },
  {
    label: 'System',
    items: [
      {
        label: 'Settings',
        icon: 'settings',
        href: '/settings',
        description: 'Manage your account and preferences.',
      },
      {
        label: 'Legal',
        icon: 'terms',
        href: '/#legal',
        description: 'Review the policies and terms that govern our services.',
      },
    ],
  },
];
