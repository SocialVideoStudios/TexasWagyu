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
};
export default nextConfig;
