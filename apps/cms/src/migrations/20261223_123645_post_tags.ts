import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "blog_post_tags" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
   DO $$
   BEGIN
     IF EXISTS (SELECT 1 FROM "posts_tags")
       OR EXISTS (SELECT 1 FROM "_posts_v_version_tags") THEN
       RAISE EXCEPTION 'Cannot replace post tag arrays while legacy tag data exists.';
     END IF;
   END
   $$;

  ALTER TABLE "posts_tags" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_posts_v_version_tags" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "posts_tags" CASCADE;
  DROP TABLE "_posts_v_version_tags" CASCADE;
  ALTER TABLE "posts_rels" ADD COLUMN "blog_post_tags_id" integer;
  ALTER TABLE "_posts_v_rels" ADD COLUMN "blog_post_tags_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "blog_post_tags_id" integer;
  CREATE UNIQUE INDEX "blog_post_tags_name_idx" ON "blog_post_tags" USING btree ("name");
  CREATE UNIQUE INDEX "blog_post_tags_slug_idx" ON "blog_post_tags" USING btree ("slug");
  CREATE INDEX "blog_post_tags_updated_at_idx" ON "blog_post_tags" USING btree ("updated_at");
  CREATE INDEX "blog_post_tags_created_at_idx" ON "blog_post_tags" USING btree ("created_at");
  ALTER TABLE "posts_rels" ADD CONSTRAINT "posts_rels_post_tags_fk" FOREIGN KEY ("blog_post_tags_id") REFERENCES "public"."blog_post_tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_posts_v_rels" ADD CONSTRAINT "_posts_v_rels_post_tags_fk" FOREIGN KEY ("blog_post_tags_id") REFERENCES "public"."blog_post_tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_post_tags_fk" FOREIGN KEY ("blog_post_tags_id") REFERENCES "public"."blog_post_tags"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "posts_rels_blog_post_tags_id_idx" ON "posts_rels" USING btree ("blog_post_tags_id");
  CREATE INDEX "_posts_v_rels_blog_post_tags_id_idx" ON "_posts_v_rels" USING btree ("blog_post_tags_id");
  CREATE INDEX "payload_locked_documents_rels_blog_post_tags_id_idx" ON "payload_locked_documents_rels" USING btree ("blog_post_tags_id");

  INSERT INTO "blog_post_tags" ("name", "slug")
  VALUES
    ('SEO', 'seo'),
    ('Local SEO', 'local-seo'),
    ('Content Marketing', 'content-marketing'),
    ('Social Media', 'social-media'),
    ('Email Marketing', 'email-marketing'),
    ('Paid Advertising', 'paid-advertising'),
    ('Lead Generation', 'lead-generation'),
    ('Branding', 'branding'),
    ('Analytics', 'analytics'),
    ('Marketing Automation', 'marketing-automation'),
    ('Conversion Optimization', 'conversion-optimization'),
    ('Web Design', 'web-design'),
    ('Ecommerce', 'ecommerce'),
    ('AI', 'ai'),
    ('Influencer Marketing', 'influencer-marketing')
  ON CONFLICT DO NOTHING;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "posts_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tag" varchar
  );
  
  CREATE TABLE "_posts_v_version_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"tag" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "blog_post_tags" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "blog_post_tags" CASCADE;
  ALTER TABLE "posts_rels" DROP CONSTRAINT "posts_rels_post_tags_fk";
  
  ALTER TABLE "_posts_v_rels" DROP CONSTRAINT "_posts_v_rels_post_tags_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_post_tags_fk";
  
  DROP INDEX "posts_rels_blog_post_tags_id_idx";
  DROP INDEX "_posts_v_rels_blog_post_tags_id_idx";
  DROP INDEX "payload_locked_documents_rels_blog_post_tags_id_idx";
  ALTER TABLE "posts_tags" ADD CONSTRAINT "posts_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_posts_v_version_tags" ADD CONSTRAINT "_posts_v_version_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_posts_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "posts_tags_order_idx" ON "posts_tags" USING btree ("_order");
  CREATE INDEX "posts_tags_parent_id_idx" ON "posts_tags" USING btree ("_parent_id");
  CREATE INDEX "_posts_v_version_tags_order_idx" ON "_posts_v_version_tags" USING btree ("_order");
  CREATE INDEX "_posts_v_version_tags_parent_id_idx" ON "_posts_v_version_tags" USING btree ("_parent_id");
  ALTER TABLE "posts_rels" DROP COLUMN "blog_post_tags_id";
  ALTER TABLE "_posts_v_rels" DROP COLUMN "blog_post_tags_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "blog_post_tags_id";`)
}
