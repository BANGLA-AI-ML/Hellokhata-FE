import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: false,
  },
  reactStrictMode: false,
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
