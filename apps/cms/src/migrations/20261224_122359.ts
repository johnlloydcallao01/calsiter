import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "testimonials" ADD COLUMN "is_illustrative_sample" boolean DEFAULT false;
  ALTER TABLE "_testimonials_v" ADD COLUMN "version_is_illustrative_sample" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "testimonials" DROP COLUMN "is_illustrative_sample";
  ALTER TABLE "_testimonials_v" DROP COLUMN "version_is_illustrative_sample";`)
}
