import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  images: {
    loader: "custom",
    loaderFile: "./src/core/image-loader.ts",
  },
  experimental: {
    // Admin uploads (product / collection / article images, files) go through server actions.
    serverActions: { bodySizeLimit: "20mb" },
  },
};

export default nextConfig;
