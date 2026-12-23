import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "products_rels"
      ADD COLUMN IF NOT EXISTS "prod_tags_id" integer;

    CREATE INDEX IF NOT EXISTS "products_rels_prod_tags_id_idx"
      ON "products_rels" ("prod_tags_id");

    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'products_rels_prod_tags_fk'
      ) THEN
        ALTER TABLE "products_rels"
          ADD CONSTRAINT "products_rels_prod_tags_fk"
          FOREIGN KEY ("prod_tags_id") REFERENCES "prod_tags"("id") ON DELETE CASCADE;
      END IF;
    END $$;

    DO $$ BEGIN
      IF to_regclass('public.prod_tags_junction') IS NOT NULL THEN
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

        EXECUTE 'DROP TRIGGER IF EXISTS "update_tag_usage_on_insert" ON "public"."prod_tags_junction"';
        EXECUTE 'DROP TRIGGER IF EXISTS "update_tag_usage_on_delete" ON "public"."prod_tags_junction"';
      END IF;
    END $$;

    DROP FUNCTION IF EXISTS "update_tag_usage_count"();
    DROP TABLE IF EXISTS "prod_tags_junction" CASCADE;
    DROP TYPE IF EXISTS "enum_prod_tags_junction_added_by_type";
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
  await db.execute(sql`
    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_type WHERE typname = 'enum_prod_tags_junction_added_by_type'
      ) THEN
        CREATE TYPE "enum_prod_tags_junction_added_by_type" AS ENUM ('vendor', 'merchant', 'system');
      END IF;
    END $$;

    CREATE TABLE IF NOT EXISTS "prod_tags_junction" (
      "id" serial PRIMARY KEY,
      "product_id_id" integer NOT NULL REFERENCES "products"("id") ON DELETE CASCADE,
      "tag_id_id" integer NOT NULL REFERENCES "prod_tags"("id") ON DELETE CASCADE,
      "added_by_type" "enum_prod_tags_junction_added_by_type" NOT NULL DEFAULT 'system',
      "added_by_vendor_id_id" integer REFERENCES "vendors"("id") ON DELETE SET NULL,
      "added_by_merchant_id_id" integer REFERENCES "merchants"("id") ON DELETE SET NULL,
      "priority" numeric DEFAULT '0',
      "is_active" boolean DEFAULT true,
      "updated_at" timestamptz(3) NOT NULL DEFAULT now(),
      "created_at" timestamptz(3) NOT NULL DEFAULT now(),
      CONSTRAINT "prod_tags_junction_unique" UNIQUE ("product_id_id", "tag_id_id")
    );

    CREATE INDEX IF NOT EXISTS "prod_tags_junction_product_id_idx"
      ON "prod_tags_junction" ("product_id_id");
    CREATE INDEX IF NOT EXISTS "prod_tags_junction_tag_id_idx"
      ON "prod_tags_junction" ("tag_id_id");
    CREATE INDEX IF NOT EXISTS "prod_tags_junction_added_by_vendor_id_idx"
      ON "prod_tags_junction" ("added_by_vendor_id_id");
    CREATE INDEX IF NOT EXISTS "prod_tags_junction_added_by_merchant_id_idx"
      ON "prod_tags_junction" ("added_by_merchant_id_id");
    CREATE INDEX IF NOT EXISTS "prod_tags_junction_updated_at_idx"
      ON "prod_tags_junction" ("updated_at");
    CREATE INDEX IF NOT EXISTS "prod_tags_junction_created_at_idx"
      ON "prod_tags_junction" ("created_at");

    INSERT INTO "prod_tags_junction" ("product_id_id", "tag_id_id", "added_by_type", "priority", "is_active")
    SELECT DISTINCT ON (relation."parent_id", relation."prod_tags_id")
      relation."parent_id",
      relation."prod_tags_id",
      'system',
      -COALESCE(relation."order", 0),
      true
    FROM "products_rels" relation
    WHERE relation."path" = 'tags' AND relation."prod_tags_id" IS NOT NULL
    ORDER BY relation."parent_id", relation."prod_tags_id", relation."order" NULLS LAST
    ON CONFLICT ("product_id_id", "tag_id_id") DO NOTHING;

    ALTER TABLE "payload_locked_documents_rels"
      ADD COLUMN IF NOT EXISTS "prod_tags_junction_id" integer;
    CREATE INDEX IF NOT EXISTS "payload_locked_documents_rels_prod_tags_junction_id_idx"
      ON "payload_locked_documents_rels" ("prod_tags_junction_id");
    DO $$ BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'payload_locked_documents_rels_prod_tags_junction_fk'
      ) THEN
        ALTER TABLE "payload_locked_documents_rels"
          ADD CONSTRAINT "payload_locked_documents_rels_prod_tags_junction_fk"
          FOREIGN KEY ("prod_tags_junction_id") REFERENCES "prod_tags_junction"("id") ON DELETE CASCADE;
      END IF;
    END $$;

    DROP TRIGGER IF EXISTS "update_tag_usage_on_products_rels" ON "products_rels";
    DROP FUNCTION IF EXISTS "update_tag_usage_count"();
    DELETE FROM "products_rels" WHERE "path" = 'tags';
    ALTER TABLE "products_rels" DROP COLUMN IF EXISTS "prod_tags_id" CASCADE;

    UPDATE "prod_tags" tag
    SET "usage_count" = (
      SELECT COUNT(*)
      FROM "prod_tags_junction" junction
      WHERE junction."tag_id_id" = tag."id"
    );

    CREATE OR REPLACE FUNCTION "update_tag_usage_count"()
    RETURNS TRIGGER AS $$
    BEGIN
      IF TG_OP = 'INSERT' THEN
        UPDATE "prod_tags" SET "usage_count" = "usage_count" + 1
        WHERE "id" = NEW."tag_id_id";
        RETURN NEW;
      ELSIF TG_OP = 'DELETE' THEN
        UPDATE "prod_tags" SET "usage_count" = GREATEST("usage_count" - 1, 0)
        WHERE "id" = OLD."tag_id_id";
        RETURN OLD;
      END IF;
      RETURN NULL;
    END;
    $$ LANGUAGE plpgsql;

    DROP TRIGGER IF EXISTS "update_tag_usage_on_insert" ON "prod_tags_junction";
    CREATE TRIGGER "update_tag_usage_on_insert"
      AFTER INSERT ON "prod_tags_junction"
      FOR EACH ROW EXECUTE FUNCTION "update_tag_usage_count"();
    DROP TRIGGER IF EXISTS "update_tag_usage_on_delete" ON "prod_tags_junction";
    CREATE TRIGGER "update_tag_usage_on_delete"
      AFTER DELETE ON "prod_tags_junction"
      FOR EACH ROW EXECUTE FUNCTION "update_tag_usage_count"();
  `)
}
