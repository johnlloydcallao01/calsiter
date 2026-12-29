import { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const tools = await payload.find({
    collection: 'tools',
    depth: 0,
    draft: false,
    limit: 100,
    overrideAccess: true,
    pagination: false,
    req,
    showHiddenFields: true,
  })

  if (tools.docs.length !== 20) {
    throw new Error(`Expected 20 tools to publish; found ${tools.docs.length}.`)
  }

  for (const tool of tools.docs) {
    if (tool.status === 'published') continue
    if (tool.status !== 'draft') {
      throw new Error(`Tool "${tool.slug}" has unexpected status "${tool.status}".`)
    }

    await payload.update({
      collection: 'tools',
      data: {
        status: 'published',
      },
      depth: 0,
      draft: false,
      id: tool.id,
      overrideAccess: true,
      req,
      showHiddenFields: true,
    })
  }

  const publishedTools = await payload.find({
    collection: 'tools',
    depth: 0,
    draft: false,
    limit: 100,
    overrideAccess: true,
    pagination: false,
    req,
    showHiddenFields: true,
    where: {
      status: {
        equals: 'published',
      },
    },
  })

  if (publishedTools.docs.length !== tools.docs.length) {
    throw new Error(
      `Expected all ${tools.docs.length} tools to be published; found ${publishedTools.docs.length}.`,
    )
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  throw new Error('Refusing to revert tool publication after these records may have been used publicly.')
}
