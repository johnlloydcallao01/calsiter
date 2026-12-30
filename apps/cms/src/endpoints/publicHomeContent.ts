import type { PayloadRequest } from 'payload'
import type {
  CaseStudy,
  Portfolio,
  Post,
  PostCategory,
  PostTag,
  Service,
  Testimonial,
  Tool,
} from '../payload-types'
import { getOrBuildDashboard } from '../utils/dashboardCache'

type HomeContent = {
  categories: PostCategory[]
  tags: PostTag[]
  posts: Post[]
  services: Service[]
  portfolios: Portfolio[]
  caseStudies: CaseStudy[]
  tools: Tool[]
  testimonials: Testimonial[]
}

type Page<T> = {
  docs: T[]
  hasNextPage: boolean
  nextPage?: number | null
}

async function loadPages<T>(
  loadPage: (page: number) => Promise<Page<T>>,
): Promise<T[]> {
  const docs: T[] = []
  let page = 1

  while (true) {
    const result = await loadPage(page)
    docs.push(...result.docs)
    if (!result.hasNextPage) return docs
    if (!result.nextPage || result.nextPage <= page) {
      throw new Error('The CMS returned an invalid next page for homepage content.')
    }
    page = result.nextPage
  }
}

export async function buildPublicHomeContent(req: PayloadRequest): Promise<HomeContent> {
  const [categories, tags, posts, services, portfolios, caseStudies, tools, testimonials] =
    await Promise.all([
      loadPages<PostCategory>((page) =>
        req.payload.find({
          collection: 'post-categories',
          page,
          limit: 100,
          sort: 'name',
          depth: 1,
          overrideAccess: true,
          select: { id: true, name: true, slug: true, media: true },
        }),
      ),
      loadPages<PostTag>((page) =>
        req.payload.find({
          collection: 'post-tags',
          page,
          limit: 100,
          sort: 'name',
          depth: 0,
          overrideAccess: true,
          select: { id: true, name: true, slug: true },
        }),
      ),
      loadPages<Post>((page) =>
        req.payload.find({
          collection: 'posts',
          page,
          limit: 100,
          sort: '-publishedAt',
          depth: 1,
          overrideAccess: true,
          where: { status: { equals: 'published' } },
          select: {
            id: true,
            title: true,
            slug: true,
            excerpt: true,
            publishedAt: true,
            featuredImage: true,
            categories: true,
            tags: true,
          },
        }),
      ),
      loadPages<Service>((page) =>
        req.payload.find({
          collection: 'services',
          page,
          limit: 100,
          sort: 'displayOrder',
          depth: 1,
          overrideAccess: true,
          where: { status: { equals: 'published' } },
          select: {
            id: true,
            name: true,
            slug: true,
            shortDescription: true,
            displayOrder: true,
            featuredImage: true,
            categories: true,
            tags: true,
          },
        }),
      ),
      loadPages<Portfolio>((page) =>
        req.payload.find({
          collection: 'portfolios',
          page,
          limit: 100,
          sort: 'displayOrder',
          depth: 1,
          overrideAccess: true,
          where: { status: { equals: 'published' } },
          select: {
            id: true,
            title: true,
            slug: true,
            summary: true,
            featuredImage: true,
            industry: true,
            disciplines: true,
            projectUrl: true,
            categories: true,
            tags: true,
          },
        }),
      ),
      loadPages<CaseStudy>((page) =>
        req.payload.find({
          collection: 'case-studies',
          page,
          limit: 100,
          sort: 'displayOrder',
          depth: 1,
          overrideAccess: true,
          where: { status: { equals: 'published' } },
          select: {
            id: true,
            title: true,
            slug: true,
            executiveSummary: true,
            featuredImage: true,
            industry: true,
            relatedServices: true,
            results: true,
            categories: true,
            tags: true,
          },
        }),
      ),
      loadPages<Tool>((page) =>
        req.payload.find({
          collection: 'tools',
          page,
          limit: 100,
          sort: 'displayOrder',
          depth: 1,
          overrideAccess: true,
          where: { status: { equals: 'published' } },
          select: {
            id: true,
            name: true,
            slug: true,
            vendorName: true,
            tagline: true,
            summary: true,
            websiteUrl: true,
            logo: true,
            categories: true,
            tags: true,
          },
        }),
      ),
      loadPages<Testimonial>((page) =>
        req.payload.find({
          collection: 'testimonials',
          page,
          limit: 100,
          sort: 'displayOrder',
          depth: 1,
          overrideAccess: true,
          where: { status: { equals: 'published' } },
          select: {
            id: true,
            quote: true,
            attributionName: true,
            attributionRole: true,
            organization: true,
            isIllustrativeSample: true,
            portrait: true,
            relatedServices: true,
            categories: true,
            tags: true,
          },
        }),
      ),
    ])

  return {
    categories,
    tags,
    posts,
    services,
    portfolios,
    caseStudies,
    tools,
    testimonials,
  }
}

export async function publicHomeContentHandler(req: PayloadRequest): Promise<Response> {
  const query = req.query as { refresh?: string } | undefined
  const bypassCache = query?.refresh === 'true'

  try {
    const { data, status } = await getOrBuildDashboard(
      'public:home-content:v1',
      300,
      () => buildPublicHomeContent(req),
      { bypassCache, awaitRedisWrite: false },
    )
    return Response.json(data, {
      headers: {
        'Cache-Control': bypassCache
          ? 'no-store'
          : 'public, max-age=60, stale-while-revalidate=300',
        'X-Cache': status,
      },
    })
  } catch (error: unknown) {
    console.error('[public-home-content] Failed to load homepage content:', error)
    return Response.json(
      { error: 'Homepage content could not be loaded.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}
