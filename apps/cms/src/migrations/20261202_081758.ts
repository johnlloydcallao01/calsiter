import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_refunds_provider" ADD VALUE 'manual';
  ALTER TABLE "refunds" ADD COLUMN "settlement_method" varchar;
  ALTER TABLE "refunds" ADD COLUMN "settlement_reference" varchar;
  ALTER TABLE "refunds" ADD COLUMN "completed_by_id" integer;
  ALTER TABLE "refunds" ADD CONSTRAINT "refunds_completed_by_id_users_id_fk" FOREIGN KEY ("completed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "refunds_completed_by_idx" ON "refunds" USING btree ("completed_by_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DO $$
   BEGIN
     IF EXISTS (SELECT 1 FROM "refunds" WHERE "provider"::text = 'manual') THEN
       RAISE EXCEPTION 'Cannot revert manual refund support while manual refund records exist.';
     END IF;
   END
   $$;
   ALTER TABLE "refunds" DROP CONSTRAINT "refunds_completed_by_id_users_id_fk";
   DROP INDEX "refunds_completed_by_idx";
  ALTER TABLE "refunds" ALTER COLUMN "provider" SET DATA TYPE text;
  DROP TYPE "public"."enum_refunds_provider";
  CREATE TYPE "public"."enum_refunds_provider" AS ENUM('paymongo', 'wallet');
  ALTER TABLE "refunds" ALTER COLUMN "provider" SET DATA TYPE "public"."enum_refunds_provider" USING "provider"::"public"."enum_refunds_provider";
  ALTER TABLE "refunds" DROP COLUMN "settlement_method";
  ALTER TABLE "refunds" DROP COLUMN "settlement_reference";
  ALTER TABLE "refunds" DROP COLUMN "completed_by_id";`)
}
