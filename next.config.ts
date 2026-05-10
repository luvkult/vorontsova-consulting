import type { NextConfig } from "next";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  // Standalone output trims the runtime image to ~250MB (Phase J — Docker prod).
  output: "standalone",
  turbopack: {
    root: projectRoot,
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "cdn.prod.website-files.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
    localPatterns: [
      { pathname: "/**", search: "" },
      { pathname: "/**", search: "?**" },
    ],
  },
  experimental: {
    serverActions: {
      // Lock origins so a stale tab can't replay actions to another host.
      allowedOrigins: ["consulting.renvix.net", "localhost:3000"],
    },
  },
};

export default nextConfig;
