/** @type {import('next').NextConfig} */
const privateHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Keeps share-link tokens and private URLs out of other sites' Referer headers.
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Cache-Control', value: 'private, no-store' },
];

// Sent on every page: basic browser protections that cost nothing.
const baseHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    serverComponentsExternalPackages: ['@libsql/client', 'libsql'],
    serverActions: { bodySizeLimit: '12mb' },
    // Runs src/instrumentation.ts at start-up: a live server refuses to start with unsafe .env settings.
    instrumentationHook: true,
  },
  async headers() {
    return [
      { source: '/:path*', headers: baseHeaders },
      { source: '/docklock/:path*', headers: privateHeaders },
      { source: '/partners/:path*', headers: privateHeaders },
      { source: '/admin/:path*', headers: privateHeaders },
      { source: '/share/:token', headers: [...privateHeaders, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ];
  },
};
export default nextConfig;
