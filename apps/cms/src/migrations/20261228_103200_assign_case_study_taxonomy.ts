import { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

const caseStudyTaxonomy: Record<string, { categorySlug: string; tagSlugs: string[] }> = {
  'sample-advisory-firm-lead-follow-up': {
    categorySlug: 'marketing',
    tagSlugs: ['lead-generation', 'email-marketing', 'customer-experience'],
  },
  'sample-home-services-quote-request-journey': {
    categorySlug: 'sales',
    tagSlugs: ['lead-generation', 'sales-process', 'customer-experience'],
  },
  'sample-community-nonprofit-digital-giving': {
    categorySlug: 'marketing',
    tagSlugs: ['customer-experience', 'marketing-strategy', 'performance-measurement'],
  },
  'sample-continuing-education-course-discovery': {
    categorySlug: 'marketing',
    tagSlugs: ['content-marketing', 'customer-experience', 'conversion-optimization'],
  },
  'sample-industrial-supplier-product-catalog': {
    categorySlug: 'sales',
    tagSlugs: ['sales-process', 'business-technology', 'lead-generation'],
  },
  'sample-neighborhood-cafe-online-ordering': {
    categorySlug: 'ecommerce',
    tagSlugs: ['ecommerce', 'customer-experience', 'web-design'],
  },
  'sample-growing-consultancy-website-maintenance': {
    categorySlug: 'technology',
    tagSlugs: ['operations', 'business-technology', 'process-improvement'],
  },
  'sample-local-professional-services-seo': {
    categorySlug: 'marketing',
    tagSlugs: ['local-seo', 'seo', 'lead-generation'],
  },
  'sample-wellness-brand-paid-social-testing': {
    categorySlug: 'marketing',
    tagSlugs: ['paid-advertising', 'social-media', 'experimentation'],
  },
  'sample-regional-home-retailer-digital-storefront': {
    categorySlug: 'ecommerce',
    tagSlugs: ['ecommerce', 'web-design', 'customer-experience'],
  },
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const [categories, tags, caseStudies] = await Promise.all([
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
      collection: 'case-studies',
      depth: 0,
      draft: false,
      limit: 100,
      overrideAccess: true,
      pagination: false,
      req,
      showHiddenFields: true,
    }),
  ])

  if (caseStudies.docs.length !== Object.keys(caseStudyTaxonomy).length) {
    throw new Error(
      `Expected ${Object.keys(caseStudyTaxonomy).length} case studies for taxonomy assignment; found ${caseStudies.docs.length}.`,
    )
  }

  const categoryIDsBySlug = new Map(categories.docs.map((category) => [category.slug, category.id]))
  const tagIDsBySlug = new Map(tags.docs.map((tag) => [tag.slug, tag.id]))
  const assignedCaseStudySlugs = new Set<string>()

  for (const caseStudy of caseStudies.docs) {
    const assignment = caseStudyTaxonomy[caseStudy.slug]
    if (!assignment) {
      throw new Error(`No taxonomy assignment is configured for case study "${caseStudy.slug}".`)
    }

    assignedCaseStudySlugs.add(caseStudy.slug)
    if ((caseStudy.categories?.length ?? 0) > 0 || (caseStudy.tags?.length ?? 0) > 0) {
      throw new Error(
        `Case study "${caseStudy.slug}" already has taxonomy assignments; refusing to overwrite them.`,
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
      collection: 'case-studies',
      data: {
        categories: [categoryID],
        tags: tagIDs,
      },
      depth: 0,
      draft: false,
      id: caseStudy.id,
      overrideAccess: true,
      req,
      showHiddenFields: true,
    })
  }

  const unassignedCaseStudies = Object.keys(caseStudyTaxonomy).filter(
    (slug) => !assignedCaseStudySlugs.has(slug),
  )
  if (unassignedCaseStudies.length > 0) {
    throw new Error(`Case studies missing taxonomy assignments: ${unassignedCaseStudies.join(', ')}.`)
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  throw new Error('Refusing to remove case study taxonomy assignments after they may have been edited.')
}
