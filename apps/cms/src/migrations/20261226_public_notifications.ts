import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TYPE "public"."enum_public_notifications_status" AS ENUM('draft', 'published');
    CREATE TYPE "public"."enum_public_notifications_priority" AS ENUM('info', 'warning', 'critical');

    CREATE TABLE "public_notifications" (
      "id" serial PRIMARY KEY NOT NULL,
      "title" varchar NOT NULL,
      "body" varchar NOT NULL,
      "status" "enum_public_notifications_status" DEFAULT 'draft' NOT NULL,
      "priority" "enum_public_notifications_priority" DEFAULT 'info' NOT NULL,
      "published_at" timestamp(3) with time zone,
      "expires_at" timestamp(3) with time zone,
      "action_url" varchar,
      "action_label" varchar,
      "read_at" timestamp(3) with time zone,
      "dismissed_at" timestamp(3) with time zone,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
      "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );

    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "public_notifications_id" integer;
    ALTER TABLE "payload_locked_documents_rels"
      ADD CONSTRAINT "payload_locked_documents_rels_public_notifications_fk"
      FOREIGN KEY ("public_notifications_id") REFERENCES "public"."public_notifications"("id")
      ON DELETE cascade ON UPDATE no action;
    CREATE INDEX "payload_locked_documents_rels_public_notifications_id_idx"
      ON "payload_locked_documents_rels" USING btree ("public_notifications_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "payload_locked_documents_rels_public_notifications_id_idx";
    ALTER TABLE "payload_locked_documents_rels"
      DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_public_notifications_fk";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "public_notifications_id";
    DROP TABLE IF EXISTS "public_notifications";
    DROP TYPE IF EXISTS "public"."enum_public_notifications_priority";
    DROP TYPE IF EXISTS "public"."enum_public_notifications_status";
  `)
}
