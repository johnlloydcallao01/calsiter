import type { Metadata } from 'next';
import { IntelligenceRouter } from '@/components/intelligence/IntelligenceRouter';

export const metadata: Metadata = {
  title: 'OpenMetric | Your data, your insights',
  description: 'A private, browser-based workspace to explore data, calculate statistics, and build visualizations.',
};

export default async function IntelligencePage({
  params,
}: {
  params: Promise<{ segments?: string[] }>;
}) {
  const { segments = [] } = await params;
  return <IntelligenceRouter segments={segments} />;
}
