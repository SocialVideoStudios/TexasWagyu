/** @type {import('next').NextConfig} */
const nextConfig = {
  // Serve the existing HTML pages: "/" -> index.html, and "/page" -> page.html.
  async rewrites() {
    return {
      beforeFiles: [{ source: '/', destination: '/index.html' }],
      afterFiles: [],
      fallback: [{ source: '/:page([a-z0-9-]+)', destination: '/:page.html' }],
    };
  },
  poweredByHeader: false,
  compress: true,
  // Let browsers keep images, fonts and scripts between visits (scripts and changed images use ?v= to refresh).
  async headers() {
    return [
      { source: '/assets/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
      { source: '/:file(.*\\.(?:mp3|webp|jpg|png))', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
    ];
  },
};
export default nextConfig;
