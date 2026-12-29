import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_free_audit_requests_primary_goal" AS ENUM('more_qualified_leads', 'more_sales', 'improve_local_visibility', 'improve_website_conversions', 'improve_campaign_performance', 'improve_measurement', 'not_sure');
  CREATE TYPE "public"."enum_free_audit_requests_paid_platform" AS ENUM('google_ads', 'meta_ads', 'tiktok_ads', 'linkedin_ads', 'other');
  CREATE TYPE "public"."enum_free_audit_requests_conversion_goal" AS ENUM('lead_form', 'phone_calls', 'online_sales', 'bookings', 'other', 'not_sure');
  ALTER TABLE "free_audit_requests" ALTER COLUMN "message" DROP NOT NULL;
  ALTER TABLE "free_audit_requests" ADD COLUMN "primary_goal" "enum_free_audit_requests_primary_goal" DEFAULT 'not_sure' NOT NULL;
  ALTER TABLE "free_audit_requests" ADD COLUMN "target_area" varchar;
  ALTER TABLE "free_audit_requests" ADD COLUMN "competitor_urls" varchar;
  ALTER TABLE "free_audit_requests" ADD COLUMN "paid_platform" "enum_free_audit_requests_paid_platform";
  ALTER TABLE "free_audit_requests" ADD COLUMN "priority_page_url" varchar;
  ALTER TABLE "free_audit_requests" ADD COLUMN "conversion_goal" "enum_free_audit_requests_conversion_goal";
  ALTER TABLE "free_audit_requests" ADD COLUMN "analytics_tools" varchar;
  ALTER TABLE "free_audit_requests" ADD COLUMN "target_audience" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   UPDATE "free_audit_requests" SET "message" = '' WHERE "message" IS NULL;
  ALTER TABLE "free_audit_requests" ALTER COLUMN "message" SET NOT NULL;
  ALTER TABLE "free_audit_requests" DROP COLUMN "primary_goal";
  ALTER TABLE "free_audit_requests" DROP COLUMN "target_area";
  ALTER TABLE "free_audit_requests" DROP COLUMN "competitor_urls";
  ALTER TABLE "free_audit_requests" DROP COLUMN "paid_platform";
  ALTER TABLE "free_audit_requests" DROP COLUMN "priority_page_url";
  ALTER TABLE "free_audit_requests" DROP COLUMN "conversion_goal";
  ALTER TABLE "free_audit_requests" DROP COLUMN "analytics_tools";
  ALTER TABLE "free_audit_requests" DROP COLUMN "target_audience";
  DROP TYPE "public"."enum_free_audit_requests_primary_goal";
  DROP TYPE "public"."enum_free_audit_requests_paid_platform";
  DROP TYPE "public"."enum_free_audit_requests_conversion_goal";`)
}
