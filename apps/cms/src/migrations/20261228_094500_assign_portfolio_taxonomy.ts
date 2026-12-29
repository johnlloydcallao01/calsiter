import { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

const portfolioTaxonomy: Record<string, { categorySlug: string; tagSlugs: string[] }> = {
  'annual-strategy-to-90-day-plan': {
    categorySlug: 'strategy',
    tagSlugs: ['business-strategy', 'business-planning', 'decision-making'],
  },
  'website-technology-checklist': {
    categorySlug: 'technology',
    tagSlugs: ['business-technology', 'cybersecurity', 'software-selection'],
  },
  'small-business-software-selection': {
    categorySlug: 'operations',
    tagSlugs: ['software-selection', 'business-technology', 'process-improvement'],
  },
  'campaign-performance-dashboard': {
    categorySlug: 'analytics',
    tagSlugs: ['performance-measurement', 'marketing-strategy', 'marketing-budgeting'],
  },
  'organic-search-foundation': {
    categorySlug: 'marketing',
    tagSlugs: ['seo', 'local-seo', 'marketing-strategy'],
  },
  'service-website-conversion-refresh': {
    categorySlug: 'marketing',
    tagSlugs: ['web-design', 'conversion-optimization', 'customer-experience'],
  },
  'consultancy-website-care-routine': {
    categorySlug: 'technology',
    tagSlugs: ['operations', 'business-technology', 'process-improvement'],
  },
  'local-professional-services-seo': {
    categorySlug: 'marketing',
    tagSlugs: ['local-seo', 'seo', 'lead-generation'],
  },
  'paid-social-learning-program': {
    categorySlug: 'marketing',
    tagSlugs: ['paid-advertising', 'social-media', 'experimentation'],
  },
  'regional-home-retailer-digital-storefront': {
    categorySlug: 'ecommerce',
    tagSlugs: ['ecommerce', 'web-design', 'customer-experience'],
  },
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const [categories, tags, portfolios] = await Promise.all([
    payload.find({
      collection: 'post-categories',
      depth: 0,
      limit: 100,
      overrideAccess: true,
      pagination: false,
      req,
    }),
    payload.find({
      collection: 'post-tags',
      depth: 0,
      limit: 100,
      overrideAccess: true,
      pagination: false,
      req,
    }),
    payload.find({
      collection: 'portfolios',
      depth: 0,
      draft: false,
      limit: 100,
      overrideAccess: true,
      pagination: false,
      req,
      showHiddenFields: true,
    }),
  ])

  if (portfolios.docs.length !== Object.keys(portfolioTaxonomy).length) {
    throw new Error(
      `Expected ${Object.keys(portfolioTaxonomy).length} portfolios for taxonomy assignment; found ${portfolios.docs.length}.`,
    )
  }

  const categoryIDsBySlug = new Map(categories.docs.map((category) => [category.slug, category.id]))
  const tagIDsBySlug = new Map(tags.docs.map((tag) => [tag.slug, tag.id]))
  const assignedPortfolioSlugs = new Set<string>()

  for (const portfolio of portfolios.docs) {
    const assignment = portfolioTaxonomy[portfolio.slug]
    if (!assignment) {
      throw new Error(`No taxonomy assignment is configured for portfolio "${portfolio.slug}".`)
    }

    assignedPortfolioSlugs.add(portfolio.slug)
    if ((portfolio.categories?.length ?? 0) > 0 || (portfolio.tags?.length ?? 0) > 0) {
      throw new Error(
        `Portfolio "${portfolio.slug}" already has taxonomy assignments; refusing to overwrite them.`,
      )
    }

    const categoryID = categoryIDsBySlug.get(assignment.categorySlug)
    if (categoryID === undefined) {
      throw new Error(`Category "${assignment.categorySlug}" does not exist.`)
    }

    const tagIDs = assignment.tagSlugs.map((tagSlug) => {
      const tagID = tagIDsBySlug.get(tagSlug)
      if (tagID === undefined) {
        throw new Error(`Tag "${tagSlug}" does not exist.`)
      }
      return tagID
    })

    await payload.update({
      collection: 'portfolios',
      data: {
        categories: [categoryID],
        tags: tagIDs,
      },
      depth: 0,
      draft: false,
      id: portfolio.id,
      overrideAccess: true,
      req,
      showHiddenFields: true,
    })
  }

  const unassignedPortfolios = Object.keys(portfolioTaxonomy).filter(
    (slug) => !assignedPortfolioSlugs.has(slug),
  )
  if (unassignedPortfolios.length > 0) {
    throw new Error(`Portfolios missing taxonomy assignments: ${unassignedPortfolios.join(', ')}.`)
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  throw new Error('Refusing to remove portfolio taxonomy assignments after they may have been edited.')
}
