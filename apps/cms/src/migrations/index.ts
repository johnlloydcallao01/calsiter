import * as migration_00000000_calsiter_empty_database_baseline from './00000000_calsiter_empty_database_baseline';
import * as migration_00000001_calsiter_record_legacy_migration_history from './00000001_calsiter_record_legacy_migration_history';
import * as migration_20250103_category_filtering_indexes from './20250103_category_filtering_indexes';
import * as migration_20251017_040757 from './20251017_040757';
import * as migration_20251017_042000 from './20251017_042000';
import * as migration_20251017_052855_product_management_tables from './20251017_052855_product_management_tables';
import * as migration_20251101_112210_merchant_products_added_by_optional from './20251101_112210_merchant_products_added_by_optional';
import * as migration_20251102_095049_replace_auto_assign_field from './20251102_095049_replace_auto_assign_field';
import * as migration_20251102_161143 from './20251102_161143';
import * as migration_20251108_065341 from './20251108_065341';
import * as migration_20251115_061448 from './20251115_061448';
import * as migration_20251115_130118 from './20251115_130118';
import * as migration_20251115_132619 from './20251115_132619';
import * as migration_20251118_120501_make_base_price_optional_for_grouped from './20251118_120501_make_base_price_optional_for_grouped';
import * as migration_20251119_141500_fix_product_fk_delete_behavior from './20251119_141500_fix_product_fk_delete_behavior';
import * as migration_20251119_200000_fix_product_delete_behavior_cascade from './20251119_200000_fix_product_delete_behavior_cascade';
import * as migration_20251120_120000_add_variation_id_to_variation_values from './20251120_120000_add_variation_id_to_variation_values';
import * as migration_20251120_171500_add_product_attribute_combo_to_prod_variations from './20251120_171500_add_product_attribute_combo_to_prod_variations';
import * as migration_20251120_173100_remove_variation_product_from_variation_values from './20251120_173100_remove_variation_product_from_variation_values';
import * as migration_20251120_174200_drop_attribute_id_from_variation_values from './20251120_174200_drop_attribute_id_from_variation_values';
import * as migration_20251121_180000_update_variations_and_merchant_products from './20251121_180000_update_variations_and_merchant_products';
import * as migration_20251121_193000_backfill_attribute_id_on_prod_variation_values from './20251121_193000_backfill_attribute_id_on_prod_variation_values';
import * as migration_20251121_204000_add_slug_to_products from './20251121_204000_add_slug_to_products';
import * as migration_20251121_214500_add_variation_name from './20251121_214500_add_variation_name';
import * as migration_20251121_220000_backfill_variation_sku from './20251121_220000_backfill_variation_sku';
import * as migration_20251121_222000_add_variation_image from './20251121_222000_add_variation_image';
import * as migration_20251121_230000_update_variation_sku_format from './20251121_230000_update_variation_sku_format';
import * as migration_20251121_231500_backfill_products_sku from './20251121_231500_backfill_products_sku';
import * as migration_20251121_233000_products_sku_trigger from './20251121_233000_products_sku_trigger';
import * as migration_20251121_235000_uppercase_products_sku from './20251121_235000_uppercase_products_sku';
import * as migration_20251122_090515_add_short_description_to_prod_variations from './20251122_090515_add_short_description_to_prod_variations';
import * as migration_20251123_023957_add_merchant_categories from './20251123_023957_add_merchant_categories';
import * as migration_20251124_021145 from './20251124_021145';
import * as migration_20251124_021940 from './20251124_021940';
import * as migration_20251124_120500_add_driver_role_and_drivers_table from './20251124_120500_add_driver_role_and_drivers_table';
import * as migration_20251126_070002 from './20251126_070002';
import * as migration_20251127_022816 from './20251127_022816';
import * as migration_20251202_remove_vendor_products_table from './20251202_remove_vendor_products_table';
import * as migration_20260116_084737 from './20260116_084737';
import * as migration_20260118_131627 from './20260118_131627';
import * as migration_20260118_132800_drop_wishlist_items from './20260118_132800_drop_wishlist_items';
import * as migration_20260118_142441 from './20260118_142441';
import * as migration_20260119_130104 from './20260119_130104';
import * as migration_20260120_152616_ordering_system from './20260120_152616_ordering_system';
import * as migration_20260120_155018_rename_rider_to_driver from './20260120_155018_rename_rider_to_driver';
import * as migration_20260122_000000_add_email_to_customers from './20260122_000000_add_email_to_customers';
import * as migration_20260122_010000_add_display_title_to_merchant_products from './20260122_010000_add_display_title_to_merchant_products';
import * as migration_20260123_050112_add_timezone_to_merchants from './20260123_050112_add_timezone_to_merchants';
import * as migration_20260125_093000_fix_handle_role_change_function from './20260125_093000_fix_handle_role_change_function';
import * as migration_20260125_160000_enforce_after_role_triggers from './20260125_160000_enforce_after_role_triggers';
import * as migration_20260125_170000_disable_user_events_logging from './20260125_170000_disable_user_events_logging';
import * as migration_20260125_180000_remove_create_role_record from './20260125_180000_remove_create_role_record';
import * as migration_20260128_000100_fix_users_role_triggers_cleanup from './20260128_000100_fix_users_role_triggers_cleanup';
import * as migration_20260301_134303_add_system_settings_maintenance_mode from './20260301_134303_add_system_settings_maintenance_mode';
import * as migration_20260309_fix_product_delete_constraints from './20260309_fix_product_delete_constraints';
import * as migration_20260309_fix_product_delete_constraints_part2 from './20260309_fix_product_delete_constraints_part2';
import * as migration_20260309_fix_product_delete_constraints_part3 from './20260309_fix_product_delete_constraints_part3';
import * as migration_20260329_062428 from './20260329_062428';
import * as migration_20260521_120000_variation_modifier_models from './20260521_120000_variation_modifier_models';
import * as migration_20260521_160000_variation_modifier_behavior_mode from './20260521_160000_variation_modifier_behavior_mode';
import * as migration_20260521_200000_merchant_modifier_overrides from './20260521_200000_merchant_modifier_overrides';
import * as migration_20260805_173628 from './20260805_173628';
import * as migration_20260809_162303 from './20260809_162303';
import * as migration_20260809_163543 from './20260809_163543';
import * as migration_20260809_164531 from './20260809_164531';
import * as migration_20260809_171401 from './20260809_171401';
import * as migration_20260809_172255 from './20260809_172255';
import * as migration_20260809_235411 from './20260809_235411';
import * as migration_20260809_add_user_notifications_seen_at from './20260809_add_user_notifications_seen_at';
import * as migration_20260824_120000_add_modifier_override_uniqueness from './20260824_120000_add_modifier_override_uniqueness';
import * as migration_20260831_081031 from './20260831_081031';
import * as migration_20260903_000000_normalize_store_hours from './20260903_000000_normalize_store_hours';
import * as migration_20260903_115731 from './20260903_115731';
import * as migration_20260918_041730 from './20260918_041730';
import * as migration_20260918_053029 from './20260918_053029';
import * as migration_20260918_102102 from './20260918_102102';
import * as migration_20260918_103301 from './20260918_103301';
import * as migration_20260918_105206 from './20260918_105206';
import * as migration_20260918_141028 from './20260918_141028';
import * as migration_20260918_143000_merchants_vendors_trgm from './20260918_143000_merchants_vendors_trgm';
import * as migration_20260918_144500_products_trgm from './20260918_144500_products_trgm';
import * as migration_20260918_150000_vendors_business_name_btree from './20260918_150000_vendors_business_name_btree';
import * as migration_20261030_000000_checkout_idempotency_and_notifications from './20261030_000000_checkout_idempotency_and_notifications';
import * as migration_20261030_082420_checkout_jobs_checkout from './20261030_082420_checkout_jobs_checkout';
import * as migration_20261030_082550_checkout_schema_snapshot from './20261030_082550_checkout_schema_snapshot';
import * as migration_20261104_191500_customer_home_spatial_index from './20261104_191500_customer_home_spatial_index';
import * as migration_20261108_103221 from './20261108_103221';
import * as migration_20261108_112800_add_priority_fee_payments from './20261108_112800_add_priority_fee_payments';
import * as migration_20261108_160000_delivery_fulfillment from './20261108_160000_delivery_fulfillment';
import * as migration_20261108_162952 from './20261108_162952';
import * as migration_20261108_165313 from './20261108_165313';
import * as migration_20261108_183221_add_product_approval_status from './20261108_183221_add_product_approval_status';
import * as migration_20261108_212500_reconcile_legacy_schema from './20261108_212500_reconcile_legacy_schema';
import * as migration_20261108_213500_clear_stale_dev_marker from './20261108_213500_clear_stale_dev_marker';
import * as migration_20261108_232603_add_merchant_vacation_mode from './20261108_232603_add_merchant_vacation_mode';
import * as migration_20261114_150000_lalamove_order_item_details from './20261114_150000_lalamove_order_item_details';
import * as migration_20261117_045000_add_paymongo_reconcile_delivery_payments from './20261117_045000_add_paymongo_reconcile_delivery_payments';
import * as migration_20261119_075207 from './20261119_075207';
import * as migration_20261119_210000_lalamove_submission_latch from './20261119_210000_lalamove_submission_latch';
import * as migration_20261124_143855 from './20261124_143855';
import * as migration_20261201_100909 from './20261201_100909';
import * as migration_20261202_081758 from './20261202_081758';
import * as migration_20261204_155800_optional_vendor_legal_registration_fields from './20261204_155800_optional_vendor_legal_registration_fields';
import * as migration_20261205_153000_product_tags_has_many_relationship from './20261205_153000_product_tags_has_many_relationship';
import * as migration_20261208_143520_reconcile_jobs_log_and_prod_tags from './20261208_143520_reconcile_jobs_log_and_prod_tags';
import * as migration_20261211_120000_resync_jobs_log_and_retire_prod_tags_junction from './20261211_120000_resync_jobs_log_and_retire_prod_tags_junction';
import * as migration_20261223_122004 from './20261223_122004';
import * as migration_20261223_123645_post_tags from './20261223_123645_post_tags';
import * as migration_20261223_124330_add_post_category_icon from './20261223_124330_add_post_category_icon';
import * as migration_20261224_103701 from './20261224_103701';
import * as migration_20261224_112402 from './20261224_112402';
import * as migration_20261224_115410 from './20261224_115410';
import * as migration_20261224_122359 from './20261224_122359';
import * as migration_20261226_112429_add_portfolios from './20261226_112429_add_portfolios';
import * as migration_20261226_120000_public_notification_global_state from './20261226_120000_public_notification_global_state';
import * as migration_20261226_121500_public_notification_seen_at from './20261226_121500_public_notification_seen_at';
import * as migration_20261226_130149_add_tools from './20261226_130149_add_tools';
import * as migration_20261226_173000_public_notification_published_default from './20261226_173000_public_notification_published_default';
import * as migration_20261226_public_notifications from './20261226_public_notifications';
import * as migration_20261228_001328 from './20261228_001328';
import * as migration_20261228_063403 from './20261228_063403';
import * as migration_20261228_071918 from './20261228_071918';
import * as migration_20261228_073012 from './20261228_073012';
import * as migration_20261228_081255 from './20261228_081255';
import * as migration_20261228_085600_portfolio_admin_versions from './20261228_085600_portfolio_admin_versions';
import * as migration_20261228_090500_backfill_missing_latest_versions from './20261228_090500_backfill_missing_latest_versions';
import * as migration_20261228_093200_assign_service_taxonomy from './20261228_093200_assign_service_taxonomy';
import * as migration_20261228_094500_assign_portfolio_taxonomy from './20261228_094500_assign_portfolio_taxonomy';
import * as migration_20261228_103200_assign_case_study_taxonomy from './20261228_103200_assign_case_study_taxonomy';
import * as migration_20261228_105000_assign_tool_taxonomy from './20261228_105000_assign_tool_taxonomy';
import * as migration_20261228_110500_publish_all_tools from './20261228_110500_publish_all_tools';
import * as migration_20261228_111000_assign_testimonial_taxonomy from './20261228_111000_assign_testimonial_taxonomy';
import * as migration_20261229_130148 from './20261229_130148';
import * as migration_20261230_104900_add_member_role from './20261230_104900_add_member_role';
import * as migration_20261230_111900_add_post_comments from './20261230_111900_add_post_comments';
import * as migration_20261230_154000_generalize_post_comments from './20261230_154000_generalize_post_comments';
import * as migration_20261231_020755 from './20261231_020755';

export const migrations = [
  {
    up: migration_00000000_calsiter_empty_database_baseline.up,
    down: migration_00000000_calsiter_empty_database_baseline.down,
    name: '00000000_calsiter_empty_database_baseline',
  },
  {
    up: migration_00000001_calsiter_record_legacy_migration_history.up,
    down: migration_00000001_calsiter_record_legacy_migration_history.down,
    name: '00000001_calsiter_record_legacy_migration_history',
  },
  {
    up: migration_20250103_category_filtering_indexes.up,
    down: migration_20250103_category_filtering_indexes.down,
    name: '20250103_category_filtering_indexes',
  },
  {
    up: migration_20251017_040757.up,
    down: migration_20251017_040757.down,
    name: '20251017_040757',
  },
  {
    up: migration_20251017_042000.up,
    down: migration_20251017_042000.down,
    name: '20251017_042000',
  },
  {
    up: migration_20251017_052855_product_management_tables.up,
    down: migration_20251017_052855_product_management_tables.down,
    name: '20251017_052855_product_management_tables',
  },
  {
    up: migration_20251101_112210_merchant_products_added_by_optional.up,
    down: migration_20251101_112210_merchant_products_added_by_optional.down,
    name: '20251101_112210_merchant_products_added_by_optional',
  },
  {
    up: migration_20251102_095049_replace_auto_assign_field.up,
    down: migration_20251102_095049_replace_auto_assign_field.down,
    name: '20251102_095049_replace_auto_assign_field',
  },
  {
    up: migration_20251102_161143.up,
    down: migration_20251102_161143.down,
    name: '20251102_161143',
  },
  {
    up: migration_20251108_065341.up,
    down: migration_20251108_065341.down,
    name: '20251108_065341',
  },
  {
    up: migration_20251115_061448.up,
    down: migration_20251115_061448.down,
    name: '20251115_061448',
  },
  {
    up: migration_20251115_130118.up,
    down: migration_20251115_130118.down,
    name: '20251115_130118',
  },
  {
    up: migration_20251115_132619.up,
    down: migration_20251115_132619.down,
    name: '20251115_132619',
  },
  {
    up: migration_20251118_120501_make_base_price_optional_for_grouped.up,
    down: migration_20251118_120501_make_base_price_optional_for_grouped.down,
    name: '20251118_120501_make_base_price_optional_for_grouped',
  },
  {
    up: migration_20251119_141500_fix_product_fk_delete_behavior.up,
    down: migration_20251119_141500_fix_product_fk_delete_behavior.down,
    name: '20251119_141500_fix_product_fk_delete_behavior',
  },
  {
    up: migration_20251119_200000_fix_product_delete_behavior_cascade.up,
    down: migration_20251119_200000_fix_product_delete_behavior_cascade.down,
    name: '20251119_200000_fix_product_delete_behavior_cascade',
  },
  {
    up: migration_20251120_120000_add_variation_id_to_variation_values.up,
    down: migration_20251120_120000_add_variation_id_to_variation_values.down,
    name: '20251120_120000_add_variation_id_to_variation_values',
  },
  {
    up: migration_20251120_171500_add_product_attribute_combo_to_prod_variations.up,
    down: migration_20251120_171500_add_product_attribute_combo_to_prod_variations.down,
    name: '20251120_171500_add_product_attribute_combo_to_prod_variations',
  },
  {
    up: migration_20251120_173100_remove_variation_product_from_variation_values.up,
    down: migration_20251120_173100_remove_variation_product_from_variation_values.down,
    name: '20251120_173100_remove_variation_product_from_variation_values',
  },
  {
    up: migration_20251120_174200_drop_attribute_id_from_variation_values.up,
    down: migration_20251120_174200_drop_attribute_id_from_variation_values.down,
    name: '20251120_174200_drop_attribute_id_from_variation_values',
  },
  {
    up: migration_20251121_180000_update_variations_and_merchant_products.up,
    down: migration_20251121_180000_update_variations_and_merchant_products.down,
    name: '20251121_180000_update_variations_and_merchant_products',
  },
  {
    up: migration_20251121_193000_backfill_attribute_id_on_prod_variation_values.up,
    down: migration_20251121_193000_backfill_attribute_id_on_prod_variation_values.down,
    name: '20251121_193000_backfill_attribute_id_on_prod_variation_values',
  },
  {
    up: migration_20251121_204000_add_slug_to_products.up,
    down: migration_20251121_204000_add_slug_to_products.down,
    name: '20251121_204000_add_slug_to_products',
  },
  {
    up: migration_20251121_214500_add_variation_name.up,
    down: migration_20251121_214500_add_variation_name.down,
    name: '20251121_214500_add_variation_name',
  },
  {
    up: migration_20251121_220000_backfill_variation_sku.up,
    down: migration_20251121_220000_backfill_variation_sku.down,
    name: '20251121_220000_backfill_variation_sku',
  },
  {
    up: migration_20251121_222000_add_variation_image.up,
    down: migration_20251121_222000_add_variation_image.down,
    name: '20251121_222000_add_variation_image',
  },
  {
    up: migration_20251121_230000_update_variation_sku_format.up,
    down: migration_20251121_230000_update_variation_sku_format.down,
    name: '20251121_230000_update_variation_sku_format',
  },
  {
    up: migration_20251121_231500_backfill_products_sku.up,
    down: migration_20251121_231500_backfill_products_sku.down,
    name: '20251121_231500_backfill_products_sku',
  },
  {
    up: migration_20251121_233000_products_sku_trigger.up,
    down: migration_20251121_233000_products_sku_trigger.down,
    name: '20251121_233000_products_sku_trigger',
  },
  {
    up: migration_20251121_235000_uppercase_products_sku.up,
    down: migration_20251121_235000_uppercase_products_sku.down,
    name: '20251121_235000_uppercase_products_sku',
  },
  {
    up: migration_20251122_090515_add_short_description_to_prod_variations.up,
    down: migration_20251122_090515_add_short_description_to_prod_variations.down,
    name: '20251122_090515_add_short_description_to_prod_variations',
  },
  {
    up: migration_20251123_023957_add_merchant_categories.up,
    down: migration_20251123_023957_add_merchant_categories.down,
    name: '20251123_023957_add_merchant_categories',
  },
  {
    up: migration_20251124_021145.up,
    down: migration_20251124_021145.down,
    name: '20251124_021145',
  },
  {
    up: migration_20251124_021940.up,
    down: migration_20251124_021940.down,
    name: '20251124_021940',
  },
  {
    up: migration_20251124_120500_add_driver_role_and_drivers_table.up,
    down: migration_20251124_120500_add_driver_role_and_drivers_table.down,
    name: '20251124_120500_add_driver_role_and_drivers_table',
  },
  {
    up: migration_20251126_070002.up,
    down: migration_20251126_070002.down,
    name: '20251126_070002',
  },
  {
    up: migration_20251127_022816.up,
    down: migration_20251127_022816.down,
    name: '20251127_022816',
  },
  {
    up: migration_20251202_remove_vendor_products_table.up,
    down: migration_20251202_remove_vendor_products_table.down,
    name: '20251202_remove_vendor_products_table',
  },
  {
    up: migration_20260116_084737.up,
    down: migration_20260116_084737.down,
    name: '20260116_084737',
  },
  {
    up: migration_20260118_131627.up,
    down: migration_20260118_131627.down,
    name: '20260118_131627',
  },
  {
    up: migration_20260118_132800_drop_wishlist_items.up,
    down: migration_20260118_132800_drop_wishlist_items.down,
    name: '20260118_132800_drop_wishlist_items',
  },
  {
    up: migration_20260118_142441.up,
    down: migration_20260118_142441.down,
    name: '20260118_142441',
  },
  {
    up: migration_20260119_130104.up,
    down: migration_20260119_130104.down,
    name: '20260119_130104',
  },
  {
    up: migration_20260120_152616_ordering_system.up,
    down: migration_20260120_152616_ordering_system.down,
    name: '20260120_152616_ordering_system',
  },
  {
    up: migration_20260120_155018_rename_rider_to_driver.up,
    down: migration_20260120_155018_rename_rider_to_driver.down,
    name: '20260120_155018_rename_rider_to_driver',
  },
  {
    up: migration_20260122_000000_add_email_to_customers.up,
    down: migration_20260122_000000_add_email_to_customers.down,
    name: '20260122_000000_add_email_to_customers',
  },
  {
    up: migration_20260122_010000_add_display_title_to_merchant_products.up,
    down: migration_20260122_010000_add_display_title_to_merchant_products.down,
    name: '20260122_010000_add_display_title_to_merchant_products',
  },
  {
    up: migration_20260123_050112_add_timezone_to_merchants.up,
    down: migration_20260123_050112_add_timezone_to_merchants.down,
    name: '20260123_050112_add_timezone_to_merchants',
  },
  {
    up: migration_20260125_093000_fix_handle_role_change_function.up,
    down: migration_20260125_093000_fix_handle_role_change_function.down,
    name: '20260125_093000_fix_handle_role_change_function',
  },
  {
    up: migration_20260125_160000_enforce_after_role_triggers.up,
    down: migration_20260125_160000_enforce_after_role_triggers.down,
    name: '20260125_160000_enforce_after_role_triggers',
  },
  {
    up: migration_20260125_170000_disable_user_events_logging.up,
    down: migration_20260125_170000_disable_user_events_logging.down,
    name: '20260125_170000_disable_user_events_logging',
  },
  {
    up: migration_20260125_180000_remove_create_role_record.up,
    down: migration_20260125_180000_remove_create_role_record.down,
    name: '20260125_180000_remove_create_role_record',
  },
  {
    up: migration_20260128_000100_fix_users_role_triggers_cleanup.up,
    down: migration_20260128_000100_fix_users_role_triggers_cleanup.down,
    name: '20260128_000100_fix_users_role_triggers_cleanup',
  },
  {
    up: migration_20260301_134303_add_system_settings_maintenance_mode.up,
    down: migration_20260301_134303_add_system_settings_maintenance_mode.down,
    name: '20260301_134303_add_system_settings_maintenance_mode',
  },
  {
    up: migration_20260309_fix_product_delete_constraints.up,
    down: migration_20260309_fix_product_delete_constraints.down,
    name: '20260309_fix_product_delete_constraints',
  },
  {
    up: migration_20260309_fix_product_delete_constraints_part2.up,
    down: migration_20260309_fix_product_delete_constraints_part2.down,
    name: '20260309_fix_product_delete_constraints_part2',
  },
  {
    up: migration_20260309_fix_product_delete_constraints_part3.up,
    down: migration_20260309_fix_product_delete_constraints_part3.down,
    name: '20260309_fix_product_delete_constraints_part3',
  },
  {
    up: migration_20260329_062428.up,
    down: migration_20260329_062428.down,
    name: '20260329_062428',
  },
  {
    up: migration_20260521_120000_variation_modifier_models.up,
    down: migration_20260521_120000_variation_modifier_models.down,
    name: '20260521_120000_variation_modifier_models',
  },
  {
    up: migration_20260521_160000_variation_modifier_behavior_mode.up,
    down: migration_20260521_160000_variation_modifier_behavior_mode.down,
    name: '20260521_160000_variation_modifier_behavior_mode',
  },
  {
    up: migration_20260521_200000_merchant_modifier_overrides.up,
    down: migration_20260521_200000_merchant_modifier_overrides.down,
    name: '20260521_200000_merchant_modifier_overrides',
  },
  {
    up: migration_20260805_173628.up,
    down: migration_20260805_173628.down,
    name: '20260805_173628',
  },
  {
    up: migration_20260809_162303.up,
    down: migration_20260809_162303.down,
    name: '20260809_162303',
  },
  {
    up: migration_20260809_163543.up,
    down: migration_20260809_163543.down,
    name: '20260809_163543',
  },
  {
    up: migration_20260809_164531.up,
    down: migration_20260809_164531.down,
    name: '20260809_164531',
  },
  {
    up: migration_20260809_171401.up,
    down: migration_20260809_171401.down,
    name: '20260809_171401',
  },
  {
    up: migration_20260809_172255.up,
    down: migration_20260809_172255.down,
    name: '20260809_172255',
  },
  {
    up: migration_20260809_235411.up,
    down: migration_20260809_235411.down,
    name: '20260809_235411',
  },
  {
    up: migration_20260809_add_user_notifications_seen_at.up,
    down: migration_20260809_add_user_notifications_seen_at.down,
    name: '20260809_add_user_notifications_seen_at',
  },
  {
    up: migration_20260824_120000_add_modifier_override_uniqueness.up,
    down: migration_20260824_120000_add_modifier_override_uniqueness.down,
    name: '20260824_120000_add_modifier_override_uniqueness',
  },
  {
    up: migration_20260831_081031.up,
    down: migration_20260831_081031.down,
    name: '20260831_081031',
  },
  {
    up: migration_20260903_000000_normalize_store_hours.up,
    down: migration_20260903_000000_normalize_store_hours.down,
    name: '20260903_000000_normalize_store_hours',
  },
  {
    up: migration_20260903_115731.up,
    down: migration_20260903_115731.down,
    name: '20260903_115731',
  },
  {
    up: migration_20260918_041730.up,
    down: migration_20260918_041730.down,
    name: '20260918_041730',
  },
  {
    up: migration_20260918_053029.up,
    down: migration_20260918_053029.down,
    name: '20260918_053029',
  },
  {
    up: migration_20260918_102102.up,
    down: migration_20260918_102102.down,
    name: '20260918_102102',
  },
  {
    up: migration_20260918_103301.up,
    down: migration_20260918_103301.down,
    name: '20260918_103301',
  },
  {
    up: migration_20260918_105206.up,
    down: migration_20260918_105206.down,
    name: '20260918_105206',
  },
  {
    up: migration_20260918_141028.up,
    down: migration_20260918_141028.down,
    name: '20260918_141028',
  },
  {
    up: migration_20260918_143000_merchants_vendors_trgm.up,
    down: migration_20260918_143000_merchants_vendors_trgm.down,
    name: '20260918_143000_merchants_vendors_trgm',
  },
  {
    up: migration_20260918_144500_products_trgm.up,
    down: migration_20260918_144500_products_trgm.down,
    name: '20260918_144500_products_trgm',
  },
  {
    up: migration_20260918_150000_vendors_business_name_btree.up,
    down: migration_20260918_150000_vendors_business_name_btree.down,
    name: '20260918_150000_vendors_business_name_btree',
  },
  {
    up: migration_20261030_000000_checkout_idempotency_and_notifications.up,
    down: migration_20261030_000000_checkout_idempotency_and_notifications.down,
    name: '20261030_000000_checkout_idempotency_and_notifications',
  },
  {
    up: migration_20261030_082420_checkout_jobs_checkout.up,
    down: migration_20261030_082420_checkout_jobs_checkout.down,
    name: '20261030_082420_checkout_jobs_checkout',
  },
  {
    up: migration_20261030_082550_checkout_schema_snapshot.up,
    down: migration_20261030_082550_checkout_schema_snapshot.down,
    name: '20261030_082550_checkout_schema_snapshot',
  },
  {
    up: migration_20261104_191500_customer_home_spatial_index.up,
    down: migration_20261104_191500_customer_home_spatial_index.down,
    name: '20261104_191500_customer_home_spatial_index',
  },
  {
    up: migration_20261108_103221.up,
    down: migration_20261108_103221.down,
    name: '20261108_103221',
  },
  {
    up: migration_20261108_112800_add_priority_fee_payments.up,
    down: migration_20261108_112800_add_priority_fee_payments.down,
    name: '20261108_112800_add_priority_fee_payments',
  },
  {
    up: migration_20261108_160000_delivery_fulfillment.up,
    down: migration_20261108_160000_delivery_fulfillment.down,
    name: '20261108_160000_delivery_fulfillment',
  },
  {
    up: migration_20261108_162952.up,
    down: migration_20261108_162952.down,
    name: '20261108_162952',
  },
  {
    up: migration_20261108_165313.up,
    down: migration_20261108_165313.down,
    name: '20261108_165313',
  },
  {
    up: migration_20261108_183221_add_product_approval_status.up,
    down: migration_20261108_183221_add_product_approval_status.down,
    name: '20261108_183221_add_product_approval_status',
  },
  {
    up: migration_20261108_212500_reconcile_legacy_schema.up,
    down: migration_20261108_212500_reconcile_legacy_schema.down,
    name: '20261108_212500_reconcile_legacy_schema',
  },
  {
    up: migration_20261108_213500_clear_stale_dev_marker.up,
    down: migration_20261108_213500_clear_stale_dev_marker.down,
    name: '20261108_213500_clear_stale_dev_marker',
  },
  {
    up: migration_20261108_232603_add_merchant_vacation_mode.up,
    down: migration_20261108_232603_add_merchant_vacation_mode.down,
    name: '20261108_232603_add_merchant_vacation_mode',
  },
  {
    up: migration_20261114_150000_lalamove_order_item_details.up,
    down: migration_20261114_150000_lalamove_order_item_details.down,
    name: '20261114_150000_lalamove_order_item_details',
  },
  {
    up: migration_20261117_045000_add_paymongo_reconcile_delivery_payments.up,
    down: migration_20261117_045000_add_paymongo_reconcile_delivery_payments.down,
    name: '20261117_045000_add_paymongo_reconcile_delivery_payments',
  },
  {
    up: migration_20261119_075207.up,
    down: migration_20261119_075207.down,
    name: '20261119_075207',
  },
  {
    up: migration_20261119_210000_lalamove_submission_latch.up,
    down: migration_20261119_210000_lalamove_submission_latch.down,
    name: '20261119_210000_lalamove_submission_latch',
  },
  {
    up: migration_20261124_143855.up,
    down: migration_20261124_143855.down,
    name: '20261124_143855',
  },
  {
    up: migration_20261201_100909.up,
    down: migration_20261201_100909.down,
    name: '20261201_100909',
  },
  {
    up: migration_20261202_081758.up,
    down: migration_20261202_081758.down,
    name: '20261202_081758',
  },
  {
    up: migration_20261204_155800_optional_vendor_legal_registration_fields.up,
    down: migration_20261204_155800_optional_vendor_legal_registration_fields.down,
    name: '20261204_155800_optional_vendor_legal_registration_fields',
  },
  {
    up: migration_20261205_153000_product_tags_has_many_relationship.up,
    down: migration_20261205_153000_product_tags_has_many_relationship.down,
    name: '20261205_153000_product_tags_has_many_relationship',
  },
  {
    up: migration_20261208_143520_reconcile_jobs_log_and_prod_tags.up,
    down: migration_20261208_143520_reconcile_jobs_log_and_prod_tags.down,
    name: '20261208_143520_reconcile_jobs_log_and_prod_tags',
  },
  {
    up: migration_20261211_120000_resync_jobs_log_and_retire_prod_tags_junction.up,
    down: migration_20261211_120000_resync_jobs_log_and_retire_prod_tags_junction.down,
    name: '20261211_120000_resync_jobs_log_and_retire_prod_tags_junction',
  },
  {
    up: migration_20261223_122004.up,
    down: migration_20261223_122004.down,
    name: '20261223_122004',
  },
  {
    up: migration_20261223_123645_post_tags.up,
    down: migration_20261223_123645_post_tags.down,
    name: '20261223_123645_post_tags',
  },
  {
    up: migration_20261223_124330_add_post_category_icon.up,
    down: migration_20261223_124330_add_post_category_icon.down,
    name: '20261223_124330_add_post_category_icon',
  },
  {
    up: migration_20261224_103701.up,
    down: migration_20261224_103701.down,
    name: '20261224_103701',
  },
  {
    up: migration_20261224_112402.up,
    down: migration_20261224_112402.down,
    name: '20261224_112402',
  },
  {
    up: migration_20261224_115410.up,
    down: migration_20261224_115410.down,
    name: '20261224_115410',
  },
  {
    up: migration_20261224_122359.up,
    down: migration_20261224_122359.down,
    name: '20261224_122359',
  },
  {
    up: migration_20261226_112429_add_portfolios.up,
    down: migration_20261226_112429_add_portfolios.down,
    name: '20261226_112429_add_portfolios',
  },
  {
    up: migration_20261226_120000_public_notification_global_state.up,
    down: migration_20261226_120000_public_notification_global_state.down,
    name: '20261226_120000_public_notification_global_state',
  },
  {
    up: migration_20261226_121500_public_notification_seen_at.up,
    down: migration_20261226_121500_public_notification_seen_at.down,
    name: '20261226_121500_public_notification_seen_at',
  },
  {
    up: migration_20261226_130149_add_tools.up,
    down: migration_20261226_130149_add_tools.down,
    name: '20261226_130149_add_tools',
  },
  {
    up: migration_20261226_173000_public_notification_published_default.up,
    down: migration_20261226_173000_public_notification_published_default.down,
    name: '20261226_173000_public_notification_published_default',
  },
  {
    up: migration_20261226_public_notifications.up,
    down: migration_20261226_public_notifications.down,
    name: '20261226_public_notifications',
  },
  {
    up: migration_20261228_001328.up,
    down: migration_20261228_001328.down,
    name: '20261228_001328',
  },
  {
    up: migration_20261228_063403.up,
    down: migration_20261228_063403.down,
    name: '20261228_063403',
  },
  {
    up: migration_20261228_071918.up,
    down: migration_20261228_071918.down,
    name: '20261228_071918',
  },
  {
    up: migration_20261228_073012.up,
    down: migration_20261228_073012.down,
    name: '20261228_073012',
  },
  {
    up: migration_20261228_081255.up,
    down: migration_20261228_081255.down,
    name: '20261228_081255',
  },
  {
    up: migration_20261228_085600_portfolio_admin_versions.up,
    down: migration_20261228_085600_portfolio_admin_versions.down,
    name: '20261228_085600_portfolio_admin_versions',
  },
  {
    up: migration_20261228_090500_backfill_missing_latest_versions.up,
    down: migration_20261228_090500_backfill_missing_latest_versions.down,
    name: '20261228_090500_backfill_missing_latest_versions',
  },
  {
    up: migration_20261228_093200_assign_service_taxonomy.up,
    down: migration_20261228_093200_assign_service_taxonomy.down,
    name: '20261228_093200_assign_service_taxonomy',
  },
  {
    up: migration_20261228_094500_assign_portfolio_taxonomy.up,
    down: migration_20261228_094500_assign_portfolio_taxonomy.down,
    name: '20261228_094500_assign_portfolio_taxonomy',
  },
  {
    up: migration_20261228_103200_assign_case_study_taxonomy.up,
    down: migration_20261228_103200_assign_case_study_taxonomy.down,
    name: '20261228_103200_assign_case_study_taxonomy',
  },
  {
    up: migration_20261228_105000_assign_tool_taxonomy.up,
    down: migration_20261228_105000_assign_tool_taxonomy.down,
    name: '20261228_105000_assign_tool_taxonomy',
  },
  {
    up: migration_20261228_110500_publish_all_tools.up,
    down: migration_20261228_110500_publish_all_tools.down,
    name: '20261228_110500_publish_all_tools',
  },
  {
    up: migration_20261228_111000_assign_testimonial_taxonomy.up,
    down: migration_20261228_111000_assign_testimonial_taxonomy.down,
    name: '20261228_111000_assign_testimonial_taxonomy',
  },
  {
    up: migration_20261229_130148.up,
    down: migration_20261229_130148.down,
    name: '20261229_130148',
  },
  {
    up: migration_20261230_104900_add_member_role.up,
    down: migration_20261230_104900_add_member_role.down,
    name: '20261230_104900_add_member_role',
  },
  {
    up: migration_20261230_111900_add_post_comments.up,
    down: migration_20261230_111900_add_post_comments.down,
    name: '20261230_111900_add_post_comments',
  },
  {
    up: migration_20261230_154000_generalize_post_comments.up,
    down: migration_20261230_154000_generalize_post_comments.down,
    name: '20261230_154000_generalize_post_comments',
  },
  {
    up: migration_20261231_020755.up,
    down: migration_20261231_020755.down,
    name: '20261231_020755'
  },
];
