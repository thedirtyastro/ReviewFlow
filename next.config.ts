import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Only enable standalone for production Docker builds (set via env var)
  ...(process.env.STANDALONE === "true" && { output: "standalone" }),
  images: {
    remotePatterns: [],
  },
};

export default nextConfig;
