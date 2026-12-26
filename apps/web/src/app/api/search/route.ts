import { NextRequest, NextResponse } from 'next/server';
import { searchSite } from '@/lib/siteSearch';

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get('q')?.trim() ?? '';
  if (!query || query.length < 2) {
    return NextResponse.json({ results: [], totalCount: 0, query });
  }

  const requestedLimit = Number.parseInt(request.nextUrl.searchParams.get('limit') ?? '5', 10);
  const limit = Math.min(Math.max(requestedLimit || 5, 1), 10);
  try {
    const { results } = await searchSite(query, limit);
    return NextResponse.json({ results, totalCount: results.length, query });
  } catch (error) {
    console.error('[search] Failed to search CMS content', error);
    return NextResponse.json({ error: 'Failed to reach CMS' }, { status: 502 });
  }
}
