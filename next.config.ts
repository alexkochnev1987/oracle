import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
    // Allow base64 images (data URLs work without configuration)
    unoptimized: false,
  },
  outputFileTracingIncludes: {
    "/api/readings/\\[id\\]/stream": ["./public/agents/*.md"],
    "/api/qr/\\[token\\]": ["./public/agents/*.md"],
  },
  // Exclude large files from serverless function tracing
  outputFileTracingExcludes: {
    "*": [
      // Exclude large images from public folder (they're static assets, not needed in serverless functions)
      "public/alien/**",
      "public/**/*.png",
      "public/girl/**",
      "public/man/**",
      "public/robot/**",
      // Exclude docs
      "docs/**",
      // Exclude test files
      "scripts/**",
      "oracle/src/testing/**",
    ],
  },
};

export default nextConfig;
