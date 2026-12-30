import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Disabled partialPrefetching so client-auth protected /dashboard/* routes don't trigger dropped-segment instant validation warnings */
  cacheComponents: false,
  partialPrefetching: false,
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
