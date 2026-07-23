import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    // Allow images from the public folder and common CDNs
    remotePatterns: [],
  },
};

export default nextConfig;
