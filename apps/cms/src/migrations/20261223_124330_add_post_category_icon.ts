import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "post_categories" ADD COLUMN "media_icon_id" integer;
  ALTER TABLE "post_categories" ADD CONSTRAINT "post_categories_media_icon_id_media_id_fk" FOREIGN KEY ("media_icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "post_categories_media_media_icon_idx" ON "post_categories" USING btree ("media_icon_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "post_categories" DROP CONSTRAINT "post_categories_media_icon_id_media_id_fk";
  
  DROP INDEX "post_categories_media_media_icon_idx";
  ALTER TABLE "post_categories" DROP COLUMN "media_icon_id";`)
}
