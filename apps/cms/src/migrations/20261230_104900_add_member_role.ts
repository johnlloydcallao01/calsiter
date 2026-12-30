import { MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TYPE "public"."enum_users_role" ADD VALUE IF NOT EXISTS 'member';
  `)
}

export async function down(): Promise<void> {
  // PostgreSQL enum values cannot be removed safely without recreating the type.
}
