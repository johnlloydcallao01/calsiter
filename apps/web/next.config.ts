import type { NextConfig } from "next";

const cmsApiUrl = process.env.NEXT_PUBLIC_CALSITER_API_URL || 'http://localhost:3001/api';
const cmsHostname = new URL(cmsApiUrl).hostname;

const nextConfig: NextConfig = {
  transpilePackages: ["@calsiter/ui"],
  typedRoutes: false,

  // Image configuration for external domains
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: cmsHostname,
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.pexels.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
    ],
  },

  // Environment variables configuration
  env: {
    // Custom environment variables that should be available at build time
    CALSITER_CUSTOM_KEY: process.env.CALSITER_CUSTOM_KEY,
  },




  // Proxy API requests to avoid CORS during development
  async rewrites() {
    return [
      {
        source: '/api/cms/:path*',
        destination: `${cmsApiUrl}/:path*`,
      },
    ];
  },

  // Security headers for production
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains',
          },
        ],
      },
    ];
  },

  turbopack: {
    resolveAlias: {
      "@/*": "./src/*",
    },
  },

  
};

export default nextConfig;
