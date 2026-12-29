import { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

const serviceTaxonomy: Record<string, { categorySlug: string; tagSlugs: string[] }> = {
  'marketing-automation': {
    categorySlug: 'automation',
    tagSlugs: ['marketing-automation', 'business-automation', 'lead-generation'],
  },
  'cybersecurity-essentials': {
    categorySlug: 'cybersecurity',
    tagSlugs: ['cybersecurity', 'risk-management', 'phishing-prevention'],
  },
  'ecommerce-and-conversion': {
    categorySlug: 'ecommerce',
    tagSlugs: ['ecommerce', 'conversion-optimization', 'customer-experience'],
  },
  'analytics-and-reporting': {
    categorySlug: 'analytics',
    tagSlugs: ['analytics', 'performance-measurement', 'decision-making'],
  },
  'content-marketing': {
    categorySlug: 'marketing',
    tagSlugs: ['content-marketing', 'marketing-strategy', 'lead-generation'],
  },
  'brand-strategy': {
    categorySlug: 'branding',
    tagSlugs: ['branding', 'marketing-strategy', 'business-strategy'],
  },
  'meta-ads': {
    categorySlug: 'marketing',
    tagSlugs: ['paid-advertising', 'social-media', 'lead-generation'],
  },
  'web-seo': {
    categorySlug: 'marketing',
    tagSlugs: ['seo', 'marketing-strategy', 'lead-generation'],
  },
  'website-maintenance': {
    categorySlug: 'technology',
    tagSlugs: ['business-technology', 'cybersecurity', 'operations'],
  },
  'website-creation': {
    categorySlug: 'technology',
    tagSlugs: ['web-design', 'business-technology', 'conversion-optimization'],
  },
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const categories = await payload.find({
    collection: 'post-categories',
    depth: 0,
    limit: 100,
    overrideAccess: true,
    pagination: false,
    req,
  })
  const tags = await payload.find({
    collection: 'post-tags',
    depth: 0,
    limit: 100,
    overrideAccess: true,
    pagination: false,
    req,
  })
  const services = await payload.find({
    collection: 'services',
    depth: 0,
    draft: false,
    limit: 100,
    overrideAccess: true,
    pagination: false,
    req,
    showHiddenFields: true,
  })

  if (services.docs.length !== Object.keys(serviceTaxonomy).length) {
    throw new Error(
      `Expected ${Object.keys(serviceTaxonomy).length} services for taxonomy assignment; found ${services.docs.length}.`,
    )
  }

  const categoryIDsBySlug = new Map(categories.docs.map((category) => [category.slug, category.id]))
  const tagIDsBySlug = new Map(tags.docs.map((tag) => [tag.slug, tag.id]))
  const assignedServiceSlugs = new Set<string>()

  for (const service of services.docs) {
    const assignment = serviceTaxonomy[service.slug]
    if (!assignment) {
      throw new Error(`No taxonomy assignment is configured for service "${service.slug}".`)
    }

    assignedServiceSlugs.add(service.slug)
    if ((service.categories?.length ?? 0) > 0 || (service.tags?.length ?? 0) > 0) {
      throw new Error(
        `Service "${service.slug}" already has taxonomy assignments; refusing to overwrite them.`,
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
      collection: 'services',
      data: {
        categories: [categoryID],
        tags: tagIDs,
      },
      depth: 0,
      draft: false,
      id: service.id,
      overrideAccess: true,
      req,
      showHiddenFields: true,
    })
  }

  const unassignedServices = Object.keys(serviceTaxonomy).filter(
    (slug) => !assignedServiceSlugs.has(slug),
  )
  if (unassignedServices.length > 0) {
    throw new Error(`Services missing taxonomy assignments: ${unassignedServices.join(', ')}.`)
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  throw new Error('Refusing to remove service taxonomy assignments after they may have been edited.')
}
