import { MigrateDownArgs, MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    WITH inserted_versions AS (
      INSERT INTO "public"."_portfolios_v" (
        "parent_id",
        "version_title",
        "version_slug",
        "version_summary",
        "version_description",
        "version_featured_image_id",
        "version_client_name",
        "version_industry",
        "version_related_case_study_id",
        "version_project_url",
        "version_completion_date",
        "version_status",
        "version_published_at",
        "version_featured",
        "version_display_order",
        "version_seo_title",
        "version_seo_description",
        "version_seo_focus_keyword",
        "version_updated_at",
        "version_created_at",
        "version__status",
        "created_at",
        "updated_at",
        "latest"
      )
      SELECT
        portfolio."id",
        portfolio."title",
        portfolio."slug",
        portfolio."summary",
        portfolio."description",
        portfolio."featured_image_id",
        portfolio."client_name",
        portfolio."industry",
        portfolio."related_case_study_id",
        portfolio."project_url",
        portfolio."completion_date",
        portfolio."status"::text::"public"."enum__portfolios_v_version_status",
        portfolio."published_at",
        portfolio."featured",
        portfolio."display_order",
        portfolio."seo_title",
        portfolio."seo_description",
        portfolio."seo_focus_keyword",
        portfolio."updated_at",
        portfolio."created_at",
        portfolio."_status"::text::"public"."enum__portfolios_v_version_status",
        portfolio."created_at",
        portfolio."updated_at",
        TRUE
      FROM "public"."portfolios" AS portfolio
      WHERE NOT EXISTS (
        SELECT 1
        FROM "public"."_portfolios_v" AS existing_version
        WHERE existing_version."parent_id" = portfolio."id"
          AND existing_version."latest" IS TRUE
      )
      RETURNING "id", "parent_id"
    )
    INSERT INTO "public"."_portfolios_v_rels" (
      "order",
      "parent_id",
      "path",
      "media_id",
      "services_id",
      "post_categories_id",
      "blog_post_tags_id"
    )
    SELECT
      portfolio_relation."order",
      inserted_version."id",
      portfolio_relation."path",
      portfolio_relation."media_id",
      portfolio_relation."services_id",
      portfolio_relation."post_categories_id",
      portfolio_relation."blog_post_tags_id"
    FROM inserted_versions AS inserted_version
    INNER JOIN "public"."portfolios_rels" AS portfolio_relation
      ON portfolio_relation."parent_id" = inserted_version."parent_id"
  `)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  throw new Error('Portfolio version backfill is intentionally irreversible to preserve version history.')
}
