import { MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  const schemaState = await db.execute(sql`
    SELECT
      to_regclass('public.users') IS NOT NULL AS users_exists,
      (
        EXISTS (
          SELECT 1
          FROM pg_catalog.pg_class c
          JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
          WHERE n.nspname = 'public'
            AND c.relkind IN ('r', 'p', 'S')
        )
        OR EXISTS (
          SELECT 1
          FROM pg_catalog.pg_type t
          JOIN pg_catalog.pg_namespace n ON n.oid = t.typnamespace
          WHERE n.nspname = 'public'
            AND t.typtype = 'e'
        )
      ) AS has_public_schema_objects
  `)
  const state = schemaState.rows[0]

  if (state?.users_exists === true) {
    return
  }
  if (state?.has_public_schema_objects === true) {
    throw new Error(
      'Cannot bootstrap the CMS schema because the public schema is not empty and has no users table.',
    )
  }

  await db.execute(sql`
   CREATE TYPE "public"."enum_users_gender" AS ENUM('male', 'female', 'other', 'prefer_not_to_say');
  CREATE TYPE "public"."enum_users_civil_status" AS ENUM('single', 'married', 'divorced', 'widowed', 'separated');
  CREATE TYPE "public"."enum_users_role" AS ENUM('admin', 'customer', 'service', 'vendor');
  CREATE TYPE "public"."enum_customers_current_level" AS ENUM('beginner', 'intermediate', 'advanced');
  CREATE TYPE "public"."enum_admins_admin_level" AS ENUM('system', 'department', 'content');
  CREATE TYPE "public"."enum_user_events_event_type" AS ENUM('USER_CREATED', 'ROLE_CHANGED', 'PROFILE_UPDATED', 'USER_DEACTIVATED', 'USER_REACTIVATED', 'LOGIN_SUCCESS', 'LOGIN_FAILED', 'PASSWORD_CHANGED');
  CREATE TYPE "public"."enum_recent_searches_scope" AS ENUM('restaurants', 'merchant_menu', 'global');
  CREATE TYPE "public"."enum_recent_searches_source" AS ENUM('web', 'mobile', 'unknown');
  CREATE TYPE "public"."enum_emergency_contacts_relationship" AS ENUM('parent', 'spouse', 'sibling', 'child', 'guardian', 'friend', 'relative', 'other');
  CREATE TYPE "public"."enum_addresses_geocoding_accuracy" AS ENUM('ROOFTOP', 'RANGE_INTERPOLATED', 'GEOMETRIC_CENTER', 'APPROXIMATE');
  CREATE TYPE "public"."enum_addresses_coordinate_source" AS ENUM('GPS', 'GOOGLE_GEOCODING', 'MANUAL', 'ESTIMATED');
  CREATE TYPE "public"."enum_addresses_verification_method" AS ENUM('GPS_CONFIRMED', 'DELIVERY_CONFIRMED', 'USER_CONFIRMED', 'UNVERIFIED');
  CREATE TYPE "public"."enum_addresses_address_type" AS ENUM('home', 'work', 'partner', 'billing', 'shipping', 'pickup');
  CREATE TYPE "public"."enum_posts_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__posts_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_notification_templates_default_channels" AS ENUM('in_app', 'email', 'push', 'sms');
  CREATE TYPE "public"."enum_notification_templates_domain" AS ENUM('order', 'account', 'system', 'marketing', 'custom');
  CREATE TYPE "public"."enum_notification_templates_severity" AS ENUM('info', 'warning', 'critical');
  CREATE TYPE "public"."enum_notification_events_domain" AS ENUM('order', 'account', 'system', 'marketing', 'custom');
  CREATE TYPE "public"."enum_notification_events_origin" AS ENUM('automatic', 'manual');
  CREATE TYPE "public"."enum_notification_events_priority" AS ENUM('info', 'warning', 'critical');
  CREATE TYPE "public"."enum_user_notifications_channel" AS ENUM('in_app', 'email', 'push', 'sms');
  CREATE TYPE "public"."enum_user_notifications_status" AS ENUM('unread', 'read', 'dismissed', 'hidden');
  CREATE TYPE "public"."enum_vendors_business_type" AS ENUM('restaurant', 'fast_food', 'grocery', 'pharmacy', 'convenience', 'bakery', 'coffee_shop', 'other');
  CREATE TYPE "public"."enum_vendors_verification_status" AS ENUM('pending', 'verified', 'rejected', 'suspended');
  CREATE TYPE "public"."enum_merchants_operational_status" AS ENUM('open', 'closed', 'busy', 'temp_closed', 'maintenance');
  CREATE TYPE "public"."enum_prod_categories_attributes_category_type" AS ENUM('food', 'beverages', 'desserts', 'snacks', 'groceries', 'pharmacy', 'personal_care', 'household', 'other');
  CREATE TYPE "public"."enum_prod_categories_attributes_age_restriction" AS ENUM('none', '18_plus', '21_plus');
  CREATE TYPE "public"."enum_products_product_type" AS ENUM('simple', 'variable', 'grouped');
  CREATE TYPE "public"."enum_products_approval_status" AS ENUM('pending', 'approved', 'disapproved');
  CREATE TYPE "public"."enum_products_catalog_visibility" AS ENUM('visible', 'catalog', 'search', 'hidden');
  CREATE TYPE "public"."enum_cart_items_status" AS ENUM('active', 'checked_out', 'ordered', 'abandoned', 'removed');
  CREATE TYPE "public"."enum_cart_items_product_size" AS ENUM('small', 'medium', 'large', 'extra_large');
  CREATE TYPE "public"."enum_orders_status" AS ENUM('pending', 'accepted', 'preparing', 'ready_for_pickup', 'delivered', 'cancelled');
  CREATE TYPE "public"."enum_orders_fulfillment_type" AS ENUM('pickup');
  CREATE TYPE "public"."enum_transactions_status" AS ENUM('pending', 'paid', 'failed', 'refunded');
  CREATE TYPE "public"."enum_refunds_provider" AS ENUM('paymongo', 'wallet', 'manual');
  CREATE TYPE "public"."enum_refunds_reason_code" AS ENUM('cancelled_order');
  CREATE TYPE "public"."enum_refunds_status" AS ENUM('processing', 'unknown', 'succeeded', 'failed');
  CREATE TYPE "public"."enum_wallet_topups_status" AS ENUM('pending', 'paid', 'failed');
  CREATE TYPE "public"."enum_wallet_ledger_entries_entry_type" AS ENUM('topup', 'order_payment', 'refund', 'adjustment');
  CREATE TYPE "public"."enum_wallet_ledger_entries_source_type" AS ENUM('wallet_topup', 'order', 'refund', 'admin_adjustment');
  CREATE TYPE "public"."enum_order_tracking_status" AS ENUM('pending', 'accepted', 'preparing', 'ready_for_pickup', 'delivered', 'cancelled');
  CREATE TYPE "public"."enum_order_discounts_type" AS ENUM('percentage', 'fixed');
  CREATE TYPE "public"."enum_order_discounts_funded_by" AS ENUM('platform', 'vendor', 'split');
  CREATE TYPE "public"."enum_order_discounts_source" AS ENUM('manual', 'coupon', 'auto_campaign');
  CREATE TYPE "public"."enum_coupons_allowed_payment_methods" AS ENUM('card', 'gcash', 'grab_pay', 'paymaya', 'billease', 'brankas', 'qrph');
  CREATE TYPE "public"."enum_coupons_time_windows_days" AS ENUM('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun');
  CREATE TYPE "public"."enum_coupons_status" AS ENUM('draft', 'scheduled', 'published', 'paused', 'archived');
  CREATE TYPE "public"."enum_coupons_discount_type" AS ENUM('percent', 'fixed_cart', 'fixed_product');
  CREATE TYPE "public"."enum_coupons_merchant_scope" AS ENUM('all_vendor_branches', 'selected_branches');
  CREATE TYPE "public"."enum_coupons_funded_by" AS ENUM('platform', 'vendor', 'split');
  CREATE TYPE "public"."enum_coupon_redemptions_funded_by" AS ENUM('platform', 'vendor', 'split');
  CREATE TYPE "public"."enum_coupon_redemptions_status" AS ENUM('held', 'applied', 'refunded', 'cancelled');
  CREATE TYPE "public"."enum_prod_attributes_type" AS ENUM('select', 'color', 'button', 'radio');
  CREATE TYPE "public"."enum_prod_variations_modifier_behavior_mode" AS ENUM('inherit_product', 'variation_specific', 'hybrid');
  CREATE TYPE "public"."enum_merchant_products_added_by" AS ENUM('vendor', 'merchant');
  CREATE TYPE "public"."enum_modifier_groups_selection_type" AS ENUM('single', 'multiple');
  CREATE TYPE "public"."enum_variation_modifier_groups_selection_type" AS ENUM('single', 'multiple');
  CREATE TYPE "public"."enum_variation_modifier_group_overrides_mode" AS ENUM('inherit', 'hide', 'override');
  CREATE TYPE "public"."enum_variation_modifier_group_overrides_selection_type_override" AS ENUM('single', 'multiple');
  CREATE TYPE "public"."enum_variation_modifier_group_overrides_required_behavior" AS ENUM('inherit', 'required', 'optional');
  CREATE TYPE "public"."enum_variation_modifier_option_overrides_mode" AS ENUM('inherit', 'hide', 'override');
  CREATE TYPE "public"."enum_variation_modifier_option_overrides_default_behavior" AS ENUM('inherit', 'default', 'not_default');
  CREATE TYPE "public"."enum_variation_modifier_option_overrides_availability_behavior" AS ENUM('inherit', 'available', 'unavailable');
  CREATE TYPE "public"."enum_merchant_modifier_group_override_mode" AS ENUM('inherit', 'hide', 'override');
  CREATE TYPE "public"."enum_merchant_modifier_selection_type" AS ENUM('single', 'multiple');
  CREATE TYPE "public"."enum_merchant_modifier_group_required_behavior" AS ENUM('inherit', 'required', 'optional');
  CREATE TYPE "public"."enum_merchant_modifier_option_override_mode" AS ENUM('inherit', 'hide', 'override');
  CREATE TYPE "public"."enum_merchant_modifier_option_default_behavior" AS ENUM('inherit', 'default', 'not_default');
  CREATE TYPE "public"."enum_merchant_modifier_option_availability_behavior" AS ENUM('inherit', 'available', 'unavailable');
  CREATE TYPE "public"."enum_merchant_variation_modifier_group_target_source" AS ENUM('product_base', 'variation_added');
  CREATE TYPE "public"."enum_merchant_variation_modifier_option_target_source" AS ENUM('product_base', 'variation_added');
  CREATE TYPE "public"."enum_prod_tags_tag_type" AS ENUM('general', 'dietary', 'cuisine', 'promotion', 'feature', 'allergen', 'spice_level', 'temperature', 'size_category');
  CREATE TYPE "public"."enum_recent_views_item_type" AS ENUM('merchant', 'merchant_product');
  CREATE TYPE "public"."enum_recent_views_source" AS ENUM('web', 'mobile', 'unknown');
  CREATE TYPE "public"."enum_wishlists_item_type" AS ENUM('merchant', 'merchantProduct');
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'payment-reconciliation', 'notification-fanout');
  CREATE TYPE "public"."enum_payload_jobs_log_state" AS ENUM('failed', 'succeeded');
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'payment-reconciliation', 'notification-fanout');
  CREATE TABLE "users_reset_password_tokens" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"token" varchar NOT NULL,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"first_name" varchar NOT NULL,
  	"last_name" varchar NOT NULL,
  	"middle_name" varchar,
  	"phone" varchar,
  	"name_extension" varchar,
  	"username" varchar,
  	"gender" "enum_users_gender",
  	"civil_status" "enum_users_civil_status",
  	"nationality" varchar,
  	"birth_date" timestamp(3) with time zone,
  	"place_of_birth" varchar,
  	"complete_address" varchar,
  	"role" "enum_users_role" DEFAULT 'customer' NOT NULL,
  	"is_active" boolean DEFAULT true,
  	"last_login" timestamp(3) with time zone,
  	"profile_picture_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"enable_a_p_i_key" boolean,
  	"api_key" varchar,
  	"api_key_index" varchar,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "customers" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"email" varchar,
  	"srn" varchar,
  	"coupon_code" varchar,
  	"enrollment_date" timestamp(3) with time zone,
  	"current_level" "enum_customers_current_level" DEFAULT 'beginner',
  	"active_address_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "admins" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"admin_level" "enum_admins_admin_level" DEFAULT 'content' NOT NULL,
  	"system_permissions" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "user_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"event_type" "enum_user_events_event_type" NOT NULL,
  	"event_data" jsonb NOT NULL,
  	"triggered_by_id" integer,
  	"timestamp" timestamp(3) with time zone,
  	"ip_address" varchar,
  	"user_agent" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "recent_searches" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"query" varchar NOT NULL,
  	"normalized_query" varchar NOT NULL,
  	"scope" "enum_recent_searches_scope" DEFAULT 'restaurants' NOT NULL,
  	"composite_key" varchar,
  	"frequency" numeric DEFAULT 1 NOT NULL,
  	"source" "enum_recent_searches_source" DEFAULT 'unknown',
  	"device_id" varchar,
  	"address_text" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "emergency_contacts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"first_name" varchar NOT NULL,
  	"middle_name" varchar,
  	"last_name" varchar NOT NULL,
  	"contact_number" varchar NOT NULL,
  	"relationship" "enum_emergency_contacts_relationship" NOT NULL,
  	"complete_address" varchar NOT NULL,
  	"is_primary" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "addresses" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"formatted_address" varchar NOT NULL,
  	"google_place_id" varchar,
  	"street_number" varchar,
  	"route" varchar,
  	"subpremise" varchar,
  	"street" varchar,
  	"floor_unit_room" varchar,
  	"label" varchar,
  	"barangay" varchar,
  	"locality" varchar,
  	"administrative_area_level_2" varchar,
  	"administrative_area_level_1" varchar,
  	"country" varchar DEFAULT 'Philippines',
  	"postal_code" varchar,
  	"latitude" numeric,
  	"longitude" numeric,
  	"coordinates" jsonb,
  	"altitude" numeric,
  	"address_quality_score" numeric,
  	"geocoding_accuracy" "enum_addresses_geocoding_accuracy",
  	"coordinate_source" "enum_addresses_coordinate_source" DEFAULT 'MANUAL',
  	"last_geocoded_at" timestamp(3) with time zone,
  	"verification_method" "enum_addresses_verification_method" DEFAULT 'UNVERIFIED',
  	"address_boundary" jsonb,
  	"accessibility_notes" varchar,
  	"landmark_description" varchar,
  	"address_type" "enum_addresses_address_type" DEFAULT 'home' NOT NULL,
  	"is_default" boolean DEFAULT false,
  	"is_verified" boolean DEFAULT false,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar,
  	"cloudinary_public_id" varchar,
  	"cloudinary_u_r_l" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "posts_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tag" varchar
  );
  
  CREATE TABLE "posts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"slug" varchar,
  	"content" jsonb,
  	"excerpt" varchar,
  	"featured_image_id" integer,
  	"status" "enum_posts_status" DEFAULT 'draft',
  	"published_at" timestamp(3) with time zone,
  	"author_id" integer,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"seo_focus_keyword" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_posts_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_posts_v_version_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"tag" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_posts_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar,
  	"version_slug" varchar,
  	"version_content" jsonb,
  	"version_excerpt" varchar,
  	"version_featured_image_id" integer,
  	"version_status" "enum__posts_v_version_status" DEFAULT 'draft',
  	"version_published_at" timestamp(3) with time zone,
  	"version_author_id" integer,
  	"version_seo_title" varchar,
  	"version_seo_description" varchar,
  	"version_seo_focus_keyword" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__posts_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "notification_templates_default_channels" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_notification_templates_default_channels",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "notification_templates" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"type_key" varchar NOT NULL,
  	"domain" "enum_notification_templates_domain" NOT NULL,
  	"title_template" varchar NOT NULL,
  	"body_template" varchar NOT NULL,
  	"severity" "enum_notification_templates_severity" DEFAULT 'info' NOT NULL,
  	"is_active" boolean DEFAULT true,
  	"created_by_id" integer,
  	"updated_by_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "notification_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"type_key" varchar NOT NULL,
  	"domain" "enum_notification_events_domain" NOT NULL,
  	"source_entity_type" varchar,
  	"source_entity_id" varchar,
  	"idempotency_key" varchar,
  	"template_id" integer,
  	"origin" "enum_notification_events_origin" DEFAULT 'automatic' NOT NULL,
  	"triggered_by_id" integer,
  	"title" varchar NOT NULL,
  	"body" varchar NOT NULL,
  	"metadata" jsonb,
  	"priority" "enum_notification_events_priority" DEFAULT 'info' NOT NULL,
  	"scheduled_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "user_notifications" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"notification_event_id" integer NOT NULL,
  	"channel" "enum_user_notifications_channel" DEFAULT 'in_app' NOT NULL,
  	"status" "enum_user_notifications_status" DEFAULT 'unread' NOT NULL,
  	"delivered_at" timestamp(3) with time zone,
  	"seen_at" timestamp(3) with time zone,
  	"read_at" timestamp(3) with time zone,
  	"archived_at" timestamp(3) with time zone,
  	"is_pinned" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "business_zones" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"description" varchar,
  	"boundary" jsonb,
  	"boundary_geometry" jsonb,
  	"is_active" boolean DEFAULT true,
  	"disabled_reason" varchar,
  	"display_order" numeric DEFAULT 0,
  	"timezone" varchar DEFAULT 'Asia/Manila',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "vendors" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"business_name" varchar NOT NULL,
  	"legal_name" varchar,
  	"business_registration_number" varchar,
  	"tax_identification_number" varchar,
  	"primary_contact_email" varchar NOT NULL,
  	"primary_contact_phone" varchar NOT NULL,
  	"website_url" varchar,
  	"business_type" "enum_vendors_business_type" NOT NULL,
  	"cuisine_types" jsonb,
  	"is_active" boolean DEFAULT true,
  	"verification_status" "enum_vendors_verification_status" DEFAULT 'pending' NOT NULL,
  	"onboarding_date" timestamp(3) with time zone,
  	"average_rating" numeric DEFAULT 0,
  	"total_reviews" numeric DEFAULT 0,
  	"total_orders" numeric DEFAULT 0,
  	"total_merchants" numeric DEFAULT 0,
  	"business_license_id" integer,
  	"tax_certificate_id" integer,
  	"logo_id" integer,
  	"description" varchar,
  	"operating_hours" jsonb,
  	"social_media_links_facebook" varchar,
  	"social_media_links_instagram" varchar,
  	"social_media_links_twitter" varchar,
  	"social_media_links_website" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "merchants" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"vendor_id" integer NOT NULL,
  	"outlet_name" varchar NOT NULL,
  	"outlet_code" varchar NOT NULL,
  	"contact_info_phone" varchar,
  	"contact_info_email" varchar,
  	"contact_info_manager_name" varchar,
  	"contact_info_manager_phone" varchar,
  	"is_active" boolean DEFAULT true,
  	"is_accepting_orders" boolean DEFAULT true,
  	"vacation_mode" boolean DEFAULT false,
  	"vacation_mode_ends_at" timestamp(3) with time zone,
  	"operational_status" "enum_merchants_operational_status" DEFAULT 'open',
  	"operating_hours" jsonb,
  	"special_hours" jsonb,
  	"media_thumbnail_id" integer,
  	"media_store_front_image_id" integer,
  	"media_interior_images" jsonb,
  	"media_menu_images" jsonb,
  	"description" varchar,
  	"special_instructions" varchar,
  	"tags" jsonb,
  	"active_address_id" integer,
  	"business_zone_id" integer,
  	"merchant_latitude" numeric,
  	"merchant_longitude" numeric,
  	"location_accuracy_radius" numeric,
  	"merchant_coordinates" jsonb,
  	"timezone" varchar DEFAULT 'Asia/Manila' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "merchants_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"merchant_categories_id" integer
  );
  
  CREATE TABLE "merchant_categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"description" varchar,
  	"display_order" numeric DEFAULT 0,
  	"is_active" boolean DEFAULT true,
  	"is_featured" boolean DEFAULT false,
  	"icon_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "prod_categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"description" varchar,
  	"parent_category_id" integer,
  	"category_level" numeric DEFAULT 1,
  	"category_path" varchar,
  	"display_order" numeric DEFAULT 0,
  	"is_active" boolean DEFAULT true,
  	"is_featured" boolean DEFAULT false,
  	"media_icon_id" integer,
  	"media_banner_image_id" integer,
  	"media_thumbnail_image_id" integer,
  	"attributes_category_type" "enum_prod_categories_attributes_category_type",
  	"attributes_dietary_tags" jsonb,
  	"attributes_age_restriction" "enum_prod_categories_attributes_age_restriction" DEFAULT 'none',
  	"attributes_requires_prescription" boolean DEFAULT false,
  	"seo_meta_title" varchar,
  	"seo_meta_description" varchar,
  	"seo_keywords" jsonb,
  	"seo_canonical_url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "products_media_images" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer NOT NULL
  );
  
  CREATE TABLE "products" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"created_by_vendor_id" integer,
  	"created_by_merchant_id" integer,
  	"product_type" "enum_products_product_type" DEFAULT 'simple' NOT NULL,
  	"parent_product_id" integer,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"description" jsonb,
  	"short_description" varchar,
  	"sku" varchar,
  	"base_price" numeric,
  	"compare_at_price" numeric,
  	"media_primary_image_id" integer,
  	"is_active" boolean DEFAULT true,
  	"approval_status" "enum_products_approval_status" DEFAULT 'approved' NOT NULL,
  	"catalog_visibility" "enum_products_catalog_visibility" DEFAULT 'visible' NOT NULL,
  	"assign_to_all_vendor_merchants" boolean DEFAULT true,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "products_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"prod_categories_id" integer,
  	"prod_tags_id" integer
  );
  
  CREATE TABLE "cart_items" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"customer_id" integer NOT NULL,
  	"merchant_id" integer NOT NULL,
  	"product_id" integer NOT NULL,
  	"merchant_product_id" integer NOT NULL,
  	"status" "enum_cart_items_status" DEFAULT 'active' NOT NULL,
  	"order_id_id" integer,
  	"ordered_at" timestamp(3) with time zone,
  	"deleted_at" timestamp(3) with time zone,
  	"quantity" numeric DEFAULT 1 NOT NULL,
  	"price_at_add" numeric NOT NULL,
  	"compare_at_price" numeric,
  	"subtotal" numeric NOT NULL,
  	"product_size" "enum_cart_items_product_size",
  	"selected_variation_id" integer,
  	"grouped_product_id" integer,
  	"grouped_product_name" varchar,
  	"selected_modifiers" jsonb,
  	"selected_addons" jsonb,
  	"special_instructions" varchar,
  	"item_hash" varchar,
  	"is_available" boolean DEFAULT true,
  	"unavailable_reason" varchar,
  	"expires_at" timestamp(3) with time zone,
  	"session_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "orders" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"customer_id" integer NOT NULL,
  	"merchant_id" integer NOT NULL,
  	"status" "enum_orders_status" DEFAULT 'pending' NOT NULL,
  	"fulfillment_type" "enum_orders_fulfillment_type" DEFAULT 'pickup' NOT NULL,
  	"total" numeric NOT NULL,
  	"subtotal" numeric NOT NULL,
  	"platform_fee" numeric DEFAULT 0 NOT NULL,
  	"discount_total" numeric DEFAULT 0 NOT NULL,
  	"coupon_code" varchar,
  	"notes" varchar,
  	"placed_at" timestamp(3) with time zone NOT NULL,
  	"checkout_idempotency_key" varchar,
  	"checkout_address_id" varchar,
  	"checkout_context_hash" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "order_items" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_id" integer NOT NULL,
  	"product_id" integer,
  	"merchant_product_id" integer,
  	"product_name_snapshot" varchar NOT NULL,
  	"price_at_purchase" numeric NOT NULL,
  	"quantity" numeric NOT NULL,
  	"options_snapshot" jsonb,
  	"total_price" numeric NOT NULL,
  	"checkout_cart_item_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "transactions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_id" integer NOT NULL,
  	"payment_intent_id" varchar,
  	"payment_id" varchar,
  	"refund_id" varchar,
  	"payment_method" varchar,
  	"transaction_type" varchar DEFAULT 'order',
  	"amount" numeric NOT NULL,
  	"currency" varchar DEFAULT 'PHP',
  	"status" "enum_transactions_status" DEFAULT 'pending' NOT NULL,
  	"paid_at" timestamp(3) with time zone,
  	"paymongo_reconcile_attempt_count" numeric DEFAULT 0,
  	"paymongo_reconcile_next_check_at" timestamp(3) with time zone,
  	"paymongo_reconcile_last_checked_at" timestamp(3) with time zone,
  	"paymongo_reconcile_last_status" varchar,
  	"paymongo_reconcile_last_error" varchar,
  	"paymongo_reconcile_alerted_at" timestamp(3) with time zone,
  	"paymongo_reconcile_stopped" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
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
  	"settlement_method" varchar,
  	"settlement_reference" varchar,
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
  	"completed_by_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "customer_wallets" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"customer_id" integer NOT NULL,
  	"balance_minor" numeric DEFAULT 0 NOT NULL,
  	"currency" varchar DEFAULT 'PHP' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "wallet_topups" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"customer_id" integer NOT NULL,
  	"wallet_id" integer NOT NULL,
  	"amount_minor" numeric NOT NULL,
  	"currency" varchar DEFAULT 'PHP' NOT NULL,
  	"status" "enum_wallet_topups_status" DEFAULT 'pending' NOT NULL,
  	"idempotency_key" varchar NOT NULL,
  	"payment_intent_id" varchar,
  	"payment_id" varchar,
  	"payment_method" varchar,
  	"paid_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "wallet_ledger_entries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"wallet_id" integer NOT NULL,
  	"entry_type" "enum_wallet_ledger_entries_entry_type" NOT NULL,
  	"amount_minor" numeric NOT NULL,
  	"currency" varchar DEFAULT 'PHP' NOT NULL,
  	"source_type" "enum_wallet_ledger_entries_source_type" NOT NULL,
  	"source_id" varchar NOT NULL,
  	"description" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "order_tracking" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_id" integer NOT NULL,
  	"status" "enum_order_tracking_status" NOT NULL,
  	"timestamp" timestamp(3) with time zone NOT NULL,
  	"actor_id" integer,
  	"description" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "order_discounts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_id" integer NOT NULL,
  	"code" varchar NOT NULL,
  	"amount_off" numeric NOT NULL,
  	"type" "enum_order_discounts_type" NOT NULL,
  	"coupon_id" integer,
  	"coupon_snapshot" jsonb,
  	"food_discount" numeric DEFAULT 0,
  	"funded_by" "enum_order_discounts_funded_by" DEFAULT 'platform',
  	"vendor_share_pct" numeric DEFAULT 0,
  	"platform_share" numeric DEFAULT 0,
  	"vendor_share" numeric DEFAULT 0,
  	"source" "enum_order_discounts_source" DEFAULT 'coupon',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "coupons_allowed_payment_methods" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_coupons_allowed_payment_methods",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "coupons_time_windows_days" (
  	"order" integer NOT NULL,
  	"parent_id" varchar NOT NULL,
  	"value" "enum_coupons_time_windows_days",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "coupons_time_windows" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"start_time" varchar NOT NULL,
  	"end_time" varchar NOT NULL
  );
  
  CREATE TABLE "coupons" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"code" varchar NOT NULL,
  	"description" varchar,
  	"status" "enum_coupons_status" DEFAULT 'draft' NOT NULL,
  	"discount_type" "enum_coupons_discount_type" DEFAULT 'fixed_cart' NOT NULL,
  	"amount" numeric NOT NULL,
  	"max_discount_amount" numeric,
  	"vendor_id" integer,
  	"merchant_scope" "enum_coupons_merchant_scope" DEFAULT 'all_vendor_branches' NOT NULL,
  	"exclude_promo_items" boolean DEFAULT false,
  	"minimum_basket" numeric,
  	"maximum_basket" numeric,
  	"limit_per_order_items" numeric,
  	"individual_use" boolean DEFAULT true,
  	"max_coupons_per_order" numeric DEFAULT 1,
  	"starts_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone,
  	"usage_limit" numeric DEFAULT 0,
  	"usage_limit_per_user" numeric DEFAULT 0,
  	"usage_count" numeric DEFAULT 0,
  	"first_order_only" boolean DEFAULT false,
  	"funded_by" "enum_coupons_funded_by" DEFAULT 'platform' NOT NULL,
  	"vendor_share_pct" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "coupons_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "coupons_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"merchants_id" integer,
  	"products_id" integer,
  	"prod_categories_id" integer
  );
  
  CREATE TABLE "coupon_redemptions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"coupon_id" integer NOT NULL,
  	"order_id" integer NOT NULL,
  	"customer_id" integer NOT NULL,
  	"customer_email" varchar,
  	"customer_phone" varchar,
  	"code_snapshot" varchar NOT NULL,
  	"coupon_snapshot" jsonb,
  	"food_discount" numeric DEFAULT 0 NOT NULL,
  	"total_discount" numeric NOT NULL,
  	"funded_by" "enum_coupon_redemptions_funded_by" DEFAULT 'platform' NOT NULL,
  	"vendor_share_pct" numeric DEFAULT 0,
  	"platform_share" numeric DEFAULT 0 NOT NULL,
  	"vendor_share" numeric DEFAULT 0 NOT NULL,
  	"status" "enum_coupon_redemptions_status" DEFAULT 'held' NOT NULL,
  	"held_until" timestamp(3) with time zone,
  	"hold_key" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "reviews" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_id" integer NOT NULL,
  	"customer_id" integer NOT NULL,
  	"merchant_id" integer NOT NULL,
  	"merchant_rating" numeric NOT NULL,
  	"comment" varchar,
  	"is_public" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "app_ratings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order_id" integer NOT NULL,
  	"customer_id" integer NOT NULL,
  	"rating" numeric NOT NULL,
  	"comment" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "app_rating_history" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"original_rating_id" numeric NOT NULL,
  	"order_id" integer NOT NULL,
  	"customer_id" integer NOT NULL,
  	"rating" numeric NOT NULL,
  	"comment" varchar,
  	"original_created_at" timestamp(3) with time zone NOT NULL,
  	"original_updated_at" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "prod_attributes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"type" "enum_prod_attributes_type" DEFAULT 'select' NOT NULL,
  	"is_active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "prod_attribute_terms" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"attribute_id_id" integer NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"value" varchar,
  	"sort_order" numeric DEFAULT 0,
  	"is_active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "prod_variations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"product_id_id" integer NOT NULL,
  	"modifier_behavior_mode" "enum_prod_variations_modifier_behavior_mode" DEFAULT 'inherit_product' NOT NULL,
  	"name" varchar,
  	"short_description" varchar,
  	"image_id" integer,
  	"sku" varchar,
  	"base_price" numeric,
  	"compare_at_price" numeric,
  	"stock_quantity" numeric DEFAULT 0,
  	"is_used_for_variations" boolean DEFAULT true,
  	"is_visible" boolean DEFAULT true,
  	"sort_order" numeric DEFAULT 0,
  	"modifier_configuration_hint" varchar DEFAULT 'Choose a Modifier Behavior Mode first. Then manage the related records in Variation Modifier Groups / Options and Variation Modifier Overrides.',
  	"effective_modifier_preview" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "prod_variation_values" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"variation_id_id" integer NOT NULL,
  	"attribute_id_id" integer NOT NULL,
  	"term_id_id" integer NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "prod_grouped_items" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_product_id_id" integer NOT NULL,
  	"child_product_id_id" integer NOT NULL,
  	"default_quantity" numeric DEFAULT 1,
  	"sort_order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "merchant_products" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"display_title" varchar,
  	"merchant_id_id" integer NOT NULL,
  	"product_id_id" integer NOT NULL,
  	"added_by" "enum_merchant_products_added_by",
  	"price_override" numeric,
  	"stock_quantity" numeric DEFAULT 0,
  	"is_active" boolean DEFAULT true,
  	"is_available" boolean DEFAULT true,
  	"merchant_modifier_configuration_hint" varchar DEFAULT 'Use Merchant Product Modifier Overrides for merchant-wide base rules. Use Merchant Variation Modifier Overrides for variation-specific merchant customization.',
  	"effective_modifier_preview" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "modifier_groups" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"product_id_id" integer NOT NULL,
  	"name" varchar NOT NULL,
  	"selection_type" "enum_modifier_groups_selection_type" NOT NULL,
  	"is_required" boolean DEFAULT false,
  	"min_selections" numeric DEFAULT 0,
  	"max_selections" numeric,
  	"sort_order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "modifier_options" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"modifier_group_id_id" integer NOT NULL,
  	"name" varchar NOT NULL,
  	"price_adjustment" numeric DEFAULT 0,
  	"is_default" boolean DEFAULT false,
  	"is_available" boolean DEFAULT true,
  	"sort_order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "variation_modifier_groups" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"variation_id_id" integer NOT NULL,
  	"name" varchar NOT NULL,
  	"selection_type" "enum_variation_modifier_groups_selection_type" DEFAULT 'single' NOT NULL,
  	"is_required" boolean DEFAULT false,
  	"min_selections" numeric DEFAULT 0,
  	"max_selections" numeric,
  	"sort_order" numeric DEFAULT 0,
  	"is_active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "variation_modifier_options" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"variation_modifier_group_id_id" integer NOT NULL,
  	"name" varchar NOT NULL,
  	"price_adjustment" numeric DEFAULT 0,
  	"is_default" boolean DEFAULT false,
  	"is_available" boolean DEFAULT true,
  	"sort_order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "variation_modifier_group_overrides" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"variation_id_id" integer NOT NULL,
  	"base_modifier_group_id_id" integer NOT NULL,
  	"mode" "enum_variation_modifier_group_overrides_mode" DEFAULT 'inherit' NOT NULL,
  	"name_override" varchar,
  	"selection_type_override" "enum_variation_modifier_group_overrides_selection_type_override",
  	"required_behavior" "enum_variation_modifier_group_overrides_required_behavior" DEFAULT 'inherit',
  	"min_selections_override" numeric,
  	"max_selections_override" numeric,
  	"sort_order_override" numeric,
  	"is_active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "variation_modifier_option_overrides" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"variation_id_id" integer NOT NULL,
  	"base_modifier_option_id_id" integer NOT NULL,
  	"mode" "enum_variation_modifier_option_overrides_mode" DEFAULT 'inherit' NOT NULL,
  	"name_override" varchar,
  	"price_adjustment_override" numeric,
  	"default_behavior" "enum_variation_modifier_option_overrides_default_behavior" DEFAULT 'inherit',
  	"availability_behavior" "enum_variation_modifier_option_overrides_availability_behavior" DEFAULT 'inherit',
  	"sort_order_override" numeric,
  	"is_active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "merchant_product_modifier_group_overrides" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"merchant_product_id_id" integer NOT NULL,
  	"base_modifier_group_id_id" integer NOT NULL,
  	"mode" "enum_merchant_modifier_group_override_mode" DEFAULT 'inherit' NOT NULL,
  	"name_override" varchar,
  	"selection_type_override" "enum_merchant_modifier_selection_type",
  	"required_behavior" "enum_merchant_modifier_group_required_behavior" DEFAULT 'inherit',
  	"min_selections_override" numeric,
  	"max_selections_override" numeric,
  	"sort_order_override" numeric,
  	"is_active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "merchant_product_modifier_option_overrides" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"merchant_product_id_id" integer NOT NULL,
  	"base_modifier_option_id_id" integer NOT NULL,
  	"mode" "enum_merchant_modifier_option_override_mode" DEFAULT 'inherit' NOT NULL,
  	"name_override" varchar,
  	"price_adjustment_override" numeric,
  	"default_behavior" "enum_merchant_modifier_option_default_behavior" DEFAULT 'inherit',
  	"availability_behavior" "enum_merchant_modifier_option_availability_behavior" DEFAULT 'inherit',
  	"sort_order_override" numeric,
  	"is_active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "merchant_variation_modifier_group_overrides" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"merchant_product_id_id" integer NOT NULL,
  	"variation_id_id" integer NOT NULL,
  	"target_group_source" "enum_merchant_variation_modifier_group_target_source" DEFAULT 'product_base' NOT NULL,
  	"base_modifier_group_id_id" integer,
  	"variation_modifier_group_id_id" integer,
  	"mode" "enum_merchant_modifier_group_override_mode" DEFAULT 'inherit' NOT NULL,
  	"name_override" varchar,
  	"selection_type_override" "enum_merchant_modifier_selection_type",
  	"required_behavior" "enum_merchant_modifier_group_required_behavior" DEFAULT 'inherit',
  	"min_selections_override" numeric,
  	"max_selections_override" numeric,
  	"sort_order_override" numeric,
  	"is_active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "merchant_variation_modifier_option_overrides" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"merchant_product_id_id" integer NOT NULL,
  	"variation_id_id" integer NOT NULL,
  	"target_option_source" "enum_merchant_variation_modifier_option_target_source" DEFAULT 'product_base' NOT NULL,
  	"base_modifier_option_id_id" integer,
  	"variation_modifier_option_id_id" integer,
  	"mode" "enum_merchant_modifier_option_override_mode" DEFAULT 'inherit' NOT NULL,
  	"name_override" varchar,
  	"price_adjustment_override" numeric,
  	"default_behavior" "enum_merchant_modifier_option_default_behavior" DEFAULT 'inherit',
  	"availability_behavior" "enum_merchant_modifier_option_availability_behavior" DEFAULT 'inherit',
  	"sort_order_override" numeric,
  	"is_active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "prod_tags" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"description" varchar,
  	"color" varchar,
  	"tag_type" "enum_prod_tags_tag_type" DEFAULT 'general',
  	"parent_tag_id_id" integer,
  	"usage_count" numeric DEFAULT 0,
  	"is_active" boolean DEFAULT true,
  	"is_featured" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "tag_groups" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"description" varchar,
  	"color" varchar,
  	"icon" varchar,
  	"is_filterable" boolean DEFAULT true,
  	"is_searchable" boolean DEFAULT true,
  	"display_order" numeric DEFAULT 0,
  	"is_active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "tag_group_memberships" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"tag_group_id_id" integer NOT NULL,
  	"tag_id_id" integer NOT NULL,
  	"sort_order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "recent_views" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer,
  	"device_id" varchar,
  	"item_type" "enum_recent_views_item_type",
  	"merchant_id" integer,
  	"merchant_product_id" integer,
  	"product_id" integer,
  	"view_count" numeric DEFAULT 1 NOT NULL,
  	"first_viewed_at" timestamp(3) with time zone,
  	"last_viewed_at" timestamp(3) with time zone,
  	"source" "enum_recent_views_source" DEFAULT 'unknown',
  	"address_text" varchar,
  	"referrer" varchar,
  	"meta" jsonb,
  	"composite_key" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "wishlists" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"item_type" "enum_wishlists_item_type" DEFAULT 'merchant' NOT NULL,
  	"merchant_id" integer,
  	"merchant_product_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_jobs_log" (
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
  
  CREATE TABLE "payload_jobs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"input" jsonb,
  	"completed_at" timestamp(3) with time zone,
  	"total_tried" numeric DEFAULT 0,
  	"has_error" boolean DEFAULT false,
  	"error" jsonb,
  	"task_slug" "enum_payload_jobs_task_slug",
  	"queue" varchar DEFAULT 'default',
  	"wait_until" timestamp(3) with time zone,
  	"processing" boolean DEFAULT false,
  	"meta" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer,
  	"customers_id" integer,
  	"admins_id" integer,
  	"user_events_id" integer,
  	"recent_searches_id" integer,
  	"emergency_contacts_id" integer,
  	"addresses_id" integer,
  	"media_id" integer,
  	"posts_id" integer,
  	"notification_templates_id" integer,
  	"notification_events_id" integer,
  	"user_notifications_id" integer,
  	"business_zones_id" integer,
  	"vendors_id" integer,
  	"merchants_id" integer,
  	"merchant_categories_id" integer,
  	"prod_categories_id" integer,
  	"products_id" integer,
  	"cart_items_id" integer,
  	"orders_id" integer,
  	"order_items_id" integer,
  	"transactions_id" integer,
  	"refunds_id" integer,
  	"customer_wallets_id" integer,
  	"wallet_topups_id" integer,
  	"wallet_ledger_entries_id" integer,
  	"order_tracking_id" integer,
  	"order_discounts_id" integer,
  	"coupons_id" integer,
  	"coupon_redemptions_id" integer,
  	"reviews_id" integer,
  	"app_ratings_id" integer,
  	"app_rating_history_id" integer,
  	"prod_attributes_id" integer,
  	"prod_attribute_terms_id" integer,
  	"prod_variations_id" integer,
  	"prod_variation_values_id" integer,
  	"prod_grouped_items_id" integer,
  	"merchant_products_id" integer,
  	"modifier_groups_id" integer,
  	"modifier_options_id" integer,
  	"variation_modifier_groups_id" integer,
  	"variation_modifier_options_id" integer,
  	"variation_modifier_group_overrides_id" integer,
  	"variation_modifier_option_overrides_id" integer,
  	"merchant_product_modifier_group_overrides_id" integer,
  	"merchant_product_modifier_option_overrides_id" integer,
  	"merchant_variation_modifier_group_overrides_id" integer,
  	"merchant_variation_modifier_option_overrides_id" integer,
  	"prod_tags_id" integer,
  	"tag_groups_id" integer,
  	"tag_group_memberships_id" integer,
  	"recent_views_id" integer,
  	"wishlists_id" integer,
  	"payload_jobs_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "system_settings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"maintenance_mode" boolean DEFAULT false,
  	"coupons_enabled" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload_jobs_stats" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"stats" jsonb,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "users_reset_password_tokens" ADD CONSTRAINT "users_reset_password_tokens_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users" ADD CONSTRAINT "users_profile_picture_id_media_id_fk" FOREIGN KEY ("profile_picture_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "customers" ADD CONSTRAINT "customers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "customers" ADD CONSTRAINT "customers_active_address_id_addresses_id_fk" FOREIGN KEY ("active_address_id") REFERENCES "public"."addresses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "admins" ADD CONSTRAINT "admins_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "user_events" ADD CONSTRAINT "user_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "user_events" ADD CONSTRAINT "user_events_triggered_by_id_users_id_fk" FOREIGN KEY ("triggered_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "recent_searches" ADD CONSTRAINT "recent_searches_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "emergency_contacts" ADD CONSTRAINT "emergency_contacts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "addresses" ADD CONSTRAINT "addresses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts_tags" ADD CONSTRAINT "posts_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "posts" ADD CONSTRAINT "posts_featured_image_id_media_id_fk" FOREIGN KEY ("featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "posts" ADD CONSTRAINT "posts_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v_version_tags" ADD CONSTRAINT "_posts_v_version_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_posts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_parent_id_posts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."posts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_version_featured_image_id_media_id_fk" FOREIGN KEY ("version_featured_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_posts_v" ADD CONSTRAINT "_posts_v_version_author_id_users_id_fk" FOREIGN KEY ("version_author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notification_templates_default_channels" ADD CONSTRAINT "notification_templates_default_channels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."notification_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "notification_templates" ADD CONSTRAINT "notification_templates_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notification_templates" ADD CONSTRAINT "notification_templates_updated_by_id_users_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notification_events" ADD CONSTRAINT "notification_events_template_id_notification_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."notification_templates"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notification_events" ADD CONSTRAINT "notification_events_triggered_by_id_users_id_fk" FOREIGN KEY ("triggered_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "user_notifications" ADD CONSTRAINT "user_notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "user_notifications" ADD CONSTRAINT "user_notifications_notification_event_id_notification_events_id_fk" FOREIGN KEY ("notification_event_id") REFERENCES "public"."notification_events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "vendors" ADD CONSTRAINT "vendors_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "vendors" ADD CONSTRAINT "vendors_business_license_id_media_id_fk" FOREIGN KEY ("business_license_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "vendors" ADD CONSTRAINT "vendors_tax_certificate_id_media_id_fk" FOREIGN KEY ("tax_certificate_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "vendors" ADD CONSTRAINT "vendors_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchants" ADD CONSTRAINT "merchants_vendor_id_vendors_id_fk" FOREIGN KEY ("vendor_id") REFERENCES "public"."vendors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchants" ADD CONSTRAINT "merchants_media_thumbnail_id_media_id_fk" FOREIGN KEY ("media_thumbnail_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchants" ADD CONSTRAINT "merchants_media_store_front_image_id_media_id_fk" FOREIGN KEY ("media_store_front_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchants" ADD CONSTRAINT "merchants_active_address_id_addresses_id_fk" FOREIGN KEY ("active_address_id") REFERENCES "public"."addresses"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchants" ADD CONSTRAINT "merchants_business_zone_id_business_zones_id_fk" FOREIGN KEY ("business_zone_id") REFERENCES "public"."business_zones"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchants_rels" ADD CONSTRAINT "merchants_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."merchants"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "merchants_rels" ADD CONSTRAINT "merchants_rels_merchant_categories_fk" FOREIGN KEY ("merchant_categories_id") REFERENCES "public"."merchant_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "merchant_categories" ADD CONSTRAINT "merchant_categories_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "prod_categories" ADD CONSTRAINT "prod_categories_parent_category_id_prod_categories_id_fk" FOREIGN KEY ("parent_category_id") REFERENCES "public"."prod_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "prod_categories" ADD CONSTRAINT "prod_categories_media_icon_id_media_id_fk" FOREIGN KEY ("media_icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "prod_categories" ADD CONSTRAINT "prod_categories_media_banner_image_id_media_id_fk" FOREIGN KEY ("media_banner_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "prod_categories" ADD CONSTRAINT "prod_categories_media_thumbnail_image_id_media_id_fk" FOREIGN KEY ("media_thumbnail_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "products_media_images" ADD CONSTRAINT "products_media_images_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "products_media_images" ADD CONSTRAINT "products_media_images_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products" ADD CONSTRAINT "products_created_by_vendor_id_vendors_id_fk" FOREIGN KEY ("created_by_vendor_id") REFERENCES "public"."vendors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "products" ADD CONSTRAINT "products_created_by_merchant_id_merchants_id_fk" FOREIGN KEY ("created_by_merchant_id") REFERENCES "public"."merchants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "products" ADD CONSTRAINT "products_parent_product_id_products_id_fk" FOREIGN KEY ("parent_product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "products" ADD CONSTRAINT "products_media_primary_image_id_media_id_fk" FOREIGN KEY ("media_primary_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "products_rels" ADD CONSTRAINT "products_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products_rels" ADD CONSTRAINT "products_rels_product_categories_fk" FOREIGN KEY ("prod_categories_id") REFERENCES "public"."prod_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "products_rels" ADD CONSTRAINT "products_rels_prod_tags_fk" FOREIGN KEY ("prod_tags_id") REFERENCES "public"."prod_tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_merchant_id_merchants_id_fk" FOREIGN KEY ("merchant_id") REFERENCES "public"."merchants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_merchant_product_id_merchant_products_id_fk" FOREIGN KEY ("merchant_product_id") REFERENCES "public"."merchant_products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_order_id_id_orders_id_fk" FOREIGN KEY ("order_id_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_selected_variation_id_prod_variations_id_fk" FOREIGN KEY ("selected_variation_id") REFERENCES "public"."prod_variations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_grouped_product_id_products_id_fk" FOREIGN KEY ("grouped_product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_merchant_id_merchants_id_fk" FOREIGN KEY ("merchant_id") REFERENCES "public"."merchants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_items" ADD CONSTRAINT "order_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_items" ADD CONSTRAINT "order_items_merchant_product_id_merchant_products_id_fk" FOREIGN KEY ("merchant_product_id") REFERENCES "public"."merchant_products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "transactions" ADD CONSTRAINT "transactions_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "refunds" ADD CONSTRAINT "refunds_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "refunds" ADD CONSTRAINT "refunds_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "refunds" ADD CONSTRAINT "refunds_initiated_by_id_users_id_fk" FOREIGN KEY ("initiated_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "refunds" ADD CONSTRAINT "refunds_completed_by_id_users_id_fk" FOREIGN KEY ("completed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "customer_wallets" ADD CONSTRAINT "customer_wallets_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "wallet_topups" ADD CONSTRAINT "wallet_topups_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "wallet_topups" ADD CONSTRAINT "wallet_topups_wallet_id_customer_wallets_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."customer_wallets"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "wallet_ledger_entries" ADD CONSTRAINT "wallet_ledger_entries_wallet_id_customer_wallets_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."customer_wallets"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_tracking" ADD CONSTRAINT "order_tracking_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_tracking" ADD CONSTRAINT "order_tracking_actor_id_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_discounts" ADD CONSTRAINT "order_discounts_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "order_discounts" ADD CONSTRAINT "order_discounts_coupon_id_coupons_id_fk" FOREIGN KEY ("coupon_id") REFERENCES "public"."coupons"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "coupons_allowed_payment_methods" ADD CONSTRAINT "coupons_allowed_payment_methods_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."coupons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "coupons_time_windows_days" ADD CONSTRAINT "coupons_time_windows_days_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."coupons_time_windows"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "coupons_time_windows" ADD CONSTRAINT "coupons_time_windows_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."coupons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "coupons" ADD CONSTRAINT "coupons_vendor_id_vendors_id_fk" FOREIGN KEY ("vendor_id") REFERENCES "public"."vendors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "coupons_texts" ADD CONSTRAINT "coupons_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."coupons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "coupons_rels" ADD CONSTRAINT "coupons_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."coupons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "coupons_rels" ADD CONSTRAINT "coupons_rels_merchants_fk" FOREIGN KEY ("merchants_id") REFERENCES "public"."merchants"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "coupons_rels" ADD CONSTRAINT "coupons_rels_products_fk" FOREIGN KEY ("products_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "coupons_rels" ADD CONSTRAINT "coupons_rels_product_categories_fk" FOREIGN KEY ("prod_categories_id") REFERENCES "public"."prod_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "coupon_redemptions" ADD CONSTRAINT "coupon_redemptions_coupon_id_coupons_id_fk" FOREIGN KEY ("coupon_id") REFERENCES "public"."coupons"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "coupon_redemptions" ADD CONSTRAINT "coupon_redemptions_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "coupon_redemptions" ADD CONSTRAINT "coupon_redemptions_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_merchant_id_merchants_id_fk" FOREIGN KEY ("merchant_id") REFERENCES "public"."merchants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "app_ratings" ADD CONSTRAINT "app_ratings_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "app_ratings" ADD CONSTRAINT "app_ratings_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "app_rating_history" ADD CONSTRAINT "app_rating_history_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "app_rating_history" ADD CONSTRAINT "app_rating_history_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "prod_attribute_terms" ADD CONSTRAINT "prod_attribute_terms_attribute_id_id_prod_attributes_id_fk" FOREIGN KEY ("attribute_id_id") REFERENCES "public"."prod_attributes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "prod_variations" ADD CONSTRAINT "prod_variations_product_id_id_products_id_fk" FOREIGN KEY ("product_id_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "prod_variations" ADD CONSTRAINT "prod_variations_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "prod_variation_values" ADD CONSTRAINT "prod_variation_values_variation_id_id_prod_variations_id_fk" FOREIGN KEY ("variation_id_id") REFERENCES "public"."prod_variations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "prod_variation_values" ADD CONSTRAINT "prod_variation_values_attribute_id_id_prod_attributes_id_fk" FOREIGN KEY ("attribute_id_id") REFERENCES "public"."prod_attributes"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "prod_variation_values" ADD CONSTRAINT "prod_variation_values_term_id_id_prod_attribute_terms_id_fk" FOREIGN KEY ("term_id_id") REFERENCES "public"."prod_attribute_terms"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "prod_grouped_items" ADD CONSTRAINT "prod_grouped_items_parent_product_id_id_products_id_fk" FOREIGN KEY ("parent_product_id_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "prod_grouped_items" ADD CONSTRAINT "prod_grouped_items_child_product_id_id_products_id_fk" FOREIGN KEY ("child_product_id_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchant_products" ADD CONSTRAINT "merchant_products_merchant_id_id_merchants_id_fk" FOREIGN KEY ("merchant_id_id") REFERENCES "public"."merchants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchant_products" ADD CONSTRAINT "merchant_products_product_id_id_products_id_fk" FOREIGN KEY ("product_id_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "modifier_groups" ADD CONSTRAINT "modifier_groups_product_id_id_products_id_fk" FOREIGN KEY ("product_id_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "modifier_options" ADD CONSTRAINT "modifier_options_modifier_group_id_id_modifier_groups_id_fk" FOREIGN KEY ("modifier_group_id_id") REFERENCES "public"."modifier_groups"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "variation_modifier_groups" ADD CONSTRAINT "variation_modifier_groups_variation_id_id_prod_variations_id_fk" FOREIGN KEY ("variation_id_id") REFERENCES "public"."prod_variations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "variation_modifier_options" ADD CONSTRAINT "variation_modifier_options_variation_modifier_group_id_id_variation_modifier_groups_id_fk" FOREIGN KEY ("variation_modifier_group_id_id") REFERENCES "public"."variation_modifier_groups"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "variation_modifier_group_overrides" ADD CONSTRAINT "variation_modifier_group_overrides_variation_id_id_prod_variations_id_fk" FOREIGN KEY ("variation_id_id") REFERENCES "public"."prod_variations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "variation_modifier_group_overrides" ADD CONSTRAINT "variation_modifier_group_overrides_base_modifier_group_id_id_modifier_groups_id_fk" FOREIGN KEY ("base_modifier_group_id_id") REFERENCES "public"."modifier_groups"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "variation_modifier_option_overrides" ADD CONSTRAINT "variation_modifier_option_overrides_variation_id_id_prod_variations_id_fk" FOREIGN KEY ("variation_id_id") REFERENCES "public"."prod_variations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "variation_modifier_option_overrides" ADD CONSTRAINT "variation_modifier_option_overrides_base_modifier_option_id_id_modifier_options_id_fk" FOREIGN KEY ("base_modifier_option_id_id") REFERENCES "public"."modifier_options"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchant_product_modifier_group_overrides" ADD CONSTRAINT "merchant_product_modifier_group_overrides_merchant_product_id_id_merchant_products_id_fk" FOREIGN KEY ("merchant_product_id_id") REFERENCES "public"."merchant_products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchant_product_modifier_group_overrides" ADD CONSTRAINT "merchant_product_modifier_group_overrides_base_modifier_group_id_id_modifier_groups_id_fk" FOREIGN KEY ("base_modifier_group_id_id") REFERENCES "public"."modifier_groups"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchant_product_modifier_option_overrides" ADD CONSTRAINT "merchant_product_modifier_option_overrides_merchant_product_id_id_merchant_products_id_fk" FOREIGN KEY ("merchant_product_id_id") REFERENCES "public"."merchant_products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchant_product_modifier_option_overrides" ADD CONSTRAINT "merchant_product_modifier_option_overrides_base_modifier_option_id_id_modifier_options_id_fk" FOREIGN KEY ("base_modifier_option_id_id") REFERENCES "public"."modifier_options"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchant_variation_modifier_group_overrides" ADD CONSTRAINT "merchant_variation_modifier_group_overrides_merchant_product_id_id_merchant_products_id_fk" FOREIGN KEY ("merchant_product_id_id") REFERENCES "public"."merchant_products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchant_variation_modifier_group_overrides" ADD CONSTRAINT "merchant_variation_modifier_group_overrides_variation_id_id_prod_variations_id_fk" FOREIGN KEY ("variation_id_id") REFERENCES "public"."prod_variations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchant_variation_modifier_group_overrides" ADD CONSTRAINT "merchant_variation_modifier_group_overrides_base_modifier_group_id_id_modifier_groups_id_fk" FOREIGN KEY ("base_modifier_group_id_id") REFERENCES "public"."modifier_groups"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchant_variation_modifier_group_overrides" ADD CONSTRAINT "merchant_variation_modifier_group_overrides_variation_modifier_group_id_id_variation_modifier_groups_id_fk" FOREIGN KEY ("variation_modifier_group_id_id") REFERENCES "public"."variation_modifier_groups"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchant_variation_modifier_option_overrides" ADD CONSTRAINT "merchant_variation_modifier_option_overrides_merchant_product_id_id_merchant_products_id_fk" FOREIGN KEY ("merchant_product_id_id") REFERENCES "public"."merchant_products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchant_variation_modifier_option_overrides" ADD CONSTRAINT "merchant_variation_modifier_option_overrides_variation_id_id_prod_variations_id_fk" FOREIGN KEY ("variation_id_id") REFERENCES "public"."prod_variations"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchant_variation_modifier_option_overrides" ADD CONSTRAINT "merchant_variation_modifier_option_overrides_base_modifier_option_id_id_modifier_options_id_fk" FOREIGN KEY ("base_modifier_option_id_id") REFERENCES "public"."modifier_options"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "merchant_variation_modifier_option_overrides" ADD CONSTRAINT "merchant_variation_modifier_option_overrides_variation_modifier_option_id_id_variation_modifier_options_id_fk" FOREIGN KEY ("variation_modifier_option_id_id") REFERENCES "public"."variation_modifier_options"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "prod_tags" ADD CONSTRAINT "prod_tags_parent_tag_id_id_prod_tags_id_fk" FOREIGN KEY ("parent_tag_id_id") REFERENCES "public"."prod_tags"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tag_group_memberships" ADD CONSTRAINT "tag_group_memberships_tag_group_id_id_tag_groups_id_fk" FOREIGN KEY ("tag_group_id_id") REFERENCES "public"."tag_groups"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "tag_group_memberships" ADD CONSTRAINT "tag_group_memberships_tag_id_id_prod_tags_id_fk" FOREIGN KEY ("tag_id_id") REFERENCES "public"."prod_tags"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "recent_views" ADD CONSTRAINT "recent_views_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "recent_views" ADD CONSTRAINT "recent_views_merchant_id_merchants_id_fk" FOREIGN KEY ("merchant_id") REFERENCES "public"."merchants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "recent_views" ADD CONSTRAINT "recent_views_merchant_product_id_merchant_products_id_fk" FOREIGN KEY ("merchant_product_id") REFERENCES "public"."merchant_products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "recent_views" ADD CONSTRAINT "recent_views_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "wishlists" ADD CONSTRAINT "wishlists_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "wishlists" ADD CONSTRAINT "wishlists_merchant_id_merchants_id_fk" FOREIGN KEY ("merchant_id") REFERENCES "public"."merchants"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "wishlists" ADD CONSTRAINT "wishlists_merchant_product_id_merchant_products_id_fk" FOREIGN KEY ("merchant_product_id") REFERENCES "public"."merchant_products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_jobs_log" ADD CONSTRAINT "payload_jobs_log_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."payload_jobs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_customers_fk" FOREIGN KEY ("customers_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_user_events_fk" FOREIGN KEY ("user_events_id") REFERENCES "public"."user_events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_recent_searches_fk" FOREIGN KEY ("recent_searches_id") REFERENCES "public"."recent_searches"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_emergency_contacts_fk" FOREIGN KEY ("emergency_contacts_id") REFERENCES "public"."emergency_contacts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_addresses_fk" FOREIGN KEY ("addresses_id") REFERENCES "public"."addresses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_posts_fk" FOREIGN KEY ("posts_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notification_templates_fk" FOREIGN KEY ("notification_templates_id") REFERENCES "public"."notification_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notification_events_fk" FOREIGN KEY ("notification_events_id") REFERENCES "public"."notification_events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_user_notifications_fk" FOREIGN KEY ("user_notifications_id") REFERENCES "public"."user_notifications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_business_zones_fk" FOREIGN KEY ("business_zones_id") REFERENCES "public"."business_zones"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_vendors_fk" FOREIGN KEY ("vendors_id") REFERENCES "public"."vendors"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_merchants_fk" FOREIGN KEY ("merchants_id") REFERENCES "public"."merchants"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_merchant_categories_fk" FOREIGN KEY ("merchant_categories_id") REFERENCES "public"."merchant_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_product_categories_fk" FOREIGN KEY ("prod_categories_id") REFERENCES "public"."prod_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_products_fk" FOREIGN KEY ("products_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cart_items_fk" FOREIGN KEY ("cart_items_id") REFERENCES "public"."cart_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_orders_fk" FOREIGN KEY ("orders_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_order_items_fk" FOREIGN KEY ("order_items_id") REFERENCES "public"."order_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_transactions_fk" FOREIGN KEY ("transactions_id") REFERENCES "public"."transactions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_refunds_fk" FOREIGN KEY ("refunds_id") REFERENCES "public"."refunds"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_customer_wallets_fk" FOREIGN KEY ("customer_wallets_id") REFERENCES "public"."customer_wallets"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_wallet_topups_fk" FOREIGN KEY ("wallet_topups_id") REFERENCES "public"."wallet_topups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_wallet_ledger_entries_fk" FOREIGN KEY ("wallet_ledger_entries_id") REFERENCES "public"."wallet_ledger_entries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_order_tracking_fk" FOREIGN KEY ("order_tracking_id") REFERENCES "public"."order_tracking"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_order_discounts_fk" FOREIGN KEY ("order_discounts_id") REFERENCES "public"."order_discounts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_coupons_fk" FOREIGN KEY ("coupons_id") REFERENCES "public"."coupons"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_coupon_redemptions_fk" FOREIGN KEY ("coupon_redemptions_id") REFERENCES "public"."coupon_redemptions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reviews_fk" FOREIGN KEY ("reviews_id") REFERENCES "public"."reviews"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_app_ratings_fk" FOREIGN KEY ("app_ratings_id") REFERENCES "public"."app_ratings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_app_rating_history_fk" FOREIGN KEY ("app_rating_history_id") REFERENCES "public"."app_rating_history"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_prod_attributes_fk" FOREIGN KEY ("prod_attributes_id") REFERENCES "public"."prod_attributes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_prod_attribute_terms_fk" FOREIGN KEY ("prod_attribute_terms_id") REFERENCES "public"."prod_attribute_terms"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_prod_variations_fk" FOREIGN KEY ("prod_variations_id") REFERENCES "public"."prod_variations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_prod_variation_values_fk" FOREIGN KEY ("prod_variation_values_id") REFERENCES "public"."prod_variation_values"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_prod_grouped_items_fk" FOREIGN KEY ("prod_grouped_items_id") REFERENCES "public"."prod_grouped_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_merchant_products_fk" FOREIGN KEY ("merchant_products_id") REFERENCES "public"."merchant_products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_modifier_groups_fk" FOREIGN KEY ("modifier_groups_id") REFERENCES "public"."modifier_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_modifier_options_fk" FOREIGN KEY ("modifier_options_id") REFERENCES "public"."modifier_options"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_variation_modifier_groups_fk" FOREIGN KEY ("variation_modifier_groups_id") REFERENCES "public"."variation_modifier_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_variation_modifier_options_fk" FOREIGN KEY ("variation_modifier_options_id") REFERENCES "public"."variation_modifier_options"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_variation_modifier_group_overrides_fk" FOREIGN KEY ("variation_modifier_group_overrides_id") REFERENCES "public"."variation_modifier_group_overrides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_variation_modifier_option_overrides_fk" FOREIGN KEY ("variation_modifier_option_overrides_id") REFERENCES "public"."variation_modifier_option_overrides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_merchant_product_modifier_group_overrides_fk" FOREIGN KEY ("merchant_product_modifier_group_overrides_id") REFERENCES "public"."merchant_product_modifier_group_overrides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_merchant_product_modifier_option_overrides_fk" FOREIGN KEY ("merchant_product_modifier_option_overrides_id") REFERENCES "public"."merchant_product_modifier_option_overrides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_merchant_variation_modifier_group_overrides_fk" FOREIGN KEY ("merchant_variation_modifier_group_overrides_id") REFERENCES "public"."merchant_variation_modifier_group_overrides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_merchant_variation_modifier_option_overrides_fk" FOREIGN KEY ("merchant_variation_modifier_option_overrides_id") REFERENCES "public"."merchant_variation_modifier_option_overrides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_prod_tags_fk" FOREIGN KEY ("prod_tags_id") REFERENCES "public"."prod_tags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tag_groups_fk" FOREIGN KEY ("tag_groups_id") REFERENCES "public"."tag_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tag_group_memberships_fk" FOREIGN KEY ("tag_group_memberships_id") REFERENCES "public"."tag_group_memberships"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_recent_views_fk" FOREIGN KEY ("recent_views_id") REFERENCES "public"."recent_views"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_wishlists_fk" FOREIGN KEY ("wishlists_id") REFERENCES "public"."wishlists"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payload_jobs_fk" FOREIGN KEY ("payload_jobs_id") REFERENCES "public"."payload_jobs"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_reset_password_tokens_order_idx" ON "users_reset_password_tokens" USING btree ("_order");
  CREATE INDEX "users_reset_password_tokens_parent_id_idx" ON "users_reset_password_tokens" USING btree ("_parent_id");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "users_username_idx" ON "users" USING btree ("username");
  CREATE INDEX "users_profile_picture_idx" ON "users" USING btree ("profile_picture_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX "role_idx" ON "users" USING btree ("role");
  CREATE INDEX "isActive_idx" ON "users" USING btree ("is_active");
  CREATE UNIQUE INDEX "customers_user_idx" ON "customers" USING btree ("user_id");
  CREATE UNIQUE INDEX "customers_srn_idx" ON "customers" USING btree ("srn");
  CREATE INDEX "customers_active_address_idx" ON "customers" USING btree ("active_address_id");
  CREATE INDEX "customers_updated_at_idx" ON "customers" USING btree ("updated_at");
  CREATE INDEX "customers_created_at_idx" ON "customers" USING btree ("created_at");
  CREATE INDEX "currentLevel_idx" ON "customers" USING btree ("current_level");
  CREATE UNIQUE INDEX "admins_user_idx" ON "admins" USING btree ("user_id");
  CREATE INDEX "admins_updated_at_idx" ON "admins" USING btree ("updated_at");
  CREATE INDEX "admins_created_at_idx" ON "admins" USING btree ("created_at");
  CREATE INDEX "user_events_user_idx" ON "user_events" USING btree ("user_id");
  CREATE INDEX "user_events_triggered_by_idx" ON "user_events" USING btree ("triggered_by_id");
  CREATE INDEX "user_events_updated_at_idx" ON "user_events" USING btree ("updated_at");
  CREATE INDEX "user_events_created_at_idx" ON "user_events" USING btree ("created_at");
  CREATE INDEX "recent_searches_user_idx" ON "recent_searches" USING btree ("user_id");
  CREATE UNIQUE INDEX "recent_searches_composite_key_idx" ON "recent_searches" USING btree ("composite_key");
  CREATE INDEX "recent_searches_updated_at_idx" ON "recent_searches" USING btree ("updated_at");
  CREATE INDEX "recent_searches_created_at_idx" ON "recent_searches" USING btree ("created_at");
  CREATE INDEX "emergency_contacts_user_idx" ON "emergency_contacts" USING btree ("user_id");
  CREATE INDEX "emergency_contacts_updated_at_idx" ON "emergency_contacts" USING btree ("updated_at");
  CREATE INDEX "emergency_contacts_created_at_idx" ON "emergency_contacts" USING btree ("created_at");
  CREATE INDEX "relationship_idx" ON "emergency_contacts" USING btree ("relationship");
  CREATE INDEX "isPrimary_idx" ON "emergency_contacts" USING btree ("is_primary");
  CREATE INDEX "addresses_user_idx" ON "addresses" USING btree ("user_id");
  CREATE INDEX "addresses_updated_at_idx" ON "addresses" USING btree ("updated_at");
  CREATE INDEX "addresses_created_at_idx" ON "addresses" USING btree ("created_at");
  CREATE INDEX "user_idx" ON "addresses" USING btree ("user_id");
  CREATE INDEX "latitude_longitude_idx" ON "addresses" USING btree ("latitude","longitude");
  CREATE INDEX "locality_administrative_area_level_1_idx" ON "addresses" USING btree ("locality","administrative_area_level_1");
  CREATE INDEX "postal_code_idx" ON "addresses" USING btree ("postal_code");
  CREATE INDEX "google_place_id_idx" ON "addresses" USING btree ("google_place_id");
  CREATE INDEX "address_quality_score_idx" ON "addresses" USING btree ("address_quality_score");
  CREATE INDEX "is_verified_idx" ON "addresses" USING btree ("is_verified");
  CREATE INDEX "geocoding_accuracy_idx" ON "addresses" USING btree ("geocoding_accuracy");
  CREATE INDEX "coordinate_source_idx" ON "addresses" USING btree ("coordinate_source");
  CREATE INDEX "verification_method_idx" ON "addresses" USING btree ("verification_method");
  CREATE INDEX "address_type_idx" ON "addresses" USING btree ("address_type");
  CREATE INDEX "is_default_idx" ON "addresses" USING btree ("is_default");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "posts_tags_order_idx" ON "posts_tags" USING btree ("_order");
  CREATE INDEX "posts_tags_parent_id_idx" ON "posts_tags" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "posts_slug_idx" ON "posts" USING btree ("slug");
  CREATE INDEX "posts_featured_image_idx" ON "posts" USING btree ("featured_image_id");
  CREATE INDEX "posts_author_idx" ON "posts" USING btree ("author_id");
  CREATE INDEX "posts_updated_at_idx" ON "posts" USING btree ("updated_at");
  CREATE INDEX "posts_created_at_idx" ON "posts" USING btree ("created_at");
  CREATE INDEX "posts__status_idx" ON "posts" USING btree ("_status");
  CREATE INDEX "_posts_v_version_tags_order_idx" ON "_posts_v_version_tags" USING btree ("_order");
  CREATE INDEX "_posts_v_version_tags_parent_id_idx" ON "_posts_v_version_tags" USING btree ("_parent_id");
  CREATE INDEX "_posts_v_parent_idx" ON "_posts_v" USING btree ("parent_id");
  CREATE INDEX "_posts_v_version_version_slug_idx" ON "_posts_v" USING btree ("version_slug");
  CREATE INDEX "_posts_v_version_version_featured_image_idx" ON "_posts_v" USING btree ("version_featured_image_id");
  CREATE INDEX "_posts_v_version_version_author_idx" ON "_posts_v" USING btree ("version_author_id");
  CREATE INDEX "_posts_v_version_version_updated_at_idx" ON "_posts_v" USING btree ("version_updated_at");
  CREATE INDEX "_posts_v_version_version_created_at_idx" ON "_posts_v" USING btree ("version_created_at");
  CREATE INDEX "_posts_v_version_version__status_idx" ON "_posts_v" USING btree ("version__status");
  CREATE INDEX "_posts_v_created_at_idx" ON "_posts_v" USING btree ("created_at");
  CREATE INDEX "_posts_v_updated_at_idx" ON "_posts_v" USING btree ("updated_at");
  CREATE INDEX "_posts_v_latest_idx" ON "_posts_v" USING btree ("latest");
  CREATE INDEX "notification_templates_default_channels_order_idx" ON "notification_templates_default_channels" USING btree ("order");
  CREATE INDEX "notification_templates_default_channels_parent_idx" ON "notification_templates_default_channels" USING btree ("parent_id");
  CREATE UNIQUE INDEX "notification_templates_type_key_idx" ON "notification_templates" USING btree ("type_key");
  CREATE INDEX "notification_templates_created_by_idx" ON "notification_templates" USING btree ("created_by_id");
  CREATE INDEX "notification_templates_updated_by_idx" ON "notification_templates" USING btree ("updated_by_id");
  CREATE INDEX "notification_templates_updated_at_idx" ON "notification_templates" USING btree ("updated_at");
  CREATE INDEX "notification_templates_created_at_idx" ON "notification_templates" USING btree ("created_at");
  CREATE INDEX "notification_events_template_idx" ON "notification_events" USING btree ("template_id");
  CREATE INDEX "notification_events_triggered_by_idx" ON "notification_events" USING btree ("triggered_by_id");
  CREATE INDEX "notification_events_updated_at_idx" ON "notification_events" USING btree ("updated_at");
  CREATE INDEX "notification_events_created_at_idx" ON "notification_events" USING btree ("created_at");
  CREATE INDEX "user_notifications_user_idx" ON "user_notifications" USING btree ("user_id");
  CREATE INDEX "user_notifications_notification_event_idx" ON "user_notifications" USING btree ("notification_event_id");
  CREATE INDEX "user_notifications_updated_at_idx" ON "user_notifications" USING btree ("updated_at");
  CREATE INDEX "user_notifications_created_at_idx" ON "user_notifications" USING btree ("created_at");
  CREATE UNIQUE INDEX "business_zones_slug_idx" ON "business_zones" USING btree ("slug");
  CREATE INDEX "business_zones_updated_at_idx" ON "business_zones" USING btree ("updated_at");
  CREATE INDEX "business_zones_created_at_idx" ON "business_zones" USING btree ("created_at");
  CREATE INDEX "isActive_1_idx" ON "business_zones" USING btree ("is_active");
  CREATE INDEX "displayOrder_idx" ON "business_zones" USING btree ("display_order");
  CREATE INDEX "vendors_user_idx" ON "vendors" USING btree ("user_id");
  CREATE UNIQUE INDEX "vendors_business_registration_number_idx" ON "vendors" USING btree ("business_registration_number");
  CREATE UNIQUE INDEX "vendors_tax_identification_number_idx" ON "vendors" USING btree ("tax_identification_number");
  CREATE INDEX "vendors_business_license_idx" ON "vendors" USING btree ("business_license_id");
  CREATE INDEX "vendors_tax_certificate_idx" ON "vendors" USING btree ("tax_certificate_id");
  CREATE INDEX "vendors_logo_idx" ON "vendors" USING btree ("logo_id");
  CREATE INDEX "vendors_updated_at_idx" ON "vendors" USING btree ("updated_at");
  CREATE INDEX "vendors_created_at_idx" ON "vendors" USING btree ("created_at");
  CREATE INDEX "businessType_idx" ON "vendors" USING btree ("business_type");
  CREATE INDEX "verificationStatus_idx" ON "vendors" USING btree ("verification_status");
  CREATE INDEX "isActive_2_idx" ON "vendors" USING btree ("is_active");
  CREATE INDEX "merchants_vendor_idx" ON "merchants" USING btree ("vendor_id");
  CREATE UNIQUE INDEX "merchants_outlet_code_idx" ON "merchants" USING btree ("outlet_code");
  CREATE INDEX "merchants_media_media_thumbnail_idx" ON "merchants" USING btree ("media_thumbnail_id");
  CREATE INDEX "merchants_media_media_store_front_image_idx" ON "merchants" USING btree ("media_store_front_image_id");
  CREATE INDEX "merchants_active_address_idx" ON "merchants" USING btree ("active_address_id");
  CREATE INDEX "merchants_business_zone_idx" ON "merchants" USING btree ("business_zone_id");
  CREATE INDEX "merchants_updated_at_idx" ON "merchants" USING btree ("updated_at");
  CREATE INDEX "merchants_created_at_idx" ON "merchants" USING btree ("created_at");
  CREATE INDEX "vendor_idx" ON "merchants" USING btree ("vendor_id");
  CREATE INDEX "outletCode_idx" ON "merchants" USING btree ("outlet_code");
  CREATE INDEX "isActive_3_idx" ON "merchants" USING btree ("is_active");
  CREATE INDEX "isActive_isAcceptingOrders_idx" ON "merchants" USING btree ("is_active","is_accepting_orders");
  CREATE INDEX "vacationMode_vacationModeEndsAt_idx" ON "merchants" USING btree ("vacation_mode","vacation_mode_ends_at");
  CREATE INDEX "isActive_operationalStatus_createdAt_idx" ON "merchants" USING btree ("is_active","operational_status","created_at");
  CREATE INDEX "outletName_idx" ON "merchants" USING btree ("outlet_name");
  CREATE INDEX "operationalStatus_idx" ON "merchants" USING btree ("operational_status");
  CREATE INDEX "merchants_rels_order_idx" ON "merchants_rels" USING btree ("order");
  CREATE INDEX "merchants_rels_parent_idx" ON "merchants_rels" USING btree ("parent_id");
  CREATE INDEX "merchants_rels_path_idx" ON "merchants_rels" USING btree ("path");
  CREATE INDEX "merchants_rels_merchant_categories_id_idx" ON "merchants_rels" USING btree ("merchant_categories_id");
  CREATE UNIQUE INDEX "merchant_categories_slug_idx" ON "merchant_categories" USING btree ("slug");
  CREATE INDEX "merchant_categories_icon_idx" ON "merchant_categories" USING btree ("icon_id");
  CREATE INDEX "merchant_categories_updated_at_idx" ON "merchant_categories" USING btree ("updated_at");
  CREATE INDEX "merchant_categories_created_at_idx" ON "merchant_categories" USING btree ("created_at");
  CREATE INDEX "slug_idx" ON "merchant_categories" USING btree ("slug");
  CREATE INDEX "isActive_isFeatured_idx" ON "merchant_categories" USING btree ("is_active","is_featured");
  CREATE INDEX "displayOrder_1_idx" ON "merchant_categories" USING btree ("display_order");
  CREATE UNIQUE INDEX "prod_categories_slug_idx" ON "prod_categories" USING btree ("slug");
  CREATE INDEX "prod_categories_parent_category_idx" ON "prod_categories" USING btree ("parent_category_id");
  CREATE INDEX "prod_categories_media_media_icon_idx" ON "prod_categories" USING btree ("media_icon_id");
  CREATE INDEX "prod_categories_media_media_banner_image_idx" ON "prod_categories" USING btree ("media_banner_image_id");
  CREATE INDEX "prod_categories_media_media_thumbnail_image_idx" ON "prod_categories" USING btree ("media_thumbnail_image_id");
  CREATE INDEX "prod_categories_updated_at_idx" ON "prod_categories" USING btree ("updated_at");
  CREATE INDEX "prod_categories_created_at_idx" ON "prod_categories" USING btree ("created_at");
  CREATE INDEX "products_media_images_order_idx" ON "products_media_images" USING btree ("_order");
  CREATE INDEX "products_media_images_parent_id_idx" ON "products_media_images" USING btree ("_parent_id");
  CREATE INDEX "products_media_images_image_idx" ON "products_media_images" USING btree ("image_id");
  CREATE INDEX "products_created_by_vendor_idx" ON "products" USING btree ("created_by_vendor_id");
  CREATE INDEX "products_created_by_merchant_idx" ON "products" USING btree ("created_by_merchant_id");
  CREATE INDEX "products_parent_product_idx" ON "products" USING btree ("parent_product_id");
  CREATE UNIQUE INDEX "products_sku_idx" ON "products" USING btree ("sku");
  CREATE INDEX "products_media_media_primary_image_idx" ON "products" USING btree ("media_primary_image_id");
  CREATE INDEX "productType_idx" ON "products" USING btree ("product_type");
  CREATE INDEX "isActive_4_idx" ON "products" USING btree ("is_active");
  CREATE INDEX "catalogVisibility_idx" ON "products" USING btree ("catalog_visibility");
  CREATE INDEX "products_rels_order_idx" ON "products_rels" USING btree ("order");
  CREATE INDEX "products_rels_parent_idx" ON "products_rels" USING btree ("parent_id");
  CREATE INDEX "products_rels_path_idx" ON "products_rels" USING btree ("path");
  CREATE INDEX "products_rels_prod_categories_id_idx" ON "products_rels" USING btree ("prod_categories_id");
  CREATE INDEX "products_rels_prod_tags_id_idx" ON "products_rels" USING btree ("prod_tags_id");
  CREATE INDEX "cart_items_customer_idx" ON "cart_items" USING btree ("customer_id");
  CREATE INDEX "cart_items_merchant_idx" ON "cart_items" USING btree ("merchant_id");
  CREATE INDEX "cart_items_product_idx" ON "cart_items" USING btree ("product_id");
  CREATE INDEX "cart_items_merchant_product_idx" ON "cart_items" USING btree ("merchant_product_id");
  CREATE INDEX "cart_items_order_id_idx" ON "cart_items" USING btree ("order_id_id");
  CREATE INDEX "cart_items_selected_variation_idx" ON "cart_items" USING btree ("selected_variation_id");
  CREATE INDEX "cart_items_grouped_product_idx" ON "cart_items" USING btree ("grouped_product_id");
  CREATE INDEX "cart_items_updated_at_idx" ON "cart_items" USING btree ("updated_at");
  CREATE INDEX "cart_items_created_at_idx" ON "cart_items" USING btree ("created_at");
  CREATE INDEX "customer_merchant_idx" ON "cart_items" USING btree ("customer_id","merchant_id");
  CREATE INDEX "customer_itemHash_idx" ON "cart_items" USING btree ("customer_id","item_hash");
  CREATE INDEX "itemHash_idx" ON "cart_items" USING btree ("item_hash");
  CREATE INDEX "updatedAt_idx" ON "cart_items" USING btree ("updated_at");
  CREATE INDEX "expiresAt_idx" ON "cart_items" USING btree ("expires_at");
  CREATE INDEX "orders_customer_idx" ON "orders" USING btree ("customer_id");
  CREATE INDEX "orders_merchant_idx" ON "orders" USING btree ("merchant_id");
  CREATE INDEX "orders_updated_at_idx" ON "orders" USING btree ("updated_at");
  CREATE INDEX "orders_created_at_idx" ON "orders" USING btree ("created_at");
  CREATE INDEX "order_items_order_idx" ON "order_items" USING btree ("order_id");
  CREATE INDEX "order_items_product_idx" ON "order_items" USING btree ("product_id");
  CREATE INDEX "order_items_merchant_product_idx" ON "order_items" USING btree ("merchant_product_id");
  CREATE INDEX "order_items_updated_at_idx" ON "order_items" USING btree ("updated_at");
  CREATE INDEX "order_items_created_at_idx" ON "order_items" USING btree ("created_at");
  CREATE INDEX "transactions_order_idx" ON "transactions" USING btree ("order_id");
  CREATE INDEX "transactions_updated_at_idx" ON "transactions" USING btree ("updated_at");
  CREATE INDEX "transactions_created_at_idx" ON "transactions" USING btree ("created_at");
  CREATE INDEX "status_paymongo_reconcile_next_check_at_idx" ON "transactions" USING btree ("status","paymongo_reconcile_next_check_at");
  CREATE INDEX "payment_intent_id_idx" ON "transactions" USING btree ("payment_intent_id");
  CREATE INDEX "refunds_order_idx" ON "refunds" USING btree ("order_id");
  CREATE INDEX "refunds_transaction_idx" ON "refunds" USING btree ("transaction_id");
  CREATE UNIQUE INDEX "refunds_idempotency_key_idx" ON "refunds" USING btree ("idempotency_key");
  CREATE UNIQUE INDEX "refunds_provider_refund_id_idx" ON "refunds" USING btree ("provider_refund_id");
  CREATE INDEX "refunds_initiated_by_idx" ON "refunds" USING btree ("initiated_by_id");
  CREATE INDEX "refunds_completed_by_idx" ON "refunds" USING btree ("completed_by_id");
  CREATE INDEX "refunds_updated_at_idx" ON "refunds" USING btree ("updated_at");
  CREATE INDEX "refunds_created_at_idx" ON "refunds" USING btree ("created_at");
  CREATE INDEX "transaction_status_idx" ON "refunds" USING btree ("transaction_id","status");
  CREATE INDEX "order_createdAt_idx" ON "refunds" USING btree ("order_id","created_at");
  CREATE INDEX "status_createdAt_idx" ON "refunds" USING btree ("status","created_at");
  CREATE UNIQUE INDEX "customer_wallets_customer_idx" ON "customer_wallets" USING btree ("customer_id");
  CREATE INDEX "customer_wallets_updated_at_idx" ON "customer_wallets" USING btree ("updated_at");
  CREATE INDEX "customer_wallets_created_at_idx" ON "customer_wallets" USING btree ("created_at");
  CREATE INDEX "wallet_topups_customer_idx" ON "wallet_topups" USING btree ("customer_id");
  CREATE INDEX "wallet_topups_wallet_idx" ON "wallet_topups" USING btree ("wallet_id");
  CREATE UNIQUE INDEX "wallet_topups_idempotency_key_idx" ON "wallet_topups" USING btree ("idempotency_key");
  CREATE UNIQUE INDEX "wallet_topups_payment_intent_id_idx" ON "wallet_topups" USING btree ("payment_intent_id");
  CREATE INDEX "wallet_topups_updated_at_idx" ON "wallet_topups" USING btree ("updated_at");
  CREATE INDEX "wallet_topups_created_at_idx" ON "wallet_topups" USING btree ("created_at");
  CREATE INDEX "customer_createdAt_idx" ON "wallet_topups" USING btree ("customer_id","created_at");
  CREATE INDEX "status_createdAt_1_idx" ON "wallet_topups" USING btree ("status","created_at");
  CREATE INDEX "wallet_ledger_entries_wallet_idx" ON "wallet_ledger_entries" USING btree ("wallet_id");
  CREATE INDEX "wallet_ledger_entries_updated_at_idx" ON "wallet_ledger_entries" USING btree ("updated_at");
  CREATE INDEX "wallet_ledger_entries_created_at_idx" ON "wallet_ledger_entries" USING btree ("created_at");
  CREATE INDEX "wallet_createdAt_idx" ON "wallet_ledger_entries" USING btree ("wallet_id","created_at");
  CREATE UNIQUE INDEX "source_type_source_id_idx" ON "wallet_ledger_entries" USING btree ("source_type","source_id");
  CREATE INDEX "order_tracking_order_idx" ON "order_tracking" USING btree ("order_id");
  CREATE INDEX "order_tracking_actor_idx" ON "order_tracking" USING btree ("actor_id");
  CREATE INDEX "order_tracking_updated_at_idx" ON "order_tracking" USING btree ("updated_at");
  CREATE INDEX "order_tracking_created_at_idx" ON "order_tracking" USING btree ("created_at");
  CREATE INDEX "order_timestamp_idx" ON "order_tracking" USING btree ("order_id","timestamp");
  CREATE INDEX "order_discounts_order_idx" ON "order_discounts" USING btree ("order_id");
  CREATE INDEX "order_discounts_coupon_idx" ON "order_discounts" USING btree ("coupon_id");
  CREATE INDEX "order_discounts_updated_at_idx" ON "order_discounts" USING btree ("updated_at");
  CREATE INDEX "order_discounts_created_at_idx" ON "order_discounts" USING btree ("created_at");
  CREATE INDEX "order_coupon_idx" ON "order_discounts" USING btree ("order_id","coupon_id");
  CREATE INDEX "coupon_idx" ON "order_discounts" USING btree ("coupon_id");
  CREATE INDEX "coupons_allowed_payment_methods_order_idx" ON "coupons_allowed_payment_methods" USING btree ("order");
  CREATE INDEX "coupons_allowed_payment_methods_parent_idx" ON "coupons_allowed_payment_methods" USING btree ("parent_id");
  CREATE INDEX "coupons_time_windows_days_order_idx" ON "coupons_time_windows_days" USING btree ("order");
  CREATE INDEX "coupons_time_windows_days_parent_idx" ON "coupons_time_windows_days" USING btree ("parent_id");
  CREATE INDEX "coupons_time_windows_order_idx" ON "coupons_time_windows" USING btree ("_order");
  CREATE INDEX "coupons_time_windows_parent_id_idx" ON "coupons_time_windows" USING btree ("_parent_id");
  CREATE INDEX "coupons_vendor_idx" ON "coupons" USING btree ("vendor_id");
  CREATE INDEX "coupons_updated_at_idx" ON "coupons" USING btree ("updated_at");
  CREATE INDEX "coupons_created_at_idx" ON "coupons" USING btree ("created_at");
  CREATE UNIQUE INDEX "code_vendor_idx" ON "coupons" USING btree ("code","vendor_id");
  CREATE INDEX "status_expires_at_idx" ON "coupons" USING btree ("status","expires_at");
  CREATE INDEX "vendor_1_idx" ON "coupons" USING btree ("vendor_id");
  CREATE INDEX "code_idx" ON "coupons" USING btree ("code");
  CREATE INDEX "coupons_texts_order_parent_idx" ON "coupons_texts" USING btree ("order","parent_id");
  CREATE INDEX "coupons_rels_order_idx" ON "coupons_rels" USING btree ("order");
  CREATE INDEX "coupons_rels_parent_idx" ON "coupons_rels" USING btree ("parent_id");
  CREATE INDEX "coupons_rels_path_idx" ON "coupons_rels" USING btree ("path");
  CREATE INDEX "coupons_rels_merchants_id_idx" ON "coupons_rels" USING btree ("merchants_id");
  CREATE INDEX "coupons_rels_products_id_idx" ON "coupons_rels" USING btree ("products_id");
  CREATE INDEX "coupons_rels_prod_categories_id_idx" ON "coupons_rels" USING btree ("prod_categories_id");
  CREATE INDEX "coupon_redemptions_coupon_idx" ON "coupon_redemptions" USING btree ("coupon_id");
  CREATE INDEX "coupon_redemptions_order_idx" ON "coupon_redemptions" USING btree ("order_id");
  CREATE INDEX "coupon_redemptions_customer_idx" ON "coupon_redemptions" USING btree ("customer_id");
  CREATE INDEX "coupon_redemptions_updated_at_idx" ON "coupon_redemptions" USING btree ("updated_at");
  CREATE INDEX "coupon_redemptions_created_at_idx" ON "coupon_redemptions" USING btree ("created_at");
  CREATE UNIQUE INDEX "coupon_order_idx" ON "coupon_redemptions" USING btree ("coupon_id","order_id");
  CREATE INDEX "coupon_customer_idx" ON "coupon_redemptions" USING btree ("coupon_id","customer_id");
  CREATE INDEX "coupon_status_idx" ON "coupon_redemptions" USING btree ("coupon_id","status");
  CREATE INDEX "order_idx" ON "coupon_redemptions" USING btree ("order_id");
  CREATE INDEX "customer_idx" ON "coupon_redemptions" USING btree ("customer_id");
  CREATE INDEX "held_until_idx" ON "coupon_redemptions" USING btree ("held_until");
  CREATE INDEX "reviews_order_idx" ON "reviews" USING btree ("order_id");
  CREATE INDEX "reviews_customer_idx" ON "reviews" USING btree ("customer_id");
  CREATE INDEX "reviews_merchant_idx" ON "reviews" USING btree ("merchant_id");
  CREATE INDEX "reviews_updated_at_idx" ON "reviews" USING btree ("updated_at");
  CREATE INDEX "reviews_created_at_idx" ON "reviews" USING btree ("created_at");
  CREATE INDEX "app_ratings_order_idx" ON "app_ratings" USING btree ("order_id");
  CREATE UNIQUE INDEX "app_ratings_customer_idx" ON "app_ratings" USING btree ("customer_id");
  CREATE INDEX "app_ratings_updated_at_idx" ON "app_ratings" USING btree ("updated_at");
  CREATE INDEX "app_ratings_created_at_idx" ON "app_ratings" USING btree ("created_at");
  CREATE INDEX "rating_createdAt_idx" ON "app_ratings" USING btree ("rating","created_at");
  CREATE UNIQUE INDEX "app_rating_history_original_rating_id_idx" ON "app_rating_history" USING btree ("original_rating_id");
  CREATE INDEX "app_rating_history_order_idx" ON "app_rating_history" USING btree ("order_id");
  CREATE INDEX "app_rating_history_customer_idx" ON "app_rating_history" USING btree ("customer_id");
  CREATE INDEX "app_rating_history_updated_at_idx" ON "app_rating_history" USING btree ("updated_at");
  CREATE INDEX "app_rating_history_created_at_idx" ON "app_rating_history" USING btree ("created_at");
  CREATE INDEX "customer_original_created_at_idx" ON "app_rating_history" USING btree ("customer_id","original_created_at");
  CREATE UNIQUE INDEX "prod_attributes_slug_idx" ON "prod_attributes" USING btree ("slug");
  CREATE INDEX "prod_attributes_updated_at_idx" ON "prod_attributes" USING btree ("updated_at");
  CREATE INDEX "prod_attributes_created_at_idx" ON "prod_attributes" USING btree ("created_at");
  CREATE INDEX "prod_attribute_terms_attribute_id_idx" ON "prod_attribute_terms" USING btree ("attribute_id_id");
  CREATE INDEX "prod_attribute_terms_updated_at_idx" ON "prod_attribute_terms" USING btree ("updated_at");
  CREATE INDEX "prod_attribute_terms_created_at_idx" ON "prod_attribute_terms" USING btree ("created_at");
  CREATE INDEX "prod_variations_product_id_idx" ON "prod_variations" USING btree ("product_id_id");
  CREATE INDEX "prod_variations_image_idx" ON "prod_variations" USING btree ("image_id");
  CREATE INDEX "prod_variations_updated_at_idx" ON "prod_variations" USING btree ("updated_at");
  CREATE INDEX "prod_variations_created_at_idx" ON "prod_variations" USING btree ("created_at");
  CREATE INDEX "prod_variation_values_variation_id_idx" ON "prod_variation_values" USING btree ("variation_id_id");
  CREATE INDEX "prod_variation_values_attribute_id_idx" ON "prod_variation_values" USING btree ("attribute_id_id");
  CREATE INDEX "prod_variation_values_term_id_idx" ON "prod_variation_values" USING btree ("term_id_id");
  CREATE INDEX "prod_variation_values_updated_at_idx" ON "prod_variation_values" USING btree ("updated_at");
  CREATE INDEX "prod_variation_values_created_at_idx" ON "prod_variation_values" USING btree ("created_at");
  CREATE INDEX "prod_grouped_items_parent_product_id_idx" ON "prod_grouped_items" USING btree ("parent_product_id_id");
  CREATE INDEX "prod_grouped_items_child_product_id_idx" ON "prod_grouped_items" USING btree ("child_product_id_id");
  CREATE INDEX "prod_grouped_items_updated_at_idx" ON "prod_grouped_items" USING btree ("updated_at");
  CREATE INDEX "prod_grouped_items_created_at_idx" ON "prod_grouped_items" USING btree ("created_at");
  CREATE INDEX "merchant_products_merchant_id_idx" ON "merchant_products" USING btree ("merchant_id_id");
  CREATE INDEX "merchant_products_product_id_idx" ON "merchant_products" USING btree ("product_id_id");
  CREATE INDEX "merchant_products_updated_at_idx" ON "merchant_products" USING btree ("updated_at");
  CREATE INDEX "merchant_products_created_at_idx" ON "merchant_products" USING btree ("created_at");
  CREATE INDEX "modifier_groups_product_id_idx" ON "modifier_groups" USING btree ("product_id_id");
  CREATE INDEX "modifier_groups_updated_at_idx" ON "modifier_groups" USING btree ("updated_at");
  CREATE INDEX "modifier_groups_created_at_idx" ON "modifier_groups" USING btree ("created_at");
  CREATE INDEX "modifier_options_modifier_group_id_idx" ON "modifier_options" USING btree ("modifier_group_id_id");
  CREATE INDEX "modifier_options_updated_at_idx" ON "modifier_options" USING btree ("updated_at");
  CREATE INDEX "modifier_options_created_at_idx" ON "modifier_options" USING btree ("created_at");
  CREATE INDEX "variation_modifier_groups_variation_id_idx" ON "variation_modifier_groups" USING btree ("variation_id_id");
  CREATE INDEX "variation_modifier_groups_updated_at_idx" ON "variation_modifier_groups" USING btree ("updated_at");
  CREATE INDEX "variation_modifier_groups_created_at_idx" ON "variation_modifier_groups" USING btree ("created_at");
  CREATE INDEX "variation_id_sort_order_idx" ON "variation_modifier_groups" USING btree ("variation_id_id","sort_order");
  CREATE INDEX "variation_modifier_options_variation_modifier_group_id_idx" ON "variation_modifier_options" USING btree ("variation_modifier_group_id_id");
  CREATE INDEX "variation_modifier_options_updated_at_idx" ON "variation_modifier_options" USING btree ("updated_at");
  CREATE INDEX "variation_modifier_options_created_at_idx" ON "variation_modifier_options" USING btree ("created_at");
  CREATE INDEX "variation_modifier_group_id_sort_order_idx" ON "variation_modifier_options" USING btree ("variation_modifier_group_id_id","sort_order");
  CREATE INDEX "variation_modifier_group_overrides_variation_id_idx" ON "variation_modifier_group_overrides" USING btree ("variation_id_id");
  CREATE INDEX "variation_modifier_group_overrides_base_modifier_group_id_idx" ON "variation_modifier_group_overrides" USING btree ("base_modifier_group_id_id");
  CREATE INDEX "variation_modifier_group_overrides_updated_at_idx" ON "variation_modifier_group_overrides" USING btree ("updated_at");
  CREATE INDEX "variation_modifier_group_overrides_created_at_idx" ON "variation_modifier_group_overrides" USING btree ("created_at");
  CREATE UNIQUE INDEX "variation_id_base_modifier_group_id_idx" ON "variation_modifier_group_overrides" USING btree ("variation_id_id","base_modifier_group_id_id");
  CREATE INDEX "variation_modifier_option_overrides_variation_id_idx" ON "variation_modifier_option_overrides" USING btree ("variation_id_id");
  CREATE INDEX "variation_modifier_option_overrides_base_modifier_option_id_idx" ON "variation_modifier_option_overrides" USING btree ("base_modifier_option_id_id");
  CREATE INDEX "variation_modifier_option_overrides_updated_at_idx" ON "variation_modifier_option_overrides" USING btree ("updated_at");
  CREATE INDEX "variation_modifier_option_overrides_created_at_idx" ON "variation_modifier_option_overrides" USING btree ("created_at");
  CREATE UNIQUE INDEX "variation_id_base_modifier_option_id_idx" ON "variation_modifier_option_overrides" USING btree ("variation_id_id","base_modifier_option_id_id");
  CREATE INDEX "merchant_product_modifier_group_overrides_merchant_product_id_idx" ON "merchant_product_modifier_group_overrides" USING btree ("merchant_product_id_id");
  CREATE INDEX "merchant_product_modifier_group_overrides_base_modifier_group_id_idx" ON "merchant_product_modifier_group_overrides" USING btree ("base_modifier_group_id_id");
  CREATE INDEX "merchant_product_modifier_group_overrides_updated_at_idx" ON "merchant_product_modifier_group_overrides" USING btree ("updated_at");
  CREATE INDEX "merchant_product_modifier_group_overrides_created_at_idx" ON "merchant_product_modifier_group_overrides" USING btree ("created_at");
  CREATE UNIQUE INDEX "merchant_product_id_base_modifier_group_id_idx" ON "merchant_product_modifier_group_overrides" USING btree ("merchant_product_id_id","base_modifier_group_id_id");
  CREATE INDEX "merchant_product_modifier_option_overrides_merchant_product_id_idx" ON "merchant_product_modifier_option_overrides" USING btree ("merchant_product_id_id");
  CREATE INDEX "merchant_product_modifier_option_overrides_base_modifier_option_id_idx" ON "merchant_product_modifier_option_overrides" USING btree ("base_modifier_option_id_id");
  CREATE INDEX "merchant_product_modifier_option_overrides_updated_at_idx" ON "merchant_product_modifier_option_overrides" USING btree ("updated_at");
  CREATE INDEX "merchant_product_modifier_option_overrides_created_at_idx" ON "merchant_product_modifier_option_overrides" USING btree ("created_at");
  CREATE UNIQUE INDEX "merchant_product_id_base_modifier_option_id_idx" ON "merchant_product_modifier_option_overrides" USING btree ("merchant_product_id_id","base_modifier_option_id_id");
  CREATE INDEX "merchant_variation_modifier_group_overrides_merchant_product_id_idx" ON "merchant_variation_modifier_group_overrides" USING btree ("merchant_product_id_id");
  CREATE INDEX "merchant_variation_modifier_group_overrides_variation_id_idx" ON "merchant_variation_modifier_group_overrides" USING btree ("variation_id_id");
  CREATE INDEX "merchant_variation_modifier_group_overrides_base_modifier_group_id_idx" ON "merchant_variation_modifier_group_overrides" USING btree ("base_modifier_group_id_id");
  CREATE INDEX "merchant_variation_modifier_group_overrides_variation_modifier_group_id_idx" ON "merchant_variation_modifier_group_overrides" USING btree ("variation_modifier_group_id_id");
  CREATE INDEX "merchant_variation_modifier_group_overrides_updated_at_idx" ON "merchant_variation_modifier_group_overrides" USING btree ("updated_at");
  CREATE INDEX "merchant_variation_modifier_group_overrides_created_at_idx" ON "merchant_variation_modifier_group_overrides" USING btree ("created_at");
  CREATE UNIQUE INDEX "merchant_product_id_variation_id_base_modifier_group_id_idx" ON "merchant_variation_modifier_group_overrides" USING btree ("merchant_product_id_id","variation_id_id","base_modifier_group_id_id");
  CREATE UNIQUE INDEX "merchant_product_id_variation_id_variation_modifier_group_id_idx" ON "merchant_variation_modifier_group_overrides" USING btree ("merchant_product_id_id","variation_id_id","variation_modifier_group_id_id");
  CREATE INDEX "merchant_variation_modifier_option_overrides_merchant_product_id_idx" ON "merchant_variation_modifier_option_overrides" USING btree ("merchant_product_id_id");
  CREATE INDEX "merchant_variation_modifier_option_overrides_variation_id_idx" ON "merchant_variation_modifier_option_overrides" USING btree ("variation_id_id");
  CREATE INDEX "merchant_variation_modifier_option_overrides_base_modifier_option_id_idx" ON "merchant_variation_modifier_option_overrides" USING btree ("base_modifier_option_id_id");
  CREATE INDEX "merchant_variation_modifier_option_overrides_variation_modifier_option_id_idx" ON "merchant_variation_modifier_option_overrides" USING btree ("variation_modifier_option_id_id");
  CREATE INDEX "merchant_variation_modifier_option_overrides_updated_at_idx" ON "merchant_variation_modifier_option_overrides" USING btree ("updated_at");
  CREATE INDEX "merchant_variation_modifier_option_overrides_created_at_idx" ON "merchant_variation_modifier_option_overrides" USING btree ("created_at");
  CREATE UNIQUE INDEX "merchant_product_id_variation_id_base_modifier_option_id_idx" ON "merchant_variation_modifier_option_overrides" USING btree ("merchant_product_id_id","variation_id_id","base_modifier_option_id_id");
  CREATE UNIQUE INDEX "merchant_product_id_variation_id_variation_modifier_option_id_idx" ON "merchant_variation_modifier_option_overrides" USING btree ("merchant_product_id_id","variation_id_id","variation_modifier_option_id_id");
  CREATE UNIQUE INDEX "prod_tags_slug_idx" ON "prod_tags" USING btree ("slug");
  CREATE INDEX "prod_tags_parent_tag_id_idx" ON "prod_tags" USING btree ("parent_tag_id_id");
  CREATE INDEX "prod_tags_updated_at_idx" ON "prod_tags" USING btree ("updated_at");
  CREATE INDEX "prod_tags_created_at_idx" ON "prod_tags" USING btree ("created_at");
  CREATE UNIQUE INDEX "tag_groups_slug_idx" ON "tag_groups" USING btree ("slug");
  CREATE INDEX "tag_groups_updated_at_idx" ON "tag_groups" USING btree ("updated_at");
  CREATE INDEX "tag_groups_created_at_idx" ON "tag_groups" USING btree ("created_at");
  CREATE INDEX "tag_group_memberships_tag_group_id_idx" ON "tag_group_memberships" USING btree ("tag_group_id_id");
  CREATE INDEX "tag_group_memberships_tag_id_idx" ON "tag_group_memberships" USING btree ("tag_id_id");
  CREATE INDEX "tag_group_memberships_updated_at_idx" ON "tag_group_memberships" USING btree ("updated_at");
  CREATE INDEX "tag_group_memberships_created_at_idx" ON "tag_group_memberships" USING btree ("created_at");
  CREATE INDEX "recent_views_user_idx" ON "recent_views" USING btree ("user_id");
  CREATE INDEX "recent_views_merchant_idx" ON "recent_views" USING btree ("merchant_id");
  CREATE INDEX "recent_views_merchant_product_idx" ON "recent_views" USING btree ("merchant_product_id");
  CREATE INDEX "recent_views_product_idx" ON "recent_views" USING btree ("product_id");
  CREATE UNIQUE INDEX "recent_views_composite_key_idx" ON "recent_views" USING btree ("composite_key");
  CREATE INDEX "recent_views_updated_at_idx" ON "recent_views" USING btree ("updated_at");
  CREATE INDEX "recent_views_created_at_idx" ON "recent_views" USING btree ("created_at");
  CREATE INDEX "user_lastViewedAt_idx" ON "recent_views" USING btree ("user_id","last_viewed_at");
  CREATE INDEX "user_itemType_lastViewedAt_idx" ON "recent_views" USING btree ("user_id","item_type","last_viewed_at");
  CREATE INDEX "wishlists_user_idx" ON "wishlists" USING btree ("user_id");
  CREATE INDEX "wishlists_merchant_idx" ON "wishlists" USING btree ("merchant_id");
  CREATE INDEX "wishlists_merchant_product_idx" ON "wishlists" USING btree ("merchant_product_id");
  CREATE INDEX "wishlists_updated_at_idx" ON "wishlists" USING btree ("updated_at");
  CREATE INDEX "wishlists_created_at_idx" ON "wishlists" USING btree ("created_at");
  CREATE UNIQUE INDEX "user_merchant_idx" ON "wishlists" USING btree ("user_id","merchant_id");
  CREATE UNIQUE INDEX "user_merchantProduct_idx" ON "wishlists" USING btree ("user_id","merchant_product_id");
  CREATE INDEX "user_createdAt_idx" ON "wishlists" USING btree ("user_id","created_at");
  CREATE INDEX "payload_jobs_log_order_idx" ON "payload_jobs_log" USING btree ("_order");
  CREATE INDEX "payload_jobs_log_parent_id_idx" ON "payload_jobs_log" USING btree ("_parent_id");
  CREATE INDEX "payload_jobs_completed_at_idx" ON "payload_jobs" USING btree ("completed_at");
  CREATE INDEX "payload_jobs_total_tried_idx" ON "payload_jobs" USING btree ("total_tried");
  CREATE INDEX "payload_jobs_has_error_idx" ON "payload_jobs" USING btree ("has_error");
  CREATE INDEX "payload_jobs_task_slug_idx" ON "payload_jobs" USING btree ("task_slug");
  CREATE INDEX "payload_jobs_queue_idx" ON "payload_jobs" USING btree ("queue");
  CREATE INDEX "payload_jobs_wait_until_idx" ON "payload_jobs" USING btree ("wait_until");
  CREATE INDEX "payload_jobs_processing_idx" ON "payload_jobs" USING btree ("processing");
  CREATE INDEX "payload_jobs_updated_at_idx" ON "payload_jobs" USING btree ("updated_at");
  CREATE INDEX "payload_jobs_created_at_idx" ON "payload_jobs" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_customers_id_idx" ON "payload_locked_documents_rels" USING btree ("customers_id");
  CREATE INDEX "payload_locked_documents_rels_admins_id_idx" ON "payload_locked_documents_rels" USING btree ("admins_id");
  CREATE INDEX "payload_locked_documents_rels_user_events_id_idx" ON "payload_locked_documents_rels" USING btree ("user_events_id");
  CREATE INDEX "payload_locked_documents_rels_recent_searches_id_idx" ON "payload_locked_documents_rels" USING btree ("recent_searches_id");
  CREATE INDEX "payload_locked_documents_rels_emergency_contacts_id_idx" ON "payload_locked_documents_rels" USING btree ("emergency_contacts_id");
  CREATE INDEX "payload_locked_documents_rels_addresses_id_idx" ON "payload_locked_documents_rels" USING btree ("addresses_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_posts_id_idx" ON "payload_locked_documents_rels" USING btree ("posts_id");
  CREATE INDEX "payload_locked_documents_rels_notification_templates_id_idx" ON "payload_locked_documents_rels" USING btree ("notification_templates_id");
  CREATE INDEX "payload_locked_documents_rels_notification_events_id_idx" ON "payload_locked_documents_rels" USING btree ("notification_events_id");
  CREATE INDEX "payload_locked_documents_rels_user_notifications_id_idx" ON "payload_locked_documents_rels" USING btree ("user_notifications_id");
  CREATE INDEX "payload_locked_documents_rels_business_zones_id_idx" ON "payload_locked_documents_rels" USING btree ("business_zones_id");
  CREATE INDEX "payload_locked_documents_rels_vendors_id_idx" ON "payload_locked_documents_rels" USING btree ("vendors_id");
  CREATE INDEX "payload_locked_documents_rels_merchants_id_idx" ON "payload_locked_documents_rels" USING btree ("merchants_id");
  CREATE INDEX "payload_locked_documents_rels_merchant_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("merchant_categories_id");
  CREATE INDEX "payload_locked_documents_rels_prod_categories_id_idx" ON "payload_locked_documents_rels" USING btree ("prod_categories_id");
  CREATE INDEX "payload_locked_documents_rels_products_id_idx" ON "payload_locked_documents_rels" USING btree ("products_id");
  CREATE INDEX "payload_locked_documents_rels_cart_items_id_idx" ON "payload_locked_documents_rels" USING btree ("cart_items_id");
  CREATE INDEX "payload_locked_documents_rels_orders_id_idx" ON "payload_locked_documents_rels" USING btree ("orders_id");
  CREATE INDEX "payload_locked_documents_rels_order_items_id_idx" ON "payload_locked_documents_rels" USING btree ("order_items_id");
  CREATE INDEX "payload_locked_documents_rels_transactions_id_idx" ON "payload_locked_documents_rels" USING btree ("transactions_id");
  CREATE INDEX "payload_locked_documents_rels_refunds_id_idx" ON "payload_locked_documents_rels" USING btree ("refunds_id");
  CREATE INDEX "payload_locked_documents_rels_customer_wallets_id_idx" ON "payload_locked_documents_rels" USING btree ("customer_wallets_id");
  CREATE INDEX "payload_locked_documents_rels_wallet_topups_id_idx" ON "payload_locked_documents_rels" USING btree ("wallet_topups_id");
  CREATE INDEX "payload_locked_documents_rels_wallet_ledger_entries_id_idx" ON "payload_locked_documents_rels" USING btree ("wallet_ledger_entries_id");
  CREATE INDEX "payload_locked_documents_rels_order_tracking_id_idx" ON "payload_locked_documents_rels" USING btree ("order_tracking_id");
  CREATE INDEX "payload_locked_documents_rels_order_discounts_id_idx" ON "payload_locked_documents_rels" USING btree ("order_discounts_id");
  CREATE INDEX "payload_locked_documents_rels_coupons_id_idx" ON "payload_locked_documents_rels" USING btree ("coupons_id");
  CREATE INDEX "payload_locked_documents_rels_coupon_redemptions_id_idx" ON "payload_locked_documents_rels" USING btree ("coupon_redemptions_id");
  CREATE INDEX "payload_locked_documents_rels_reviews_id_idx" ON "payload_locked_documents_rels" USING btree ("reviews_id");
  CREATE INDEX "payload_locked_documents_rels_app_ratings_id_idx" ON "payload_locked_documents_rels" USING btree ("app_ratings_id");
  CREATE INDEX "payload_locked_documents_rels_app_rating_history_id_idx" ON "payload_locked_documents_rels" USING btree ("app_rating_history_id");
  CREATE INDEX "payload_locked_documents_rels_prod_attributes_id_idx" ON "payload_locked_documents_rels" USING btree ("prod_attributes_id");
  CREATE INDEX "payload_locked_documents_rels_prod_attribute_terms_id_idx" ON "payload_locked_documents_rels" USING btree ("prod_attribute_terms_id");
  CREATE INDEX "payload_locked_documents_rels_prod_variations_id_idx" ON "payload_locked_documents_rels" USING btree ("prod_variations_id");
  CREATE INDEX "payload_locked_documents_rels_prod_variation_values_id_idx" ON "payload_locked_documents_rels" USING btree ("prod_variation_values_id");
  CREATE INDEX "payload_locked_documents_rels_prod_grouped_items_id_idx" ON "payload_locked_documents_rels" USING btree ("prod_grouped_items_id");
  CREATE INDEX "payload_locked_documents_rels_merchant_products_id_idx" ON "payload_locked_documents_rels" USING btree ("merchant_products_id");
  CREATE INDEX "payload_locked_documents_rels_modifier_groups_id_idx" ON "payload_locked_documents_rels" USING btree ("modifier_groups_id");
  CREATE INDEX "payload_locked_documents_rels_modifier_options_id_idx" ON "payload_locked_documents_rels" USING btree ("modifier_options_id");
  CREATE INDEX "payload_locked_documents_rels_variation_modifier_groups_id_idx" ON "payload_locked_documents_rels" USING btree ("variation_modifier_groups_id");
  CREATE INDEX "payload_locked_documents_rels_variation_modifier_options_id_idx" ON "payload_locked_documents_rels" USING btree ("variation_modifier_options_id");
  CREATE INDEX "payload_locked_documents_rels_variation_modifier_group_overrides_id_idx" ON "payload_locked_documents_rels" USING btree ("variation_modifier_group_overrides_id");
  CREATE INDEX "payload_locked_documents_rels_variation_modifier_option_overrides_id_idx" ON "payload_locked_documents_rels" USING btree ("variation_modifier_option_overrides_id");
  CREATE INDEX "payload_locked_documents_rels_merchant_product_modifier_group_overrides_id_idx" ON "payload_locked_documents_rels" USING btree ("merchant_product_modifier_group_overrides_id");
  CREATE INDEX "payload_locked_documents_rels_merchant_product_modifier_option_overrides_id_idx" ON "payload_locked_documents_rels" USING btree ("merchant_product_modifier_option_overrides_id");
  CREATE INDEX "payload_locked_documents_rels_merchant_variation_modifier_group_overrides_id_idx" ON "payload_locked_documents_rels" USING btree ("merchant_variation_modifier_group_overrides_id");
  CREATE INDEX "payload_locked_documents_rels_merchant_variation_modifier_option_overrides_id_idx" ON "payload_locked_documents_rels" USING btree ("merchant_variation_modifier_option_overrides_id");
  CREATE INDEX "payload_locked_documents_rels_prod_tags_id_idx" ON "payload_locked_documents_rels" USING btree ("prod_tags_id");
  CREATE INDEX "payload_locked_documents_rels_tag_groups_id_idx" ON "payload_locked_documents_rels" USING btree ("tag_groups_id");
  CREATE INDEX "payload_locked_documents_rels_tag_group_memberships_id_idx" ON "payload_locked_documents_rels" USING btree ("tag_group_memberships_id");
  CREATE INDEX "payload_locked_documents_rels_recent_views_id_idx" ON "payload_locked_documents_rels" USING btree ("recent_views_id");
  CREATE INDEX "payload_locked_documents_rels_wishlists_id_idx" ON "payload_locked_documents_rels" USING btree ("wishlists_id");
  CREATE INDEX "payload_locked_documents_rels_payload_jobs_id_idx" ON "payload_locked_documents_rels" USING btree ("payload_jobs_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");`)

  await db.execute(sql`
    CREATE TABLE "public"."calsiter_schema_bootstrap" (
      "id" integer PRIMARY KEY CHECK ("id" = 1),
      "schema_version" varchar NOT NULL,
      "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    INSERT INTO "public"."calsiter_schema_bootstrap" ("id", "schema_version")
    VALUES (1, '20261223_081403_calsiter_empty_database_baseline');
  `)
}

export async function down(): Promise<void> {
  throw new Error('The initial CMS schema baseline cannot be rolled back safely.')
}