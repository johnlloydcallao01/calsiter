import type { Payload } from 'payload'
import type { Merchant, Vendor } from '../payload-types'

// Type for database query results
interface DatabaseQueryResult {
  rows: DatabaseRow[]
}

interface CountQueryResult {
  rows: Array<{ total_count: string }>
}

// Type for database row from merchants query
interface DatabaseRow {
  id: number  // Changed from string to number to match Merchant interface
  outlet_name: string
  outlet_code: string
  merchant_latitude: number
  merchant_longitude: number
  is_active: boolean
  is_accepting_orders: boolean
  vacation_mode: boolean
  vacation_mode_ends_at: string | null
  timezone: string | null
  operational_status: string
  updated_at: string
  created_at: string
  vendor_id: number  // Changed from string to number to match Vendor interface
  distance_meters: string
  vendor_business_name: string
  vendor_average_rating: number
  vendor_total_orders: number
  vendor_cuisine_types: unknown
  // Merchant thumbnail media fields
  merchant_thumbnail_id: number | null
  merchant_thumbnail_cloudinary_public_id: string | null
  merchant_thumbnail_cloudinary_url: string | null
  merchant_thumbnail_url: string | null
  merchant_thumbnail_thumbnail_url: string | null
  merchant_thumbnail_filename: string | null
  merchant_thumbnail_alt: string | null
  // Merchant storefront media fields
  merchant_storefront_id: number | null
  merchant_storefront_cloudinary_public_id: string | null
  merchant_storefront_cloudinary_url: string | null
  merchant_storefront_url: string | null
  merchant_storefront_thumbnail_url: string | null
  merchant_storefront_filename: string | null
  merchant_storefront_alt: string | null
  // Vendor logo media fields
  vendor_logo_id: number | null
  vendor_logo_cloudinary_public_id: string | null
  vendor_logo_cloudinary_url: string | null
  vendor_logo_url: string | null
  vendor_logo_thumbnail_url: string | null
  vendor_logo_filename: string | null
  vendor_logo_alt: string | null
  total_count: string
}

// Type for geospatial query results with vendor relationship
type MerchantWithDistance = Merchant & {
  distanceMeters: number
  distanceKm: number
  vendor: Vendor // Ensure vendor is populated for rating access
}

/**
 * Provides PostGIS-based distance queries for nearby merchant display.
 */
export class GeospatialService {
  private payload: Payload

  constructor(payload: Payload) {
    this.payload = payload
  }

  /**
   * Validate coordinate values
   */
  private isValidCoordinate(latitude: number, longitude: number): boolean {
    return (
      typeof latitude === 'number' &&
      typeof longitude === 'number' &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180 &&
      !isNaN(latitude) &&
      !isNaN(longitude)
    )
  }

  /**
   * Find merchants within radius using PostGIS distance calculation
   * This method uses PostGIS ST_Distance for accurate spatial queries
   * Designed for location-based display.
   */
  async findMerchantsWithinRadiusPostGIS(params: {
    latitude: number
    longitude: number
    radiusMeters: number
    limit?: number
    offset?: number
    categoryId?: number
    includeTotalCount?: boolean
    onTiming?: (phase: string, durationMs: number, counts?: Record<string, number>) => void
  }) {
    const {
      latitude,
      longitude,
      radiusMeters,
      limit = 20,
      offset = 0,
      categoryId,
      includeTotalCount = true,
      onTiming,
    } = params
    const startTime = Date.now()

    // Validate coordinates
    if (!this.isValidCoordinate(latitude, longitude)) {
      throw new Error('Invalid coordinates provided')
    }

    // Validate search radius (max 100km for performance)
    if (radiusMeters > 100000) {
      throw new Error('Search radius cannot exceed 100km')
    }

    try {
      // Create customer point for PostGIS query
      const customerPoint = `ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)`

      // Execute query using PostGIS geometry operations
      // Project only fields consumed by the location-display response. The
      // window count preserves exact pagination totals without a second scan.
      // Add proper validation for GeoJSON data
      const sqlStartTime = Date.now()
      let result: DatabaseQueryResult | undefined
      let emptyPageCount: CountQueryResult | null = null
      try {
        const queryResult = (await this.payload.db.drizzle.execute(`
        SELECT 
          m.id,
          m.outlet_name,
          m.outlet_code,
          m.merchant_latitude,
          m.merchant_longitude,
          m.is_active,
          m.is_accepting_orders,
          m.vacation_mode,
          m.vacation_mode_ends_at,
          m.operational_status,
          m.timezone,
          m.created_at,
          m.updated_at,
          ST_Distance(
            ST_Transform(ST_SetSRID(ST_MakePoint(m.merchant_longitude, m.merchant_latitude), 4326), 3857),
            ST_Transform(${customerPoint}, 3857)
          ) as distance_meters,
          ${includeTotalCount ? 'COUNT(*) OVER() as total_count,' : ''}
          v.id as vendor_id,
          v.business_name as vendor_business_name,
          v.average_rating as vendor_average_rating,
          v.total_orders as vendor_total_orders,
          v.cuisine_types as vendor_cuisine_types,
          -- Merchant Categories (IDs)
          COALESCE(
            (
              SELECT json_agg(DISTINCT mc2.id)
              FROM merchants_rels mr2
              LEFT JOIN merchant_categories mc2 ON mc2.id = mr2.merchant_categories_id
              WHERE mr2.parent_id = m.id AND mr2.path = 'merchant_categories'
            ), '[]'::json
          ) as merchant_category_ids,
          -- Merchant thumbnail media
          mt.id as merchant_thumbnail_id,
          mt.cloudinary_public_id as merchant_thumbnail_cloudinary_public_id,
          mt.cloudinary_u_r_l as merchant_thumbnail_cloudinary_url,
          mt.url as merchant_thumbnail_url,
          mt.thumbnail_u_r_l as merchant_thumbnail_thumbnail_url,
          mt.filename as merchant_thumbnail_filename,
          mt.alt as merchant_thumbnail_alt,
          -- Merchant storefront media
          ms.id as merchant_storefront_id,
          ms.cloudinary_public_id as merchant_storefront_cloudinary_public_id,
          ms.cloudinary_u_r_l as merchant_storefront_cloudinary_url,
          ms.url as merchant_storefront_url,
          ms.thumbnail_u_r_l as merchant_storefront_thumbnail_url,
          ms.filename as merchant_storefront_filename,
          ms.alt as merchant_storefront_alt,
          -- Vendor logo media
          vl.id as vendor_logo_id,
          vl.cloudinary_public_id as vendor_logo_cloudinary_public_id,
          vl.cloudinary_u_r_l as vendor_logo_cloudinary_url,
          vl.url as vendor_logo_url,
          vl.thumbnail_u_r_l as vendor_logo_thumbnail_url,
          vl.filename as vendor_logo_filename,
          vl.alt as vendor_logo_alt
        FROM merchants m
        LEFT JOIN vendors v ON m.vendor_id = v.id
        LEFT JOIN business_zones bz ON m.business_zone_id = bz.id
        LEFT JOIN media mt ON m.media_thumbnail_id = mt.id
        LEFT JOIN media ms ON m.media_store_front_image_id = ms.id
        LEFT JOIN media vl ON v.logo_id = vl.id
        WHERE 
          m.merchant_latitude IS NOT NULL
          AND m.merchant_longitude IS NOT NULL
          AND m.merchant_coordinates IS NOT NULL
          AND m.merchant_coordinates::text != 'null'
          AND m.merchant_coordinates ? 'type'
          AND m.merchant_coordinates ? 'coordinates'
          AND m.merchant_coordinates->>'type' = 'Point'
          AND jsonb_array_length(m.merchant_coordinates->'coordinates') = 2
          AND m.is_active = true
          AND m.is_accepting_orders = true
          AND v.is_active = true
          AND (m.business_zone_id IS NULL OR bz.is_active = true)
          AND ST_DWithin(
            ST_Transform(ST_SetSRID(ST_MakePoint(m.merchant_longitude, m.merchant_latitude), 4326), 3857),
            ST_Transform(${customerPoint}, 3857),
            ${radiusMeters}
          )
          ${categoryId ? `AND EXISTS (
            SELECT 1 FROM merchants_rels mr2
            WHERE mr2.parent_id = m.id
              AND mr2.path = 'merchant_categories'
              AND mr2.merchant_categories_id = ${categoryId}
          )` : ''}
        ORDER BY 
          ST_Transform(ST_SetSRID(ST_MakePoint(m.merchant_longitude, m.merchant_latitude), 4326), 3857)
          <-> ST_Transform(${customerPoint}, 3857)
        LIMIT ${limit}
        OFFSET ${offset};
      `)) as DatabaseQueryResult
        result = queryResult

        if (includeTotalCount && queryResult.rows.length === 0) {
          emptyPageCount = (await this.payload.db.drizzle.execute(`
            SELECT COUNT(*) as total_count
            FROM merchants m
            LEFT JOIN vendors v ON m.vendor_id = v.id
            LEFT JOIN business_zones bz ON m.business_zone_id = bz.id
            WHERE
              m.merchant_latitude IS NOT NULL
              AND m.merchant_longitude IS NOT NULL
              AND m.merchant_coordinates IS NOT NULL
              AND m.merchant_coordinates::text != 'null'
              AND m.merchant_coordinates ? 'type'
              AND m.merchant_coordinates ? 'coordinates'
              AND m.merchant_coordinates->>'type' = 'Point'
              AND jsonb_array_length(m.merchant_coordinates->'coordinates') = 2
              AND m.is_active = true
              AND m.is_accepting_orders = true
              AND v.is_active = true
              AND (m.business_zone_id IS NULL OR bz.is_active = true)
              AND ST_DWithin(
                ST_Transform(ST_SetSRID(ST_MakePoint(m.merchant_longitude, m.merchant_latitude), 4326), 3857),
                ST_Transform(${customerPoint}, 3857),
                ${radiusMeters}
              )
              ${categoryId ? `AND EXISTS (
                SELECT 1 FROM merchants_rels mr2
                WHERE mr2.parent_id = m.id
                  AND mr2.path = 'merchant_categories'
                  AND mr2.merchant_categories_id = ${categoryId}
              )` : ''};
          `)) as CountQueryResult
        }
      } finally {
        onTiming?.('geospatial_sql', Date.now() - sqlStartTime, {
          rowCount: result?.rows.length ?? 0,
          countFallback: emptyPageCount ? 1 : 0,
        })
      }

      // Transform results to match expected format
      const resultRows = result?.rows ?? []
      const mappingStartTime = Date.now()
      const merchantsWithDistance: MerchantWithDistance[] = resultRows.map((row: DatabaseRow) => {
        const distanceMeters = parseFloat(row.distance_meters)
        const merchantCategoryIdsRaw = (row as unknown as { merchant_category_ids?: unknown }).merchant_category_ids
        const merchantCategoryIds = Array.isArray(merchantCategoryIdsRaw) ? merchantCategoryIdsRaw.filter(id => typeof id === 'number') as number[] : []
        
        return {
          id: row.id,
          outletName: row.outlet_name,
          outletCode: row.outlet_code,
          merchant_latitude: row.merchant_latitude,
          merchant_longitude: row.merchant_longitude,
          isActive: row.is_active,
          isAcceptingOrders: row.is_accepting_orders,
          vacationMode: row.vacation_mode === true,
          vacationModeEndsAt: row.vacation_mode_ends_at ?? null,
          operationalStatus: row.operational_status,
          vendor_id: row.vendor_id,
          timezone: row.timezone || 'Asia/Manila',
          createdAt: row.created_at,
          updatedAt: row.updated_at,
          // Media information
          media: {
            thumbnail: row.merchant_thumbnail_id ? {
              id: row.merchant_thumbnail_id,
              cloudinary_public_id: row.merchant_thumbnail_cloudinary_public_id,
              cloudinary_url: row.merchant_thumbnail_cloudinary_url,
              url: row.merchant_thumbnail_url,
              thumbnail_url: row.merchant_thumbnail_thumbnail_url,
              filename: row.merchant_thumbnail_filename,
              alt: row.merchant_thumbnail_alt
            } : null,
            storeFrontImage: row.merchant_storefront_id ? {
              id: row.merchant_storefront_id,
              cloudinary_public_id: row.merchant_storefront_cloudinary_public_id,
              cloudinary_url: row.merchant_storefront_cloudinary_url,
              url: row.merchant_storefront_url,
              thumbnail_url: row.merchant_storefront_thumbnail_url,
              filename: row.merchant_storefront_filename,
              alt: row.merchant_storefront_alt
            } : null
          },
          // Distance information
          distanceMeters,
          distanceKm: distanceMeters / 1000,
          merchant_categories: merchantCategoryIds,
          // Vendor information
          vendor: {
            id: row.vendor_id,
            businessName: row.vendor_business_name,
            average_rating: row.vendor_average_rating,
            total_orders: row.vendor_total_orders,
            cuisineTypes: row.vendor_cuisine_types,
            logo: row.vendor_logo_id ? {
              id: row.vendor_logo_id,
              cloudinary_public_id: row.vendor_logo_cloudinary_public_id,
              cloudinary_url: row.vendor_logo_cloudinary_url,
              url: row.vendor_logo_url,
              thumbnail_url: row.vendor_logo_thumbnail_url,
              filename: row.vendor_logo_filename,
              alt: row.vendor_logo_alt
            } : null
          } as unknown as Vendor
          } as MerchantWithDistance
      })

      onTiming?.('geospatial_mapping', Date.now() - mappingStartTime, { rowCount: merchantsWithDistance.length })
      const totalCount = includeTotalCount
          ? parseInt(resultRows[0]?.total_count || emptyPageCount?.rows[0]?.total_count || '0', 10)
          : merchantsWithDistance.length
      const endTime = Date.now()
      const queryTime = endTime - startTime

      return {
        merchants: merchantsWithDistance,
        totalCount,
        pagination: {
          totalDocs: totalCount,
          limit,
          totalPages: Math.ceil(totalCount / limit),
          page: Math.floor(offset / limit) + 1,
          pagingCounter: offset + 1,
          hasPrevPage: offset > 0,
          hasNextPage: offset + limit < totalCount,
          prevPage: offset > 0 ? Math.floor((offset - limit) / limit) + 1 : null,
          nextPage: offset + limit < totalCount ? Math.floor((offset + limit) / limit) + 1 : null,
        },
        performance: {
          queryTimeMs: queryTime,
          searchRadius: radiusMeters,
          withinSearchRadius: merchantsWithDistance.length,
          proximityScore: merchantsWithDistance.length > 0 
            ? merchantsWithDistance.reduce((sum, m) => sum + (1 / (m.distanceKm + 1)), 0) / merchantsWithDistance.length 
            : 0,
          optimizationUsed: 'postgis_spatial_index'
        }
      }

    } catch (error) {
      console.error('🚨 Error in findMerchantsWithinRadiusPostGIS:', {
        errorType: error instanceof Error ? error.name : 'UnknownError',
      })
      throw new Error(`Failed to find merchants using PostGIS: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Get performance metrics for monitoring
   */
  async getPerformanceMetrics() {
    try {
      const metrics = await this.payload.find({
        collection: 'merchants',
        where: {
          isActive: { equals: true }
        },
        limit: 0, // Just get count
      })

      return {
        totalActiveMerchants: metrics.totalDocs,
        timestamp: new Date().toISOString(),
        // Add more metrics as needed
      }
    } catch (error) {
      console.error('Error getting performance metrics:', error)
      return null
    }
  }
}

export default GeospatialService
