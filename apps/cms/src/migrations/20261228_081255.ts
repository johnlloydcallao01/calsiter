import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "audit_attachments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar,
  	"cloudinary_public_id" varchar,
  	"cloudinary_u_r_l" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "free_audit_requests_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"audit_attachments_id" integer
  );
  
  ALTER TABLE "free_audit_requests" ALTER COLUMN "business_website" DROP NOT NULL;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "audit_attachments_id" integer;
  ALTER TABLE "free_audit_requests_rels" ADD CONSTRAINT "free_audit_requests_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."free_audit_requests"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "free_audit_requests_rels" ADD CONSTRAINT "free_audit_requests_rels_audit_attachments_fk" FOREIGN KEY ("audit_attachments_id") REFERENCES "public"."audit_attachments"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "audit_attachments_updated_at_idx" ON "audit_attachments" USING btree ("updated_at");
  CREATE INDEX "audit_attachments_created_at_idx" ON "audit_attachments" USING btree ("created_at");
  CREATE UNIQUE INDEX "audit_attachments_filename_idx" ON "audit_attachments" USING btree ("filename");
  CREATE INDEX "free_audit_requests_rels_order_idx" ON "free_audit_requests_rels" USING btree ("order");
  CREATE INDEX "free_audit_requests_rels_parent_idx" ON "free_audit_requests_rels" USING btree ("parent_id");
  CREATE INDEX "free_audit_requests_rels_path_idx" ON "free_audit_requests_rels" USING btree ("path");
  CREATE INDEX "free_audit_requests_rels_audit_attachments_id_idx" ON "free_audit_requests_rels" USING btree ("audit_attachments_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_audit_attachments_fk" FOREIGN KEY ("audit_attachments_id") REFERENCES "public"."audit_attachments"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_audit_attachments_id_idx" ON "payload_locked_documents_rels" USING btree ("audit_attachments_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "audit_attachments" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "free_audit_requests_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_audit_attachments_fk";
  DROP INDEX "payload_locked_documents_rels_audit_attachments_id_idx";
  DROP TABLE "audit_attachments" CASCADE;
  DROP TABLE "free_audit_requests_rels" CASCADE;
  UPDATE "free_audit_requests" SET "business_website" = '' WHERE "business_website" IS NULL;
  ALTER TABLE "free_audit_requests" ALTER COLUMN "business_website" SET NOT NULL;
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "audit_attachments_id";`)
}
