import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_refunds_provider" AS ENUM('paymongo', 'wallet');
  CREATE TYPE "public"."enum_refunds_reason_code" AS ENUM('cancelled_order');
  CREATE TYPE "public"."enum_refunds_status" AS ENUM('processing', 'unknown', 'succeeded', 'failed');
  CREATE TABLE "refunds" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_id" integer NOT NULL,
  	"transaction_id" integer NOT NULL,
  	"provider" "enum_refunds_provider" NOT NULL,
  	"payment_method" varchar NOT NULL,
  	"amount_minor" numeric NOT NULL,
  	"currency" varchar DEFAULT 'PHP' NOT NULL,
  	"reason_code" "enum_refunds_reason_code" NOT NULL,
  	"reason_note" varchar,
  	"status" "enum_refunds_status" NOT NULL,
  	"idempotency_key" varchar NOT NULL,
  	"provider_payment_id" varchar,
  	"provider_refund_id" varchar,
  	"provider_status" varchar,
  	"attempt_count" numeric DEFAULT 0 NOT NULL,
  	"last_attempt_at" timestamp(3) with time zone,
  	"completed_at" timestamp(3) with time zone,
  	"last_error_code" varchar,
  	"last_error" varchar,
  	"initiated_by_id" integer NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  DROP INDEX "status_createdAt_idx";
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "refunds_id" integer;
  ALTER TABLE "refunds" ADD CONSTRAINT "refunds_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "refunds" ADD CONSTRAINT "refunds_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "refunds" ADD CONSTRAINT "refunds_initiated_by_id_users_id_fk" FOREIGN KEY ("initiated_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "refunds_order_idx" ON "refunds" USING btree ("order_id");
  CREATE INDEX "refunds_transaction_idx" ON "refunds" USING btree ("transaction_id");
  CREATE UNIQUE INDEX "refunds_idempotency_key_idx" ON "refunds" USING btree ("idempotency_key");
  CREATE UNIQUE INDEX "refunds_provider_refund_id_idx" ON "refunds" USING btree ("provider_refund_id");
  CREATE INDEX "refunds_initiated_by_idx" ON "refunds" USING btree ("initiated_by_id");
  CREATE INDEX "refunds_updated_at_idx" ON "refunds" USING btree ("updated_at");
  CREATE INDEX "refunds_created_at_idx" ON "refunds" USING btree ("created_at");
  CREATE INDEX "transaction_status_idx" ON "refunds" USING btree ("transaction_id","status");
  CREATE INDEX "order_createdAt_idx" ON "refunds" USING btree ("order_id","created_at");
  CREATE INDEX "status_createdAt_idx" ON "refunds" USING btree ("status","created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_refunds_fk" FOREIGN KEY ("refunds_id") REFERENCES "public"."refunds"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "status_createdAt_1_idx" ON "wallet_topups" USING btree ("status","created_at");
  CREATE INDEX "payload_locked_documents_rels_refunds_id_idx" ON "payload_locked_documents_rels" USING btree ("refunds_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_refunds_fk";
  ALTER TABLE "refunds" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "refunds";
  
  DROP INDEX "status_createdAt_1_idx";
  DROP INDEX "payload_locked_documents_rels_refunds_id_idx";
  CREATE INDEX "status_createdAt_idx" ON "wallet_topups" USING btree ("status","created_at");
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "refunds_id";
  DROP TYPE "public"."enum_refunds_provider";
  DROP TYPE "public"."enum_refunds_reason_code";
  DROP TYPE "public"."enum_refunds_status";`)
}
