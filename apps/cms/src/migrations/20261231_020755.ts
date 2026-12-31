import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "tools" ADD COLUMN "content" jsonb;
  ALTER TABLE "_tools_v" ADD COLUMN "version_content" jsonb;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "tools" DROP COLUMN "content";
  ALTER TABLE "_tools_v" DROP COLUMN "version_content";`)
}
