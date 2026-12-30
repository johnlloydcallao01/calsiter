import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  typedRoutes: false,
  transpilePackages: ['echarts', 'zrender'],
  images: {
    localPatterns: [
      {
        pathname: '/full-text-logo.webp',
        search: '?v=b175e4886a45',
      },
      {
        pathname: '/logo.png',
        search: '?v=6ab0628a905f',
      },
    ],
  },

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
        ],
      },
    ];
  },

  turbopack: {
    resolveAlias: {
      '@/*': './src/*',
    },
  },
};

export default nextConfig;
