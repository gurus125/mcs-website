/** @type {import('next').NextConfig} */
const privateHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Keeps share-link tokens and private URLs out of other sites' Referer headers.
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'Cache-Control', value: 'private, no-store' },
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    serverComponentsExternalPackages: ['@libsql/client', 'libsql'],
    serverActions: { bodySizeLimit: '12mb' },
  },
  async headers() {
    return [
      { source: '/docklock/:path*', headers: privateHeaders },
      { source: '/admin/:path*', headers: privateHeaders },
      { source: '/share/:token', headers: [...privateHeaders, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ];
  },
};
export default nextConfig;
