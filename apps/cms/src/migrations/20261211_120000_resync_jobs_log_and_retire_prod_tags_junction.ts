import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

/**
 * Re-synchronises the database with the current Payload schema after a
 * development schema push re-introduced the retired `prod_tags_junction`
 * objects and removed the `payload_jobs_log` tables.
 *
 * This is intentionally idempotent: it can be run on databases that are
 * missing none, some, or all of these objects. It does not destroy data —
 * any rows left in `prod_tags_junction` are migrated into
 * `products_rels.prod_tags_id` first, and the junction table is empty in
 * every environment checked so far.
 *
 * `payload_jobs` is empty, so recreating its `payload_jobs_log` child table
 * cannot lose job history.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    -- ---------------------------------------------------------------------
    -- Payload jobs log (queued job history)
    -- ---------------------------------------------------------------------
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1
        FROM pg_type t
        JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE n.nspname = 'public'
          AND t.typname = 'enum_payload_jobs_log_task_slug'
      ) THEN
        CREATE TYPE "public"."enum_payload_jobs_log_task_slug"
          AS ENUM ('inline', 'delivery-fulfillment', 'notification-fanout');
      END IF;

      IF NOT EXISTS (
        SELECT 1
        FROM pg_type t
        JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE n.nspname = 'public'
          AND t.typname = 'enum_payload_jobs_log_state'
      ) THEN
        CREATE TYPE "public"."enum_payload_jobs_log_state"
          AS ENUM ('failed', 'succeeded');
      END IF;
    END
    $$;

    ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE IF NOT EXISTS 'inline';
    ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE IF NOT EXISTS 'delivery-fulfillment';
    ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE IF NOT EXISTS 'notification-fanout';
    ALTER TYPE "public"."enum_payload_jobs_log_state" ADD VALUE IF NOT EXISTS 'failed';
    ALTER TYPE "public"."enum_payload_jobs_log_state" ADD VALUE IF NOT EXISTS 'succeeded';

    CREATE TABLE IF NOT EXISTS "payload_jobs_log" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "executed_at" timestamp(3) with time zone NOT NULL,
      "completed_at" timestamp(3) with time zone NOT NULL,
      "task_slug" "enum_payload_jobs_log_task_slug" NOT NULL,
      "task_i_d" varchar NOT NULL,
      "input" jsonb,
      "output" jsonb,
      "state" "enum_payload_jobs_log_state" NOT NULL,
      "error" jsonb
    );

    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'payload_jobs_log_parent_id_fk'
      ) THEN
        ALTER TABLE "payload_jobs_log"
          ADD CONSTRAINT "payload_jobs_log_parent_id_fk"
          FOREIGN KEY ("_parent_id") REFERENCES "public"."payload_jobs"("id")
          ON DELETE cascade ON UPDATE no action;
      END IF;
    END
    $$;

    CREATE INDEX IF NOT EXISTS "payload_jobs_log_order_idx"
      ON "payload_jobs_log" USING btree ("_order");
    CREATE INDEX IF NOT EXISTS "payload_jobs_log_parent_id_idx"
      ON "payload_jobs_log" USING btree ("_parent_id");

    -- The lock relationship to payload_jobs is part of the jobs schema and
    -- may also have been removed by the same stray schema push.
    ALTER TABLE "payload_locked_documents_rels"
      ADD COLUMN IF NOT EXISTS "payload_jobs_id" integer;
    CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_payload_jobs_id_idx"
      ON "payload_locked_documents_rels" USING btree ("payload_jobs_id");

    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'payload_locked_documents_rels_payload_jobs_fk'
      ) THEN
        ALTER TABLE "payload_locked_documents_rels"
          ADD CONSTRAINT "payload_locked_documents_rels_payload_jobs_fk"
          FOREIGN KEY ("payload_jobs_id") REFERENCES "public"."payload_jobs"("id")
          ON DELETE cascade ON UPDATE no action;
      END IF;
    END
    $$;

    -- ---------------------------------------------------------------------
    -- Product tags: finish the hasMany relationship cleanup from migration
    -- 20261205_153000_product_tags_has_many_relationship. That migration was
    -- recorded as applied while the legacy junction objects were later
    -- recreated by a development schema push.
    -- ---------------------------------------------------------------------
    ALTER TABLE "products_rels"
      ADD COLUMN IF NOT EXISTS "prod_tags_id" integer;
    CREATE INDEX IF NOT EXISTS "products_rels_prod_tags_id_idx"
      ON "products_rels" ("prod_tags_id");

    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'products_rels_prod_tags_fk'
      ) THEN
        ALTER TABLE "products_rels"
          ADD CONSTRAINT "products_rels_prod_tags_fk"
          FOREIGN KEY ("prod_tags_id") REFERENCES "prod_tags"("id")
          ON DELETE CASCADE;
      END IF;
    END
    $$;

    DO $$
    BEGIN
      IF to_regclass('public.prod_tags_junction') IS NOT NULL THEN
        EXECUTE 'DROP TRIGGER IF EXISTS "update_tag_usage_on_insert" ON "public"."prod_tags_junction"';
        EXECUTE 'DROP TRIGGER IF EXISTS "update_tag_usage_on_delete" ON "public"."prod_tags_junction"';

        EXECUTE $backfill$
          WITH deduplicated AS (
            SELECT DISTINCT ON ("product_id_id", "tag_id_id")
              "product_id_id" AS product_id,
              "tag_id_id" AS tag_id,
              "priority",
              "created_at",
              "id" AS junction_id
            FROM "public"."prod_tags_junction"
            WHERE "product_id_id" IS NOT NULL AND "tag_id_id" IS NOT NULL
            ORDER BY "product_id_id", "tag_id_id", "priority" DESC NULLS LAST, "created_at", "id"
          ),
          ordered AS (
            SELECT
              product_id,
              tag_id,
              (
                ROW_NUMBER() OVER (
                  PARTITION BY product_id
                  ORDER BY "priority" DESC NULLS LAST, "created_at", junction_id
                ) - 1
              )::integer AS relation_order
            FROM deduplicated
          )
          INSERT INTO "products_rels" ("parent_id", "path", "prod_tags_id", "order")
          SELECT ordered.product_id, 'tags', ordered.tag_id, ordered.relation_order
          FROM ordered
          WHERE NOT EXISTS (
            SELECT 1
            FROM "products_rels" existing
            WHERE existing."parent_id" = ordered.product_id
              AND existing."path" = 'tags'
              AND existing."prod_tags_id" = ordered.tag_id
          )
        $backfill$;
      END IF;
    END
    $$;

    DROP TRIGGER IF EXISTS "update_tag_usage_on_products_rels" ON "products_rels";
    DROP FUNCTION IF EXISTS "update_tag_usage_count"();
    DROP TABLE IF EXISTS "prod_tags_junction" CASCADE;
    DROP TYPE IF EXISTS "public"."enum_prod_tags_junction_added_by_type";
    ALTER TABLE "payload_locked_documents_rels"
      DROP COLUMN IF EXISTS "prod_tags_junction_id" CASCADE;

    UPDATE "prod_tags" tag
    SET "usage_count" = (
      SELECT COUNT(DISTINCT relation."parent_id")
      FROM "products_rels" relation
      WHERE relation."path" = 'tags'
        AND relation."prod_tags_id" = tag."id"
    );

    CREATE OR REPLACE FUNCTION "update_tag_usage_count"()
    RETURNS TRIGGER AS $$
    BEGIN
      IF TG_OP = 'INSERT' THEN
        IF NEW."path" = 'tags' THEN
          UPDATE "prod_tags" SET "usage_count" = "usage_count" + 1
          WHERE "id" = NEW."prod_tags_id";
        END IF;
        RETURN NEW;
      ELSIF TG_OP = 'DELETE' THEN
        IF OLD."path" = 'tags' THEN
          UPDATE "prod_tags" SET "usage_count" = GREATEST("usage_count" - 1, 0)
          WHERE "id" = OLD."prod_tags_id";
        END IF;
        RETURN OLD;
      ELSIF TG_OP = 'UPDATE' THEN
        IF OLD."path" = 'tags' AND (
          NEW."path" IS DISTINCT FROM OLD."path"
          OR NEW."parent_id" IS DISTINCT FROM OLD."parent_id"
          OR NEW."prod_tags_id" IS DISTINCT FROM OLD."prod_tags_id"
        ) THEN
          UPDATE "prod_tags" SET "usage_count" = GREATEST("usage_count" - 1, 0)
          WHERE "id" = OLD."prod_tags_id";
        END IF;
        IF NEW."path" = 'tags' AND (
          NEW."path" IS DISTINCT FROM OLD."path"
          OR NEW."parent_id" IS DISTINCT FROM OLD."parent_id"
          OR NEW."prod_tags_id" IS DISTINCT FROM OLD."prod_tags_id"
        ) THEN
          UPDATE "prod_tags" SET "usage_count" = "usage_count" + 1
          WHERE "id" = NEW."prod_tags_id";
        END IF;
        RETURN NEW;
      END IF;
      RETURN NULL;
    END;
    $$ LANGUAGE plpgsql;

    DROP TRIGGER IF EXISTS "update_tag_usage_on_products_rels" ON "products_rels";
    CREATE TRIGGER "update_tag_usage_on_products_rels"
      AFTER INSERT OR UPDATE OR DELETE ON "products_rels"
      FOR EACH ROW EXECUTE FUNCTION "update_tag_usage_count"();
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  /**
   * Only the jobs log objects are rolled back. The product-tag cleanup is
   * left in place because it finishes the already-recorded 20261205
   * migration; restoring the deprecated junction schema would reintroduce the
   * drift this migration exists to remove.
   */
  await db.execute(sql`
    DROP TABLE IF EXISTS "payload_jobs_log" CASCADE;
    DROP TYPE IF EXISTS "public"."enum_payload_jobs_log_state";
    DROP TYPE IF EXISTS "public"."enum_payload_jobs_log_task_slug";
  `)
}
