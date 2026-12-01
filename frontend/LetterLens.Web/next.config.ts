import type { NextConfig } from "next";

// The browser talks to this Next.js server (same origin); /api/* is forwarded to the .NET API.
// This avoids requiring CORS configuration on the backend.
const backendUrl = (process.env.BACKEND_URL ?? "http://localhost:5237").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  output: "export",
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backendUrl}/api/:path*` }];
  },
  experimental: {
    proxyClientMaxBodySize: "12mb",
  },
};

export default nextConfig;
