import {
  Activity,
  BookOpen,
  Database,
  FileBarChart,
  FolderKanban,
  HelpCircle,
  Home,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type IntelligenceNavigationItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
  description: string;
};

export type IntelligenceNavigationGroup = {
  label: string;
  items: IntelligenceNavigationItem[];
};

export const INTELLIGENCE_NAVIGATION: IntelligenceNavigationGroup[] = [
  {
    label: 'Workspace',
    items: [
      {
        label: 'Home',
        href: '/intelligence',
        icon: Home,
        exact: true,
        description: 'See your workspace activity and choose what to do next.',
      },
      {
        label: 'My datasets',
        href: '/intelligence/datasets',
        icon: Database,
        description: 'Open, organize, and analyze datasets saved in this browser.',
      },
      {
        label: 'My projects',
        href: '/intelligence/projects',
        icon: FolderKanban,
        description: 'Group related datasets and reports into projects.',
      },
      {
        label: 'Import data',
        href: '/intelligence/import',
        icon: Activity,
        description: 'Bring in a file, paste a table, or start a dataset.',
      },
    ],
  },
  {
    label: 'Discover',
    items: [
      {
        label: 'Explore samples',
        href: '/intelligence/explore',
        icon: Sparkles,
        description: 'Try example datasets and learn what you can explore.',
      },
      {
        label: 'Templates',
        href: '/intelligence/templates',
        icon: BookOpen,
        description: 'Start quickly with a customizable dataset template.',
      },
      {
        label: 'Data tools',
        href: '/intelligence/tools',
        icon: Wrench,
        description: 'Use calculators and utilities for common data tasks.',
      },
      {
        label: 'Reports',
        href: '/intelligence/reports',
        icon: FileBarChart,
        description: 'Review and export reports from your workspace.',
      },
    ],
  },
  {
    label: 'Resources',
    items: [
      {
        label: 'Help',
        href: '/intelligence/help',
        icon: HelpCircle,
        description: 'Get guidance on using OpenMetric.',
      },
      {
        label: 'Privacy',
        href: '/intelligence/privacy',
        icon: ShieldCheck,
        description: 'Learn how local storage and optional AI features work.',
      },
    ],
  },
];
