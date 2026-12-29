export default { async rewrites() { return [
  { source: "/wp-json", destination: "/api/wp" },
  { source: "/wp-json/wc/v3/:path*", destination: "/api/wc/v3/:path*" },
  { source: "/oauth1/:step", destination: "/api/oauth1/:step" },
]; } };
