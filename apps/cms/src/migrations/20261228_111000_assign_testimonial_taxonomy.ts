import { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

const testimonialTaxonomy: Record<number, { categorySlug: string; tagSlugs: string[] }> = {
  10: {
    categorySlug: 'automation',
    tagSlugs: ['business-automation', 'lead-generation', 'operations'],
  },
  9: {
    categorySlug: 'cybersecurity',
    tagSlugs: ['cybersecurity', 'risk-management', 'business-technology'],
  },
  8: {
    categorySlug: 'ecommerce',
    tagSlugs: ['ecommerce', 'conversion-optimization', 'customer-experience'],
  },
  7: {
    categorySlug: 'analytics',
    tagSlugs: ['analytics', 'performance-measurement', 'decision-making'],
  },
  6: {
    categorySlug: 'marketing',
    tagSlugs: ['content-marketing', 'marketing-strategy', 'performance-measurement'],
  },
  5: {
    categorySlug: 'branding',
    tagSlugs: ['branding', 'business-strategy', 'marketing-strategy'],
  },
  4: {
    categorySlug: 'technology',
    tagSlugs: ['business-technology', 'operations', 'process-improvement'],
  },
  3: {
    categorySlug: 'marketing',
    tagSlugs: ['local-seo', 'seo', 'lead-generation'],
  },
  2: {
    categorySlug: 'marketing',
    tagSlugs: ['paid-advertising', 'marketing-strategy', 'experimentation'],
  },
  1: {
    categorySlug: 'ecommerce',
    tagSlugs: ['ecommerce', 'customer-experience', 'web-design'],
  },
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const [categories, tags, testimonials] = await Promise.all([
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
      collection: 'testimonials',
      depth: 0,
      draft: false,
      limit: 100,
      overrideAccess: true,
      pagination: false,
      req,
      showHiddenFields: true,
    }),
  ])

  if (testimonials.docs.length !== Object.keys(testimonialTaxonomy).length) {
    throw new Error(
      `Expected ${Object.keys(testimonialTaxonomy).length} testimonials for taxonomy assignment; found ${testimonials.docs.length}.`,
    )
  }

  const categoryIDsBySlug = new Map(categories.docs.map((category) => [category.slug, category.id]))
  const tagIDsBySlug = new Map(tags.docs.map((tag) => [tag.slug, tag.id]))
  const assignedTestimonialIDs = new Set<number>()

  for (const testimonial of testimonials.docs) {
    const assignment = testimonialTaxonomy[testimonial.id]
    if (!assignment) {
      throw new Error(`No taxonomy assignment is configured for testimonial ${testimonial.id}.`)
    }

    assignedTestimonialIDs.add(testimonial.id)
    if ((testimonial.categories?.length ?? 0) > 0 || (testimonial.tags?.length ?? 0) > 0) {
      throw new Error(
        `Testimonial ${testimonial.id} already has taxonomy assignments; refusing to overwrite them.`,
      )
    }
    if (
      testimonial.status === 'published' &&
      testimonial.permissionToPublish !== true &&
      testimonial.isIllustrativeSample !== true
    ) {
      throw new Error(
        `Published testimonial ${testimonial.id} has no publication permission or illustrative-sample designation.`,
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
      collection: 'testimonials',
      data: {
        categories: [categoryID],
        tags: tagIDs,
      },
      depth: 0,
      draft: false,
      id: testimonial.id,
      overrideAccess: true,
      req,
      showHiddenFields: true,
    })
  }

  const unassignedTestimonials = Object.keys(testimonialTaxonomy)
    .map(Number)
    .filter((id) => !assignedTestimonialIDs.has(id))
  if (unassignedTestimonials.length > 0) {
    throw new Error(
      `Testimonials missing taxonomy assignments: ${unassignedTestimonials.join(', ')}.`,
    )
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  throw new Error('Refusing to remove testimonial taxonomy assignments after they may have been edited.')
}
