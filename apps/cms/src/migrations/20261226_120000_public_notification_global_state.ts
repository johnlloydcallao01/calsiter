import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "public_notifications" ADD COLUMN IF NOT EXISTS "read_at" timestamp(3) with time zone;
    ALTER TABLE "public_notifications" ADD COLUMN IF NOT EXISTS "dismissed_at" timestamp(3) with time zone;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "public_notifications" DROP COLUMN IF EXISTS "dismissed_at";
    ALTER TABLE "public_notifications" DROP COLUMN IF EXISTS "read_at";
  `)
}
