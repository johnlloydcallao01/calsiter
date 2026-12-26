import { NextRequest, NextResponse } from 'next/server';
import { searchSite } from '@/lib/siteSearch';

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('q')?.trim() ?? '';
  if (!query || query.length < 2) {
    return NextResponse.json({ suggestions: [], query });
  }

  try {
    const { suggestions } = await searchSite(query, 2, true);
    return NextResponse.json({ suggestions, query });
  } catch (error) {
    console.error('[search/suggestions] Failed to search CMS content', error);
    return NextResponse.json({ error: 'Failed to reach CMS' }, { status: 502 });
  }
}
