/**
 * Shared query keys — a single source of truth for active client apps,
 * preventing cache divergence and duplicate resource caching.
 */
export const QUERY_KEYS = {
  adminDashboard: ['admin', 'dashboard', 'overview'] as const,
  adminDashboardOverview: ['admin', 'dashboard', 'overview', 'v1'] as const,
  adminDashboardMetrics: ['admin', 'dashboard', 'overview', 'metrics'] as const,
  adminDashboardCharts: ['admin', 'dashboard', 'overview', 'charts'] as const,
  adminDashboardTables: ['admin', 'dashboard', 'overview', 'tables'] as const,
  adminAnalytics: (params?: string) =>
    ['admin', 'dashboard', 'analytics', params ?? 'default'] as const,
  adminAnalyticsOverview: (params?: string) =>
    ['admin', 'dashboard', 'analytics', 'overview', params ?? 'default'] as const,
  adminAnalyticsSummary: (params?: string) =>
    ['admin', 'dashboard', 'analytics', 'summary', params ?? 'default'] as const,
  adminAnalyticsCharts: (params?: string) =>
    ['admin', 'dashboard', 'analytics', 'charts', params ?? 'default'] as const,
  adminAnalyticsTops: (params?: string) =>
    ['admin', 'dashboard', 'analytics', 'tops', params ?? 'default'] as const,
  adminReports: (range?: string) =>
    ['admin', 'dashboard', 'reports', range ?? 'default'] as const,
  adminReportsOverview: (range?: string) =>
    ['admin', 'dashboard', 'reports', 'overview', range ?? 'default'] as const,
  adminReportsSummary: (range?: string) =>
    ['admin', 'dashboard', 'reports', 'summary', range ?? 'default'] as const,
  adminReportsFinancial: (range?: string) =>
    ['admin', 'dashboard', 'reports', 'financial', range ?? 'default'] as const,
  adminReportsCatalog: (range?: string) =>
    ['admin', 'dashboard', 'reports', 'catalog', range ?? 'default'] as const,
  adminVendors: (params?: string) =>
    ['admin', 'vendors', params ?? 'default'] as const,
  adminVendorPayouts: (params?: string) =>
    ['admin', 'vendors', 'payouts', params ?? 'default'] as const,
  adminVendorPayoutsOverview: (params?: string) =>
    ['admin', 'vendors', 'payouts', 'overview', params ?? 'default'] as const,
  adminVendorPayoutsSummary: (params?: string) =>
    ['admin', 'vendors', 'payouts', 'summary', params ?? 'default'] as const,
  adminVendorPayoutsRows: (params?: string) =>
    ['admin', 'vendors', 'payouts', 'rows', params ?? 'default'] as const,
  adminVendorPayoutsDaily: (params?: string) =>
    ['admin', 'vendors', 'payouts', 'daily', params ?? 'default'] as const,
  adminMerchants: (params?: string) =>
    ['admin', 'merchants', params ?? 'default'] as const,
  adminMerchantCategories: (params?: string) =>
    ['admin', 'merchant-categories', params ?? 'default'] as const,
  adminProductCategories: (params?: string) =>
    ['admin', 'product-categories', params ?? 'default'] as const,
  adminMerchantProducts: (params?: string) =>
    ['admin', 'merchant-products', params ?? 'default'] as const,
  adminOrders: (params?: string) =>
    ['admin', 'orders', params ?? 'default'] as const,
  adminRefunds: (params?: string) =>
    ['admin', 'refunds', params ?? 'default'] as const,
  adminOrderItems: (params?: string) =>
    ['admin', 'order-items', params ?? 'default'] as const,
  adminCoupons: (params?: string) =>
    ['admin', 'coupons', params ?? 'default'] as const,
  adminCouponRedemptions: (params?: string) =>
    ['admin', 'coupons', 'redemptions', params ?? 'default'] as const,
  adminCustomers: (params?: string) =>
    ['admin', 'customers', params ?? 'default'] as const,
  adminCustomerAddresses: (params?: string) =>
    ['admin', 'customers', 'addresses', params ?? 'default'] as const,
  adminEmergencyContacts: (params?: string) =>
    ['admin', 'customers', 'emergency-contacts', params ?? 'default'] as const,
  adminActivity: (activity: string, params?: string) =>
    ['admin', 'activity', activity, params ?? 'default'] as const,
  adminMediaLibrary: (params?: string) =>
    ['admin', 'media-library', params ?? 'default'] as const,
  adminPosts: (params?: string) =>
    ['admin', 'posts', params ?? 'default'] as const,
  adminProfile: (params?: string) =>
    ['admin', 'profile', params ?? 'default'] as const,
  adminUsers: (params?: string) =>
    ['admin', 'users', params ?? 'default'] as const,
  adminUserDependencies: (userId: string | number) =>
    ['admin', 'users', 'dependencies', String(userId)] as const,
  adminConfiguration: (params?: string) =>
    ['admin', 'configuration', params ?? 'default'] as const,
  adminSecurity: (params?: string) =>
    ['admin', 'security', params ?? 'default'] as const,
  adminAudit: (params?: string) =>
    ['admin', 'audit', params ?? 'default'] as const,
  adminCatalogAttributes: (params?: string) =>
    ['admin', 'catalog', 'attributes', params ?? 'default'] as const,
  adminCatalogAttributeTerms: (params?: string) =>
    ['admin', 'catalog', 'attribute-terms', params ?? 'default'] as const,
  adminCatalogVariations: (params?: string) =>
    ['admin', 'catalog', 'variations', params ?? 'default'] as const,
  adminCatalogVariationValues: (params?: string) =>
    ['admin', 'catalog', 'variation-values', params ?? 'default'] as const,
  adminCatalogModifierGroups: (params?: string) =>
    ['admin', 'catalog', 'modifier-groups', params ?? 'default'] as const,
  adminCatalogModifierOptions: (params?: string) =>
    ['admin', 'catalog', 'modifier-options', params ?? 'default'] as const,
  adminCatalogVariationModifierGroups: (params?: string) =>
    ['admin', 'catalog', 'variation-modifier-groups', params ?? 'default'] as const,
  adminCatalogVariationModifierOptions: (params?: string) =>
    ['admin', 'catalog', 'variation-modifier-options', params ?? 'default'] as const,
  adminCatalogVariationModifierOptionOverrides: (params?: string) =>
    ['admin', 'catalog', 'variation-modifier-option-overrides', params ?? 'default'] as const,
  adminCatalogTags: (params?: string) =>
    ['admin', 'catalog', 'tags', params ?? 'default'] as const,
  adminCatalogTagGroups: (params?: string) =>
    ['admin', 'catalog', 'tag-groups', params ?? 'default'] as const,
  adminCatalogGroupedItems: (params?: string) =>
    ['admin', 'catalog', 'grouped-items', params ?? 'default'] as const,
  adminCatalogMerchantProductModifierGroupOverrides: (params?: string) =>
    ['admin', 'catalog', 'merchant-product-modifier-group-overrides', params ?? 'default'] as const,
  adminCatalogMerchantProductModifierOptionOverrides: (params?: string) =>
    ['admin', 'catalog', 'merchant-product-modifier-option-overrides', params ?? 'default'] as const,
  adminCatalogVariationModifierGroupOverrides: (params?: string) =>
    ['admin', 'catalog', 'variation-modifier-group-overrides', params ?? 'default'] as const,
  adminCatalogMerchantVariationModifierGroupOverrides: (params?: string) =>
    ['admin', 'catalog', 'merchant-variation-modifier-group-overrides', params ?? 'default'] as const,
  adminCatalogMerchantVariationModifierOptionOverrides: (params?: string) =>
    ['admin', 'catalog', 'merchant-variation-modifier-option-overrides', params ?? 'default'] as const,
  adminProducts: (params?: string) =>
    ['admin', 'products', params ?? 'default'] as const,
  merchantDashboard: (merchantId?: string) =>
    ['merchant', 'dashboard', merchantId ?? 'me'] as const,
  merchantDashboardMetrics: ['merchant', 'dashboard', 'overview', 'metrics'] as const,
  merchantDashboardCharts: ['merchant', 'dashboard', 'overview', 'charts'] as const,
  merchantDashboardTables: ['merchant', 'dashboard', 'overview', 'tables'] as const,
  merchantAnalytics: (params?: string) =>
    ['merchant', 'analytics', params ?? 'default'] as const,
  merchantAnalyticsSummary: (params?: string) =>
    ['merchant', 'analytics', 'summary', params ?? 'default'] as const,
  merchantAnalyticsCharts: (params?: string) =>
    ['merchant', 'analytics', 'charts', params ?? 'default'] as const,
  merchantAnalyticsTops: (params?: string) =>
    ['merchant', 'analytics', 'tops', params ?? 'default'] as const,
  merchantReports: (params?: string) =>
    ['merchant', 'reports', params ?? 'default'] as const,
  merchantReportsSummary: (params?: string) =>
    ['merchant', 'reports', 'summary', params ?? 'default'] as const,
  merchantReportsFinancial: (params?: string) =>
    ['merchant', 'reports', 'financial', params ?? 'default'] as const,
  merchantReportsCatalog: (params?: string) =>
    ['merchant', 'reports', 'catalog', params ?? 'default'] as const,
} as const;
