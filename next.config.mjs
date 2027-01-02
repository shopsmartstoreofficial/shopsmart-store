/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      { source: "/wp-json", destination: "/api/wp" },
      { source: "/wp-json/", destination: "/api/wp" },
      { source: "/wp-json/wc/v3/:path*", destination: "/api/wc/v3/:path*" },
      { source: "/oauth1/:path*", destination: "/api/oauth1/:path*" },
    ];
  },
};

export default nextConfig;
