import type { NextConfig } from "next";

/** Where the API Worker runs. The browser only ever talks to this app's own /api path. */
const API_URL = process.env.API_URL ?? "http://localhost:8787";

const nextConfig: NextConfig = {
  // Workspace packages ship TypeScript source.
  transpilePackages: ["@cts/shared"],
  // Proxy /api to the API so session cookies are first-party for the web origin.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }];
  },
};

export default nextConfig;
