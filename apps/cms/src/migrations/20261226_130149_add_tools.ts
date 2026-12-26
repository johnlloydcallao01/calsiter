import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_tools_platforms" AS ENUM('web', 'macos', 'windows', 'linux', 'ios', 'android', 'browser-extension', 'api');
  CREATE TYPE "public"."enum_tools_pricing_models" AS ENUM('free', 'freemium', 'paid', 'subscription', 'one-time', 'usage-based', 'enterprise', 'contact');
  CREATE TYPE "public"."enum_tools_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_tools_verification_status" AS ENUM('unverified', 'checking', 'verified', 'outdated');
  CREATE TYPE "public"."enum__tools_v_version_platforms" AS ENUM('web', 'macos', 'windows', 'linux', 'ios', 'android', 'browser-extension', 'api');
  CREATE TYPE "public"."enum__tools_v_version_pricing_models" AS ENUM('free', 'freemium', 'paid', 'subscription', 'one-time', 'usage-based', 'enterprise', 'contact');
  CREATE TYPE "public"."enum__tools_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__tools_v_version_verification_status" AS ENUM('unverified', 'checking', 'verified', 'outdated');
  CREATE TABLE "tools_platforms" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_tools_platforms",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "tools_pricing_models" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_tools_pricing_models",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "tools_features" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"feature" varchar
  );
  
  CREATE TABLE "tools_use_cases" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"use_case" varchar
  );
  
  CREATE TABLE "tools" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"slug" varchar,
  	"vendor_name" varchar,
  	"tagline" varchar,
  	"summary" varchar,
  	"description" jsonb,
  	"website_url" varchar,
  	"documentation_url" varchar,
  	"pricing_url" varchar,
  	"logo_id" integer,
  	"has_free_tier" boolean DEFAULT false,
  	"pricing_note" varchar,
  	"status" "enum_tools_status" DEFAULT 'draft',
  	"published_at" timestamp(3) with time zone,
  	"featured" boolean DEFAULT false,
  	"editor_pick" boolean DEFAULT false,
  	"display_order" numeric DEFAULT 0,
  	"verification_status" "enum_tools_verification_status" DEFAULT 'unverified',
  	"last_verified_at" timestamp(3) with time zone,
  	"sponsored" boolean DEFAULT false,
  	"affiliate_disclosure" varchar,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"seo_focus_keyword" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_tools_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "tools_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "_tools_v_version_platforms" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__tools_v_version_platforms",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_tools_v_version_pricing_models" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__tools_v_version_pricing_models",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_tools_v_version_features" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"feature" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_tools_v_version_use_cases" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"use_case" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_tools_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_name" varchar,
  	"version_slug" varchar,
  	"version_vendor_name" varchar,
  	"version_tagline" varchar,
  	"version_summary" varchar,
  	"version_description" jsonb,
  	"version_website_url" varchar,
  	"version_documentation_url" varchar,
  	"version_pricing_url" varchar,
  	"version_logo_id" integer,
  	"version_has_free_tier" boolean DEFAULT false,
  	"version_pricing_note" varchar,
  	"version_status" "enum__tools_v_version_status" DEFAULT 'draft',
  	"version_published_at" timestamp(3) with time zone,
  	"version_featured" boolean DEFAULT false,
  	"version_editor_pick" boolean DEFAULT false,
  	"version_display_order" numeric DEFAULT 0,
  	"version_verification_status" "enum__tools_v_version_verification_status" DEFAULT 'unverified',
  	"version_last_verified_at" timestamp(3) with time zone,
  	"version_sponsored" boolean DEFAULT false,
  	"version_affiliate_disclosure" varchar,
  	"version_seo_title" varchar,
  	"version_seo_description" varchar,
  	"version_seo_focus_keyword" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__tools_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "_tools_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "tools_id" integer;
  ALTER TABLE "tools_platforms" ADD CONSTRAINT "tools_platforms_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tools"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tools_pricing_models" ADD CONSTRAINT "tools_pricing_models_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tools"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tools_features" ADD CONSTRAINT "tools_features_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."tools"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tools_use_cases" ADD CONSTRAINT "tools_use_cases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."tools"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tools" ADD CONSTRAINT "tools_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tools_rels" ADD CONSTRAINT "tools_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tools"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tools_rels" ADD CONSTRAINT "tools_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tools_v_version_platforms" ADD CONSTRAINT "_tools_v_version_platforms_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_tools_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tools_v_version_pricing_models" ADD CONSTRAINT "_tools_v_version_pricing_models_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_tools_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tools_v_version_features" ADD CONSTRAINT "_tools_v_version_features_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_tools_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tools_v_version_use_cases" ADD CONSTRAINT "_tools_v_version_use_cases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_tools_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tools_v" ADD CONSTRAINT "_tools_v_parent_id_tools_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tools"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tools_v" ADD CONSTRAINT "_tools_v_version_logo_id_media_id_fk" FOREIGN KEY ("version_logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tools_v_rels" ADD CONSTRAINT "_tools_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_tools_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tools_v_rels" ADD CONSTRAINT "_tools_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "tools_platforms_order_idx" ON "tools_platforms" USING btree ("order");
  CREATE INDEX "tools_platforms_parent_idx" ON "tools_platforms" USING btree ("parent_id");
  CREATE INDEX "tools_pricing_models_order_idx" ON "tools_pricing_models" USING btree ("order");
  CREATE INDEX "tools_pricing_models_parent_idx" ON "tools_pricing_models" USING btree ("parent_id");
  CREATE INDEX "tools_features_order_idx" ON "tools_features" USING btree ("_order");
  CREATE INDEX "tools_features_parent_id_idx" ON "tools_features" USING btree ("_parent_id");
  CREATE INDEX "tools_use_cases_order_idx" ON "tools_use_cases" USING btree ("_order");
  CREATE INDEX "tools_use_cases_parent_id_idx" ON "tools_use_cases" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "tools_slug_idx" ON "tools" USING btree ("slug");
  CREATE INDEX "tools_logo_idx" ON "tools" USING btree ("logo_id");
  CREATE INDEX "tools_updated_at_idx" ON "tools" USING btree ("updated_at");
  CREATE INDEX "tools_created_at_idx" ON "tools" USING btree ("created_at");
  CREATE INDEX "tools__status_idx" ON "tools" USING btree ("_status");
  CREATE INDEX "tools_rels_order_idx" ON "tools_rels" USING btree ("order");
  CREATE INDEX "tools_rels_parent_idx" ON "tools_rels" USING btree ("parent_id");
  CREATE INDEX "tools_rels_path_idx" ON "tools_rels" USING btree ("path");
  CREATE INDEX "tools_rels_media_id_idx" ON "tools_rels" USING btree ("media_id");
  CREATE INDEX "_tools_v_version_platforms_order_idx" ON "_tools_v_version_platforms" USING btree ("order");
  CREATE INDEX "_tools_v_version_platforms_parent_idx" ON "_tools_v_version_platforms" USING btree ("parent_id");
  CREATE INDEX "_tools_v_version_pricing_models_order_idx" ON "_tools_v_version_pricing_models" USING btree ("order");
  CREATE INDEX "_tools_v_version_pricing_models_parent_idx" ON "_tools_v_version_pricing_models" USING btree ("parent_id");
  CREATE INDEX "_tools_v_version_features_order_idx" ON "_tools_v_version_features" USING btree ("_order");
  CREATE INDEX "_tools_v_version_features_parent_id_idx" ON "_tools_v_version_features" USING btree ("_parent_id");
  CREATE INDEX "_tools_v_version_use_cases_order_idx" ON "_tools_v_version_use_cases" USING btree ("_order");
  CREATE INDEX "_tools_v_version_use_cases_parent_id_idx" ON "_tools_v_version_use_cases" USING btree ("_parent_id");
  CREATE INDEX "_tools_v_parent_idx" ON "_tools_v" USING btree ("parent_id");
  CREATE INDEX "_tools_v_version_version_slug_idx" ON "_tools_v" USING btree ("version_slug");
  CREATE INDEX "_tools_v_version_version_logo_idx" ON "_tools_v" USING btree ("version_logo_id");
  CREATE INDEX "_tools_v_version_version_updated_at_idx" ON "_tools_v" USING btree ("version_updated_at");
  CREATE INDEX "_tools_v_version_version_created_at_idx" ON "_tools_v" USING btree ("version_created_at");
  CREATE INDEX "_tools_v_version_version__status_idx" ON "_tools_v" USING btree ("version__status");
  CREATE INDEX "_tools_v_created_at_idx" ON "_tools_v" USING btree ("created_at");
  CREATE INDEX "_tools_v_updated_at_idx" ON "_tools_v" USING btree ("updated_at");
  CREATE INDEX "_tools_v_latest_idx" ON "_tools_v" USING btree ("latest");
  CREATE INDEX "_tools_v_rels_order_idx" ON "_tools_v_rels" USING btree ("order");
  CREATE INDEX "_tools_v_rels_parent_idx" ON "_tools_v_rels" USING btree ("parent_id");
  CREATE INDEX "_tools_v_rels_path_idx" ON "_tools_v_rels" USING btree ("path");
  CREATE INDEX "_tools_v_rels_media_id_idx" ON "_tools_v_rels" USING btree ("media_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tools_fk" FOREIGN KEY ("tools_id") REFERENCES "public"."tools"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_tools_id_idx" ON "payload_locked_documents_rels" USING btree ("tools_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "tools_platforms" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "tools_pricing_models" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "tools_features" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "tools_use_cases" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "tools" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "tools_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_tools_v_version_platforms" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_tools_v_version_pricing_models" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_tools_v_version_features" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_tools_v_version_use_cases" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_tools_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_tools_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "tools_platforms" CASCADE;
  DROP TABLE "tools_pricing_models" CASCADE;
  DROP TABLE "tools_features" CASCADE;
  DROP TABLE "tools_use_cases" CASCADE;
  DROP TABLE "tools" CASCADE;
  DROP TABLE "tools_rels" CASCADE;
  DROP TABLE "_tools_v_version_platforms" CASCADE;
  DROP TABLE "_tools_v_version_pricing_models" CASCADE;
  DROP TABLE "_tools_v_version_features" CASCADE;
  DROP TABLE "_tools_v_version_use_cases" CASCADE;
  DROP TABLE "_tools_v" CASCADE;
  DROP TABLE "_tools_v_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_tools_fk";
  
  DROP INDEX "payload_locked_documents_rels_tools_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "tools_id";
  DROP TYPE "public"."enum_tools_platforms";
  DROP TYPE "public"."enum_tools_pricing_models";
  DROP TYPE "public"."enum_tools_status";
  DROP TYPE "public"."enum_tools_verification_status";
  DROP TYPE "public"."enum__tools_v_version_platforms";
  DROP TYPE "public"."enum__tools_v_version_pricing_models";
  DROP TYPE "public"."enum__tools_v_version_status";
  DROP TYPE "public"."enum__tools_v_version_verification_status";`)
}
