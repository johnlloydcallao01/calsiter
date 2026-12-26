import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_portfolios_status" AS ENUM('draft', 'published');
    CREATE TYPE "public"."enum__portfolios_v_version_status" AS ENUM('draft', 'published');

    CREATE TABLE "portfolios_disciplines" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "discipline" varchar
    );

    CREATE TABLE "portfolios" (
      "id" serial PRIMARY KEY NOT NULL,
      "title" varchar,
      "slug" varchar,
      "summary" varchar,
      "description" jsonb,
      "featured_image_id" integer,
      "client_name" varchar,
      "industry" varchar,
      "related_case_study_id" integer,
      "project_url" varchar,
      "completion_date" timestamp(3) with time zone,
      "status" "enum_portfolios_status" DEFAULT 'draft',
      "published_at" timestamp(3) with time zone,
      "featured" boolean DEFAULT false,
      "display_order" numeric DEFAULT 0,
      "seo_title" varchar,
      "seo_description" varchar,
      "seo_focus_keyword" varchar,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "_status" "enum_portfolios_status" DEFAULT 'draft'
    );

    CREATE TABLE "portfolios_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "media_id" integer,
      "services_id" integer
    );

    CREATE TABLE "_portfolios_v_version_disciplines" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" serial PRIMARY KEY NOT NULL,
      "discipline" varchar,
      "_uuid" varchar
    );

    CREATE TABLE "_portfolios_v" (
      "id" serial PRIMARY KEY NOT NULL,
      "parent_id" integer,
      "version_title" varchar,
      "version_slug" varchar,
      "version_summary" varchar,
      "version_description" jsonb,
      "version_featured_image_id" integer,
      "version_client_name" varchar,
      "version_industry" varchar,
      "version_related_case_study_id" integer,
      "version_project_url" varchar,
      "version_completion_date" timestamp(3) with time zone,
      "version_status" "enum__portfolios_v_version_status" DEFAULT 'draft',
      "version_published_at" timestamp(3) with time zone,
      "version_featured" boolean DEFAULT false,
      "version_display_order" numeric DEFAULT 0,
      "version_seo_title" varchar,
      "version_seo_description" varchar,
      "version_seo_focus_keyword" varchar,
      "version_updated_at" timestamp(3) with time zone,
      "version_created_at" timestamp(3) with time zone,
      "version__status" "enum__portfolios_v_version_status" DEFAULT 'draft',
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "latest" boolean
    );

    CREATE TABLE "_portfolios_v_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "media_id" integer,
      "services_id" integer
    );

    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "portfolios_id" integer;

    ALTER TABLE "portfolios_disciplines" ADD CONSTRAINT "portfolios_disciplines_parent_id_fk"
      FOREIGN KEY ("_parent_id") REFERENCES "public"."portfolios"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "portfolios" ADD CONSTRAINT "portfolios_featured_image_id_media_id_fk"
      FOREIGN KEY ("featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
    ALTER TABLE "portfolios" ADD CONSTRAINT "portfolios_related_case_study_id_case_studies_id_fk"
      FOREIGN KEY ("related_case_study_id") REFERENCES "public"."case_studies"("id") ON DELETE set null ON UPDATE no action;
    ALTER TABLE "portfolios_rels" ADD CONSTRAINT "portfolios_rels_parent_fk"
      FOREIGN KEY ("parent_id") REFERENCES "public"."portfolios"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "portfolios_rels" ADD CONSTRAINT "portfolios_rels_media_fk"
      FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "portfolios_rels" ADD CONSTRAINT "portfolios_rels_services_fk"
      FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "_portfolios_v_version_disciplines" ADD CONSTRAINT "_portfolios_v_version_disciplines_parent_id_fk"
      FOREIGN KEY ("_parent_id") REFERENCES "public"."_portfolios_v"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "_portfolios_v" ADD CONSTRAINT "_portfolios_v_parent_id_portfolios_id_fk"
      FOREIGN KEY ("parent_id") REFERENCES "public"."portfolios"("id") ON DELETE set null ON UPDATE no action;
    ALTER TABLE "_portfolios_v" ADD CONSTRAINT "_portfolios_v_version_featured_image_id_media_id_fk"
      FOREIGN KEY ("version_featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
    ALTER TABLE "_portfolios_v" ADD CONSTRAINT "_portfolios_v_version_related_case_study_id_case_studies_id_fk"
      FOREIGN KEY ("version_related_case_study_id") REFERENCES "public"."case_studies"("id") ON DELETE set null ON UPDATE no action;
    ALTER TABLE "_portfolios_v_rels" ADD CONSTRAINT "_portfolios_v_rels_parent_fk"
      FOREIGN KEY ("parent_id") REFERENCES "public"."_portfolios_v"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "_portfolios_v_rels" ADD CONSTRAINT "_portfolios_v_rels_media_fk"
      FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "_portfolios_v_rels" ADD CONSTRAINT "_portfolios_v_rels_services_fk"
      FOREIGN KEY ("services_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_portfolios_fk"
      FOREIGN KEY ("portfolios_id") REFERENCES "public"."portfolios"("id") ON DELETE cascade ON UPDATE no action;

    CREATE UNIQUE INDEX "portfolios_slug_idx" ON "portfolios" USING btree ("slug");
    CREATE INDEX "portfolios_featured_image_idx" ON "portfolios" USING btree ("featured_image_id");
    CREATE INDEX "portfolios_related_case_study_idx" ON "portfolios" USING btree ("related_case_study_id");
    CREATE INDEX "portfolios_updated_at_idx" ON "portfolios" USING btree ("updated_at");
    CREATE INDEX "portfolios_created_at_idx" ON "portfolios" USING btree ("created_at");
    CREATE INDEX "portfolios__status_idx" ON "portfolios" USING btree ("_status");
    CREATE INDEX "payload_locked_documents_rels_portfolios_id_idx" ON "payload_locked_documents_rels" USING btree ("portfolios_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_portfolios_fk";
    DROP INDEX IF EXISTS "payload_locked_documents_rels_portfolios_id_idx";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "portfolios_id";
    DROP TABLE IF EXISTS "_portfolios_v_rels" CASCADE;
    DROP TABLE IF EXISTS "_portfolios_v_version_disciplines" CASCADE;
    DROP TABLE IF EXISTS "_portfolios_v" CASCADE;
    DROP TABLE IF EXISTS "portfolios_rels" CASCADE;
    DROP TABLE IF EXISTS "portfolios_disciplines" CASCADE;
    DROP TABLE IF EXISTS "portfolios" CASCADE;
    DROP TYPE IF EXISTS "public"."enum__portfolios_v_version_status";
    DROP TYPE IF EXISTS "public"."enum_portfolios_status";
  `)
}
