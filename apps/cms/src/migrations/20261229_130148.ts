import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_service_discussion_requests_timeframe" AS ENUM('no_fixed_timeline', 'within_1_month', 'within_1_to_3_months', 'later');
  CREATE TYPE "public"."enum_service_discussion_requests_notification_status" AS ENUM('pending', 'sent', 'failed', 'not_configured');
  CREATE TABLE "service_discussion_requests" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"email" varchar NOT NULL,
  	"company" varchar,
  	"phone" varchar,
  	"business_website" varchar,
  	"service_id" integer NOT NULL,
  	"timeframe" "enum_service_discussion_requests_timeframe" DEFAULT 'no_fixed_timeline' NOT NULL,
  	"message" varchar NOT NULL,
  	"consent" boolean DEFAULT false NOT NULL,
  	"consented_at" timestamp(3) with time zone NOT NULL,
  	"source" varchar DEFAULT 'service-page' NOT NULL,
  	"notification_status" "enum_service_discussion_requests_notification_status" DEFAULT 'pending' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "service_discussion_requests_id" integer;
  ALTER TABLE "service_discussion_requests" ADD CONSTRAINT "service_discussion_requests_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "service_discussion_requests_service_idx" ON "service_discussion_requests" USING btree ("service_id");
  CREATE INDEX "service_discussion_requests_updated_at_idx" ON "service_discussion_requests" USING btree ("updated_at");
  CREATE INDEX "service_discussion_requests_created_at_idx" ON "service_discussion_requests" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_service_discussion_requests_fk" FOREIGN KEY ("service_discussion_requests_id") REFERENCES "public"."service_discussion_requests"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_service_discussion_requests_id_idx" ON "payload_locked_documents_rels" USING btree ("service_discussion_requests_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "service_discussion_requests" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "service_discussion_requests" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_service_discussion_requests_fk";
  
  DROP INDEX "payload_locked_documents_rels_service_discussion_requests_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "service_discussion_requests_id";
  DROP TYPE "public"."enum_service_discussion_requests_timeframe";
  DROP TYPE "public"."enum_service_discussion_requests_notification_status";`)
}
