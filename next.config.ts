import type { NextConfig } from "next";

/**
 * GitHub Pages project site: set BASE_PATH to "/<repo-name>".
 * User/org site (username.github.io): leave BASE_PATH empty.
 * Local/dev: leave unset.
 */
const rawBase = process.env.BASE_PATH?.trim() ?? "";
const basePath =
  rawBase === "" || rawBase === "/"
    ? ""
    : `/${rawBase.replace(/^\/+|\/+$/g, "")}`;

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  basePath,
  assetPrefix: basePath || undefined,
  // Required: Cache Components / Partial Prefetching are unsupported with static export.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
