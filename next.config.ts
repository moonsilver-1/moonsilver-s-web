import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  outputFileTracingExcludes: {
    "/*": [".private/**/*"],
  },
};

export default nextConfig;
