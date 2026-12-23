import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.31.198", "192.168.0.6"],
  devIndicators: false,
};

export default nextConfig;
