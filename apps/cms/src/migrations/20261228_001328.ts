import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "services_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"post_categories_id" integer,
  	"blog_post_tags_id" integer
  );
  
  CREATE TABLE "_services_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"post_categories_id" integer,
  	"blog_post_tags_id" integer
  );
  
  ALTER TABLE "case_studies_rels" ADD COLUMN "post_categories_id" integer;
  ALTER TABLE "case_studies_rels" ADD COLUMN "blog_post_tags_id" integer;
  ALTER TABLE "_case_studies_v_rels" ADD COLUMN "post_categories_id" integer;
  ALTER TABLE "_case_studies_v_rels" ADD COLUMN "blog_post_tags_id" integer;
  ALTER TABLE "portfolios_rels" ADD COLUMN "post_categories_id" integer;
  ALTER TABLE "portfolios_rels" ADD COLUMN "blog_post_tags_id" integer;
  ALTER TABLE "_portfolios_v_rels" ADD COLUMN "post_categories_id" integer;
  ALTER TABLE "_portfolios_v_rels" ADD COLUMN "blog_post_tags_id" integer;
  ALTER TABLE "testimonials_rels" ADD COLUMN "post_categories_id" integer;
  ALTER TABLE "testimonials_rels" ADD COLUMN "blog_post_tags_id" integer;
  ALTER TABLE "_testimonials_v_rels" ADD COLUMN "post_categories_id" integer;
  ALTER TABLE "_testimonials_v_rels" ADD COLUMN "blog_post_tags_id" integer;
  ALTER TABLE "tools_rels" ADD COLUMN "post_categories_id" integer;
  ALTER TABLE "tools_rels" ADD COLUMN "blog_post_tags_id" integer;
  ALTER TABLE "_tools_v_rels" ADD COLUMN "post_categories_id" integer;
  ALTER TABLE "_tools_v_rels" ADD COLUMN "blog_post_tags_id" integer;
  ALTER TABLE "services_rels" ADD CONSTRAINT "services_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services_rels" ADD CONSTRAINT "services_rels_post_categories_fk" FOREIGN KEY ("post_categories_id") REFERENCES "public"."post_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "services_rels" ADD CONSTRAINT "services_rels_post_tags_fk" FOREIGN KEY ("blog_post_tags_id") REFERENCES "public"."blog_post_tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v_rels" ADD CONSTRAINT "_services_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_services_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v_rels" ADD CONSTRAINT "_services_v_rels_post_categories_fk" FOREIGN KEY ("post_categories_id") REFERENCES "public"."post_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_services_v_rels" ADD CONSTRAINT "_services_v_rels_post_tags_fk" FOREIGN KEY ("blog_post_tags_id") REFERENCES "public"."blog_post_tags"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "services_rels_order_idx" ON "services_rels" USING btree ("order");
  CREATE INDEX "services_rels_parent_idx" ON "services_rels" USING btree ("parent_id");
  CREATE INDEX "services_rels_path_idx" ON "services_rels" USING btree ("path");
  CREATE INDEX "services_rels_post_categories_id_idx" ON "services_rels" USING btree ("post_categories_id");
  CREATE INDEX "services_rels_blog_post_tags_id_idx" ON "services_rels" USING btree ("blog_post_tags_id");
  CREATE INDEX "_services_v_rels_order_idx" ON "_services_v_rels" USING btree ("order");
  CREATE INDEX "_services_v_rels_parent_idx" ON "_services_v_rels" USING btree ("parent_id");
  CREATE INDEX "_services_v_rels_path_idx" ON "_services_v_rels" USING btree ("path");
  CREATE INDEX "_services_v_rels_post_categories_id_idx" ON "_services_v_rels" USING btree ("post_categories_id");
  CREATE INDEX "_services_v_rels_blog_post_tags_id_idx" ON "_services_v_rels" USING btree ("blog_post_tags_id");
  ALTER TABLE "case_studies_rels" ADD CONSTRAINT "case_studies_rels_post_categories_fk" FOREIGN KEY ("post_categories_id") REFERENCES "public"."post_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "case_studies_rels" ADD CONSTRAINT "case_studies_rels_post_tags_fk" FOREIGN KEY ("blog_post_tags_id") REFERENCES "public"."blog_post_tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_case_studies_v_rels" ADD CONSTRAINT "_case_studies_v_rels_post_categories_fk" FOREIGN KEY ("post_categories_id") REFERENCES "public"."post_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_case_studies_v_rels" ADD CONSTRAINT "_case_studies_v_rels_post_tags_fk" FOREIGN KEY ("blog_post_tags_id") REFERENCES "public"."blog_post_tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "portfolios_rels" ADD CONSTRAINT "portfolios_rels_post_categories_fk" FOREIGN KEY ("post_categories_id") REFERENCES "public"."post_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "portfolios_rels" ADD CONSTRAINT "portfolios_rels_post_tags_fk" FOREIGN KEY ("blog_post_tags_id") REFERENCES "public"."blog_post_tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_portfolios_v_rels" ADD CONSTRAINT "_portfolios_v_rels_post_categories_fk" FOREIGN KEY ("post_categories_id") REFERENCES "public"."post_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_portfolios_v_rels" ADD CONSTRAINT "_portfolios_v_rels_post_tags_fk" FOREIGN KEY ("blog_post_tags_id") REFERENCES "public"."blog_post_tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "testimonials_rels" ADD CONSTRAINT "testimonials_rels_post_categories_fk" FOREIGN KEY ("post_categories_id") REFERENCES "public"."post_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "testimonials_rels" ADD CONSTRAINT "testimonials_rels_post_tags_fk" FOREIGN KEY ("blog_post_tags_id") REFERENCES "public"."blog_post_tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_testimonials_v_rels" ADD CONSTRAINT "_testimonials_v_rels_post_categories_fk" FOREIGN KEY ("post_categories_id") REFERENCES "public"."post_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_testimonials_v_rels" ADD CONSTRAINT "_testimonials_v_rels_post_tags_fk" FOREIGN KEY ("blog_post_tags_id") REFERENCES "public"."blog_post_tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tools_rels" ADD CONSTRAINT "tools_rels_post_categories_fk" FOREIGN KEY ("post_categories_id") REFERENCES "public"."post_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "tools_rels" ADD CONSTRAINT "tools_rels_post_tags_fk" FOREIGN KEY ("blog_post_tags_id") REFERENCES "public"."blog_post_tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tools_v_rels" ADD CONSTRAINT "_tools_v_rels_post_categories_fk" FOREIGN KEY ("post_categories_id") REFERENCES "public"."post_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_tools_v_rels" ADD CONSTRAINT "_tools_v_rels_post_tags_fk" FOREIGN KEY ("blog_post_tags_id") REFERENCES "public"."blog_post_tags"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "case_studies_rels_post_categories_id_idx" ON "case_studies_rels" USING btree ("post_categories_id");
  CREATE INDEX "case_studies_rels_blog_post_tags_id_idx" ON "case_studies_rels" USING btree ("blog_post_tags_id");
  CREATE INDEX "_case_studies_v_rels_post_categories_id_idx" ON "_case_studies_v_rels" USING btree ("post_categories_id");
  CREATE INDEX "_case_studies_v_rels_blog_post_tags_id_idx" ON "_case_studies_v_rels" USING btree ("blog_post_tags_id");
  CREATE INDEX "portfolios_rels_post_categories_id_idx" ON "portfolios_rels" USING btree ("post_categories_id");
  CREATE INDEX "portfolios_rels_blog_post_tags_id_idx" ON "portfolios_rels" USING btree ("blog_post_tags_id");
  CREATE INDEX "_portfolios_v_rels_post_categories_id_idx" ON "_portfolios_v_rels" USING btree ("post_categories_id");
  CREATE INDEX "_portfolios_v_rels_blog_post_tags_id_idx" ON "_portfolios_v_rels" USING btree ("blog_post_tags_id");
  CREATE INDEX "testimonials_rels_post_categories_id_idx" ON "testimonials_rels" USING btree ("post_categories_id");
  CREATE INDEX "testimonials_rels_blog_post_tags_id_idx" ON "testimonials_rels" USING btree ("blog_post_tags_id");
  CREATE INDEX "_testimonials_v_rels_post_categories_id_idx" ON "_testimonials_v_rels" USING btree ("post_categories_id");
  CREATE INDEX "_testimonials_v_rels_blog_post_tags_id_idx" ON "_testimonials_v_rels" USING btree ("blog_post_tags_id");
  CREATE INDEX "tools_rels_post_categories_id_idx" ON "tools_rels" USING btree ("post_categories_id");
  CREATE INDEX "tools_rels_blog_post_tags_id_idx" ON "tools_rels" USING btree ("blog_post_tags_id");
  CREATE INDEX "_tools_v_rels_post_categories_id_idx" ON "_tools_v_rels" USING btree ("post_categories_id");
  CREATE INDEX "_tools_v_rels_blog_post_tags_id_idx" ON "_tools_v_rels" USING btree ("blog_post_tags_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "services_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_services_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "services_rels" CASCADE;
  DROP TABLE "_services_v_rels" CASCADE;
  ALTER TABLE "case_studies_rels" DROP CONSTRAINT "case_studies_rels_post_categories_fk";
  
  ALTER TABLE "case_studies_rels" DROP CONSTRAINT "case_studies_rels_post_tags_fk";
  
  ALTER TABLE "_case_studies_v_rels" DROP CONSTRAINT "_case_studies_v_rels_post_categories_fk";
  
  ALTER TABLE "_case_studies_v_rels" DROP CONSTRAINT "_case_studies_v_rels_post_tags_fk";
  
  ALTER TABLE "portfolios_rels" DROP CONSTRAINT "portfolios_rels_post_categories_fk";
  
  ALTER TABLE "portfolios_rels" DROP CONSTRAINT "portfolios_rels_post_tags_fk";
  
  ALTER TABLE "_portfolios_v_rels" DROP CONSTRAINT "_portfolios_v_rels_post_categories_fk";
  
  ALTER TABLE "_portfolios_v_rels" DROP CONSTRAINT "_portfolios_v_rels_post_tags_fk";
  
  ALTER TABLE "testimonials_rels" DROP CONSTRAINT "testimonials_rels_post_categories_fk";
  
  ALTER TABLE "testimonials_rels" DROP CONSTRAINT "testimonials_rels_post_tags_fk";
  
  ALTER TABLE "_testimonials_v_rels" DROP CONSTRAINT "_testimonials_v_rels_post_categories_fk";
  
  ALTER TABLE "_testimonials_v_rels" DROP CONSTRAINT "_testimonials_v_rels_post_tags_fk";
  
  ALTER TABLE "tools_rels" DROP CONSTRAINT "tools_rels_post_categories_fk";
  
  ALTER TABLE "tools_rels" DROP CONSTRAINT "tools_rels_post_tags_fk";
  
  ALTER TABLE "_tools_v_rels" DROP CONSTRAINT "_tools_v_rels_post_categories_fk";
  
  ALTER TABLE "_tools_v_rels" DROP CONSTRAINT "_tools_v_rels_post_tags_fk";
  
  DROP INDEX "case_studies_rels_post_categories_id_idx";
  DROP INDEX "case_studies_rels_blog_post_tags_id_idx";
  DROP INDEX "_case_studies_v_rels_post_categories_id_idx";
  DROP INDEX "_case_studies_v_rels_blog_post_tags_id_idx";
  DROP INDEX "portfolios_rels_post_categories_id_idx";
  DROP INDEX "portfolios_rels_blog_post_tags_id_idx";
  DROP INDEX "_portfolios_v_rels_post_categories_id_idx";
  DROP INDEX "_portfolios_v_rels_blog_post_tags_id_idx";
  DROP INDEX "testimonials_rels_post_categories_id_idx";
  DROP INDEX "testimonials_rels_blog_post_tags_id_idx";
  DROP INDEX "_testimonials_v_rels_post_categories_id_idx";
  DROP INDEX "_testimonials_v_rels_blog_post_tags_id_idx";
  DROP INDEX "tools_rels_post_categories_id_idx";
  DROP INDEX "tools_rels_blog_post_tags_id_idx";
  DROP INDEX "_tools_v_rels_post_categories_id_idx";
  DROP INDEX "_tools_v_rels_blog_post_tags_id_idx";
  ALTER TABLE "case_studies_rels" DROP COLUMN "post_categories_id";
  ALTER TABLE "case_studies_rels" DROP COLUMN "blog_post_tags_id";
  ALTER TABLE "_case_studies_v_rels" DROP COLUMN "post_categories_id";
  ALTER TABLE "_case_studies_v_rels" DROP COLUMN "blog_post_tags_id";
  ALTER TABLE "portfolios_rels" DROP COLUMN "post_categories_id";
  ALTER TABLE "portfolios_rels" DROP COLUMN "blog_post_tags_id";
  ALTER TABLE "_portfolios_v_rels" DROP COLUMN "post_categories_id";
  ALTER TABLE "_portfolios_v_rels" DROP COLUMN "blog_post_tags_id";
  ALTER TABLE "testimonials_rels" DROP COLUMN "post_categories_id";
  ALTER TABLE "testimonials_rels" DROP COLUMN "blog_post_tags_id";
  ALTER TABLE "_testimonials_v_rels" DROP COLUMN "post_categories_id";
  ALTER TABLE "_testimonials_v_rels" DROP COLUMN "blog_post_tags_id";
  ALTER TABLE "tools_rels" DROP COLUMN "post_categories_id";
  ALTER TABLE "tools_rels" DROP COLUMN "blog_post_tags_id";
  ALTER TABLE "_tools_v_rels" DROP COLUMN "post_categories_id";
  ALTER TABLE "_tools_v_rels" DROP COLUMN "blog_post_tags_id";`)
}
