import { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'
import type { CollectionSlug } from 'payload'

const pageSize = 100

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const versionedCollections = payload.config.collections.filter(
    (collection) =>
      typeof collection.versions === 'object' && Boolean(collection.versions.drafts),
  )

  for (const collection of versionedCollections) {
    const collectionSlug = collection.slug as CollectionSlug
    let page = 1
    let backfilledCount = 0

    while (true) {
      const baseDocs = await payload.find({
        collection: collectionSlug,
        depth: 0,
        draft: false,
        limit: pageSize,
        page,
        overrideAccess: true,
        req,
        showHiddenFields: true,
      })

      if (baseDocs.docs.length === 0) {
        break
      }

      const parentIDs = baseDocs.docs.map((doc) => doc.id)
      const latestVersions = await payload.findVersions({
        collection: collectionSlug,
        depth: 0,
        limit: parentIDs.length,
        overrideAccess: true,
        req,
        where: {
          and: [
            { parent: { in: parentIDs } },
            { latest: { equals: true } },
          ],
        },
      })
      const latestParentIDs = new Set(latestVersions.docs.map((version) => String(version.parent)))

      for (const doc of baseDocs.docs) {
        if (latestParentIDs.has(String(doc.id))) {
          continue
        }

        const now = new Date().toISOString()
        await payload.db.createVersion({
          autosave: false,
          collectionSlug,
          createdAt: now,
          parent: doc.id,
          req,
          updatedAt: now,
          versionData: {
            ...doc,
            _status: '_status' in doc && doc._status === 'draft' ? 'draft' : 'published',
          },
        })
        backfilledCount += 1
      }

      if (!baseDocs.hasNextPage) {
        break
      }

      page += 1
    }

    if (backfilledCount > 0) {
      payload.logger.info(
        `Backfilled ${backfilledCount} missing latest version(s) for ${collectionSlug}.`,
      )
    }
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  throw new Error('Refusing to delete version snapshots created by this backfill.')
}
