import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_free_audit_requests_audit_focus" AS ENUM('seo', 'website_experience', 'paid_campaigns', 'content_brand', 'analytics_tracking', 'not_sure');
  CREATE TYPE "public"."enum_free_audit_requests_review_status" AS ENUM('new', 'in_review', 'completed', 'not_a_fit');
  CREATE TYPE "public"."enum_free_audit_requests_notification_status" AS ENUM('pending', 'sent', 'failed', 'not_configured');
  CREATE TABLE "free_audit_requests" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"email" varchar NOT NULL,
  	"company" varchar,
  	"phone" varchar,
  	"business_website" varchar NOT NULL,
  	"audit_focus" "enum_free_audit_requests_audit_focus" NOT NULL,
  	"message" varchar NOT NULL,
  	"consent" boolean DEFAULT false NOT NULL,
  	"consented_at" timestamp(3) with time zone NOT NULL,
  	"source" varchar DEFAULT 'free-audit' NOT NULL,
  	"review_status" "enum_free_audit_requests_review_status" DEFAULT 'new' NOT NULL,
  	"notification_status" "enum_free_audit_requests_notification_status" DEFAULT 'pending' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "free_audit_requests_id" integer;
  CREATE INDEX "free_audit_requests_updated_at_idx" ON "free_audit_requests" USING btree ("updated_at");
  CREATE INDEX "free_audit_requests_created_at_idx" ON "free_audit_requests" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_free_audit_requests_fk" FOREIGN KEY ("free_audit_requests_id") REFERENCES "public"."free_audit_requests"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_free_audit_requests_id_idx" ON "payload_locked_documents_rels" USING btree ("free_audit_requests_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_free_audit_requests_fk";
  DROP INDEX "payload_locked_documents_rels_free_audit_requests_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "free_audit_requests_id";
  DROP TABLE "free_audit_requests";
  DROP TYPE "public"."enum_free_audit_requests_audit_focus";
  DROP TYPE "public"."enum_free_audit_requests_review_status";
  DROP TYPE "public"."enum_free_audit_requests_notification_status";`)
}
