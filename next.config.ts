import type { NextConfig } from "next";

// Static export so the app can be hosted on GitHub Pages.
// NEXT_PUBLIC_BASE_PATH is "/TeddyNest" for Pages and empty locally.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || undefined;

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  images: { unoptimized: true },
};

export default nextConfig;
