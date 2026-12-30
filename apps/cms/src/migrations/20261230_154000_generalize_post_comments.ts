import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_comments_content_type" AS ENUM (
      'posts',
      'portfolios',
      'case-studies',
      'tools',
      'services'
    );

    ALTER TABLE "post_comments" RENAME TO "comments";
    ALTER TABLE "comments"
      DROP CONSTRAINT "post_comments_post_id_posts_id_fk";
    ALTER TABLE "comments" RENAME COLUMN "post_id" TO "content_id";
    ALTER TABLE "comments"
      ALTER COLUMN "content_id" TYPE numeric USING "content_id"::numeric;
    ALTER TABLE "comments"
      ADD COLUMN "content_type" "public"."enum_comments_content_type"
      NOT NULL DEFAULT 'posts';
    ALTER TABLE "comments" ALTER COLUMN "content_type" DROP DEFAULT;

    ALTER TABLE "comments"
      RENAME CONSTRAINT "post_comments_pkey" TO "comments_pkey";
    ALTER TABLE "comments"
      RENAME CONSTRAINT "post_comments_author_id_users_id_fk"
      TO "comments_author_id_users_id_fk";

    DROP INDEX "post_comments_post_idx";
    ALTER INDEX "post_comments_author_idx" RENAME TO "comments_author_idx";
    ALTER INDEX "post_comments_updated_at_idx" RENAME TO "comments_updated_at_idx";
    ALTER INDEX "post_comments_created_at_idx" RENAME TO "comments_created_at_idx";
    CREATE INDEX "contentType_contentId_createdAt_idx"
      ON "comments" USING btree ("content_type", "content_id", "created_at");

    ALTER TABLE "payload_locked_documents_rels"
      RENAME COLUMN "post_comments_id" TO "comments_id";
    ALTER TABLE "payload_locked_documents_rels"
      RENAME CONSTRAINT "payload_locked_documents_rels_post_comments_fk"
      TO "payload_locked_documents_rels_comments_fk";
    ALTER INDEX "payload_locked_documents_rels_post_comments_id_idx"
      RENAME TO "payload_locked_documents_rels_comments_id_idx";
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1
        FROM "comments"
        WHERE "content_type" <> 'posts'
          OR "content_id" < 1
          OR "content_id" > 2147483647
          OR "content_id" <> trunc("content_id")
      ) THEN
        RAISE EXCEPTION 'Cannot restore post-only comments while non-post comments exist.';
      END IF;
    END
    $$;

    DROP INDEX "contentType_contentId_createdAt_idx";
    ALTER TABLE "payload_locked_documents_rels"
      RENAME COLUMN "comments_id" TO "post_comments_id";
    ALTER TABLE "payload_locked_documents_rels"
      RENAME CONSTRAINT "payload_locked_documents_rels_comments_fk"
      TO "payload_locked_documents_rels_post_comments_fk";
    ALTER INDEX "payload_locked_documents_rels_comments_id_idx"
      RENAME TO "payload_locked_documents_rels_post_comments_id_idx";

    ALTER TABLE "comments" DROP COLUMN "content_type";
    ALTER TABLE "comments"
      ALTER COLUMN "content_id" TYPE integer USING "content_id"::integer,
      ALTER COLUMN "content_id" DROP NOT NULL;
    ALTER TABLE "comments" RENAME COLUMN "content_id" TO "post_id";
    ALTER TABLE "comments"
      RENAME CONSTRAINT "comments_pkey" TO "post_comments_pkey";
    ALTER TABLE "comments"
      RENAME CONSTRAINT "comments_author_id_users_id_fk"
      TO "post_comments_author_id_users_id_fk";
    ALTER TABLE "comments"
      ADD CONSTRAINT "post_comments_post_id_posts_id_fk"
      FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id")
      ON DELETE set null ON UPDATE no action;

    ALTER INDEX "comments_author_idx" RENAME TO "post_comments_author_idx";
    ALTER INDEX "comments_updated_at_idx" RENAME TO "post_comments_updated_at_idx";
    ALTER INDEX "comments_created_at_idx" RENAME TO "post_comments_created_at_idx";
    CREATE INDEX "post_comments_post_idx" ON "comments" USING btree ("post_id");
    ALTER TABLE "comments" RENAME TO "post_comments";
    DROP TYPE "public"."enum_comments_content_type";
  `)
}
