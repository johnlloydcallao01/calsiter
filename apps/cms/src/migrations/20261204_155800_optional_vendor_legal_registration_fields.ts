import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "vendors" ALTER COLUMN "legal_name" DROP NOT NULL;
    ALTER TABLE "vendors" ALTER COLUMN "business_registration_number" DROP NOT NULL;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM "vendors"
        WHERE "legal_name" IS NULL OR "business_registration_number" IS NULL
      ) THEN
        RAISE EXCEPTION 'Cannot make vendor legal name and registration number required while null values exist.';
      END IF;
    END;
    $$;
    ALTER TABLE "vendors" ALTER COLUMN "legal_name" SET NOT NULL;
    ALTER TABLE "vendors" ALTER COLUMN "business_registration_number" SET NOT NULL;
  `)
}
