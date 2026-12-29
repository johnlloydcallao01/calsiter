import { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

const toolTaxonomy: Record<string, { categorySlug: string; tagSlugs: string[] }> = {
  'microsoft-copilot': {
    categorySlug: 'technology',
    tagSlugs: ['ai', 'productivity', 'business-technology'],
  },
  'adobe-firefly': {
    categorySlug: 'branding',
    tagSlugs: ['ai', 'branding', 'content-marketing'],
  },
  grammarly: {
    categorySlug: 'marketing',
    tagSlugs: ['ai', 'content-marketing', 'productivity'],
  },
  runway: {
    categorySlug: 'marketing',
    tagSlugs: ['ai', 'content-marketing', 'social-media'],
  },
  midjourney: {
    categorySlug: 'branding',
    tagSlugs: ['ai', 'branding', 'content-marketing'],
  },
  'github-copilot': {
    categorySlug: 'technology',
    tagSlugs: ['ai', 'business-technology', 'productivity'],
  },
  cursor: {
    categorySlug: 'technology',
    tagSlugs: ['ai', 'business-technology', 'productivity'],
  },
  perplexity: {
    categorySlug: 'productivity',
    tagSlugs: ['ai', 'market-research', 'decision-making'],
  },
  'google-gemini': {
    categorySlug: 'productivity',
    tagSlugs: ['ai', 'productivity', 'business-technology'],
  },
  claude: {
    categorySlug: 'productivity',
    tagSlugs: ['ai', 'decision-making', 'business-technology'],
  },
  mailchimp: {
    categorySlug: 'marketing',
    tagSlugs: ['email-marketing', 'marketing-automation', 'lead-generation'],
  },
  figma: {
    categorySlug: 'technology',
    tagSlugs: ['web-design', 'branding', 'customer-experience'],
  },
  zapier: {
    categorySlug: 'automation',
    tagSlugs: ['business-automation', 'process-improvement', 'productivity'],
  },
  slack: {
    categorySlug: 'productivity',
    tagSlugs: ['team-management', 'productivity', 'business-technology'],
  },
  buffer: {
    categorySlug: 'marketing',
    tagSlugs: ['social-media', 'marketing-strategy', 'performance-measurement'],
  },
  semrush: {
    categorySlug: 'marketing',
    tagSlugs: ['seo', 'market-research', 'marketing-strategy'],
  },
  'google-analytics': {
    categorySlug: 'analytics',
    tagSlugs: ['analytics', 'performance-measurement', 'decision-making'],
  },
  chatgpt: {
    categorySlug: 'productivity',
    tagSlugs: ['ai', 'productivity', 'business-technology'],
  },
  notion: {
    categorySlug: 'productivity',
    tagSlugs: ['productivity', 'team-management', 'standard-operating-procedures'],
  },
  canva: {
    categorySlug: 'branding',
    tagSlugs: ['branding', 'content-marketing', 'social-media'],
  },
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const [categories, tags, tools] = await Promise.all([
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
      collection: 'tools',
      depth: 0,
      draft: false,
      limit: 100,
      overrideAccess: true,
      pagination: false,
      req,
      showHiddenFields: true,
    }),
  ])

  if (tools.docs.length !== Object.keys(toolTaxonomy).length) {
    throw new Error(
      `Expected ${Object.keys(toolTaxonomy).length} tools for taxonomy assignment; found ${tools.docs.length}.`,
    )
  }

  const categoryIDsBySlug = new Map(categories.docs.map((category) => [category.slug, category.id]))
  const tagIDsBySlug = new Map(tags.docs.map((tag) => [tag.slug, tag.id]))
  const assignedToolSlugs = new Set<string>()

  for (const tool of tools.docs) {
    const assignment = toolTaxonomy[tool.slug]
    if (!assignment) {
      throw new Error(`No taxonomy assignment is configured for tool "${tool.slug}".`)
    }

    assignedToolSlugs.add(tool.slug)
    if ((tool.categories?.length ?? 0) > 0 || (tool.tags?.length ?? 0) > 0) {
      throw new Error(`Tool "${tool.slug}" already has taxonomy assignments; refusing to overwrite them.`)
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
      collection: 'tools',
      data: {
        categories: [categoryID],
        tags: tagIDs,
      },
      depth: 0,
      draft: false,
      id: tool.id,
      overrideAccess: true,
      req,
      showHiddenFields: true,
    })
  }

  const unassignedTools = Object.keys(toolTaxonomy).filter((slug) => !assignedToolSlugs.has(slug))
  if (unassignedTools.length > 0) {
    throw new Error(`Tools missing taxonomy assignments: ${unassignedTools.join(', ')}.`)
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  throw new Error('Refusing to remove tool taxonomy assignments after they may have been edited.')
}
