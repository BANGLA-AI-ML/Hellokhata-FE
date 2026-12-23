import type { NextConfig } from "next";

const rawProxyTarget =
  process.env.ERP_API_PROXY_TARGET?.trim() ||
  (process.env.NODE_ENV === "development" ? "http://127.0.0.1:8000" : "");
const normalizedProxyTarget = rawProxyTarget
  .replace(/\/api\/?$/i, "")
  .replace(/\/+$/, "");

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: ["127.0.0.1"],
  /* config options here */
  typescript: {
    ignoreBuildErrors: false,
  },
  reactStrictMode: false,
  async rewrites() {
    if (!normalizedProxyTarget) {
      return [];
    }
    return [
      {
        source: "/api/:path*",
        destination: `${normalizedProxyTarget}/api/:path*`,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.hellokhata.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'voiceerp.mapleitfirm.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
};

export default nextConfig;
