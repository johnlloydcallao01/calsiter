import { MigrateUpArgs, sql } from '@payloadcms/db-postgres'

const historicalMigrationNames = [
  '20250103_category_filtering_indexes',
  '20251017_040757',
  '20251017_042000',
  '20251017_052855_product_management_tables',
  '20251101_112210_merchant_products_added_by_optional',
  '20251102_095049_replace_auto_assign_field',
  '20251102_161143',
  '20251108_065341',
  '20251115_061448',
  '20251115_130118',
  '20251115_132619',
  '20251118_120501_make_base_price_optional_for_grouped',
  '20251119_141500_fix_product_fk_delete_behavior',
  '20251119_200000_fix_product_delete_behavior_cascade',
  '20251120_120000_add_variation_id_to_variation_values',
  '20251120_171500_add_product_attribute_combo_to_prod_variations',
  '20251120_173100_remove_variation_product_from_variation_values',
  '20251120_174200_drop_attribute_id_from_variation_values',
  '20251121_180000_update_variations_and_merchant_products',
  '20251121_193000_backfill_attribute_id_on_prod_variation_values',
  '20251121_204000_add_slug_to_products',
  '20251121_214500_add_variation_name',
  '20251121_220000_backfill_variation_sku',
  '20251121_222000_add_variation_image',
  '20251121_230000_update_variation_sku_format',
  '20251121_231500_backfill_products_sku',
  '20251121_233000_products_sku_trigger',
  '20251121_235000_uppercase_products_sku',
  '20251122_090515_add_short_description_to_prod_variations',
  '20251123_023957_add_merchant_categories',
  '20251124_021145',
  '20251124_021940',
  '20251124_120500_add_driver_role_and_drivers_table',
  '20251126_070002',
  '20251127_022816',
  '20251202_remove_vendor_products_table',
  '20260116_084737',
  '20260118_131627',
  '20260118_132800_drop_wishlist_items',
  '20260118_142441',
  '20260119_130104',
  '20260120_152616_ordering_system',
  '20260120_155018_rename_rider_to_driver',
  '20260122_000000_add_email_to_customers',
  '20260122_010000_add_display_title_to_merchant_products',
  '20260123_050112_add_timezone_to_merchants',
  '20260125_093000_fix_handle_role_change_function',
  '20260125_160000_enforce_after_role_triggers',
  '20260125_170000_disable_user_events_logging',
  '20260125_180000_remove_create_role_record',
  '20260128_000100_fix_users_role_triggers_cleanup',
  '20260301_134303_add_system_settings_maintenance_mode',
  '20260309_fix_product_delete_constraints',
  '20260309_fix_product_delete_constraints_part2',
  '20260309_fix_product_delete_constraints_part3',
  '20260329_062428',
  '20260521_120000_variation_modifier_models',
  '20260521_160000_variation_modifier_behavior_mode',
  '20260521_200000_merchant_modifier_overrides',
  '20260805_173628',
  '20260809_162303',
  '20260809_163543',
  '20260809_164531',
  '20260809_171401',
  '20260809_172255',
  '20260809_235411',
  '20260809_add_user_notifications_seen_at',
  '20260824_120000_add_modifier_override_uniqueness',
  '20260831_081031',
  '20260903_000000_normalize_store_hours',
  '20260903_115731',
  '20260918_041730',
  '20260918_053029',
  '20260918_102102',
  '20260918_103301',
  '20260918_105206',
  '20260918_141028',
  '20260918_143000_merchants_vendors_trgm',
  '20260918_144500_products_trgm',
  '20260918_150000_vendors_business_name_btree',
  '20261030_000000_checkout_idempotency_and_notifications',
  '20261030_082420_checkout_jobs_checkout',
  '20261030_082550_checkout_schema_snapshot',
  '20261104_191500_customer_home_spatial_index',
  '20261108_103221',
  '20261108_112800_add_priority_fee_payments',
  '20261108_160000_delivery_fulfillment',
  '20261108_162952',
  '20261108_165313',
  '20261108_183221_add_product_approval_status',
  '20261108_212500_reconcile_legacy_schema',
  '20261108_213500_clear_stale_dev_marker',
  '20261108_232603_add_merchant_vacation_mode',
  '20261114_150000_lalamove_order_item_details',
  '20261117_045000_add_paymongo_reconcile_delivery_payments',
  '20261119_075207',
  '20261119_210000_lalamove_submission_latch',
  '20261124_143855',
  '20261201_100909',
  '20261202_081758',
  '20261204_155800_optional_vendor_legal_registration_fields',
  '20261205_153000_product_tags_has_many_relationship',
  '20261208_143520_reconcile_jobs_log_and_prod_tags',
  '20261211_120000_resync_jobs_log_and_retire_prod_tags_junction',
] as const

export async function up({ db }: MigrateUpArgs): Promise<void> {
  const marker = await db.execute(sql`
    SELECT to_regclass('public.calsiter_schema_bootstrap') IS NOT NULL AS active
  `)

  if (marker.rows[0]?.active !== true) {
    return
  }

  const rows = sql.join(
    historicalMigrationNames.map((name) => sql`(${name})`),
    sql`, `,
  )

  await db.execute(sql`
    INSERT INTO "payload_migrations" ("name", "batch")
    SELECT historical.name, 1
    FROM (VALUES ${rows}) AS historical(name)
    WHERE NOT EXISTS (
      SELECT 1
      FROM "payload_migrations" existing
      WHERE existing."name" = historical.name
    )
  `)
}

export async function down(): Promise<void> {
  throw new Error('Legacy migration history recorded by the bootstrap cannot be rolled back safely.')
}
