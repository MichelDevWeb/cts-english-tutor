import type { NextConfig } from "next";

/** Where the API Worker runs. The browser only ever talks to this app's own /api path. */
const API_URL = process.env.API_URL ?? "http://localhost:8787";

const nextConfig: NextConfig = {
  // Workspace packages ship TypeScript source.
  transpilePackages: ["@cts/shared"],
  experimental: {
    // Document uploads (PUT /api/uploads/*) go through the /api proxy unless the API sets
    // UPLOAD_BASE_URL; the default 10 MB would cut PDFs off. Matches the API's 100 MB limit.
    proxyClientMaxBodySize: "100mb",
  },
  // Proxy /api to the API so session cookies are first-party for the web origin.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
};

export default nextConfig;
