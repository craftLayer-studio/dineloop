import path from "node:path";
import type { NextConfig } from "next";

// `opennextjs-cloudflare build` runs `pnpm build` with NEXT_PRIVATE_STANDALONE=true. In that build the
// PGlite module is swapped for a stub so PGlite and its WASM stay out of the Worker bundle.
const forCloudflare = process.env.NEXT_PRIVATE_STANDALONE === "true";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // PGlite loads its WASM and data files from node_modules at runtime; do not bundle it.
  serverExternalPackages: forCloudflare ? ["pg"] : ["@electric-sql/pglite", "pg"],
  webpack(config, { isServer, webpack }) {
    if (forCloudflare && isServer) {
      const stub = path.join(process.cwd(), "src/server/db/pglite.workers.ts");
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(/^\.\/pglite$/, (resource: { context: string; request: string }) => {
          if (resource.context.endsWith(path.join("src", "server", "db"))) resource.request = stub;
        }),
      );
      config.resolve ??= {};
      config.resolve.alias = {
        ...config.resolve.alias,
        "@electric-sql/pglite": false,
        "drizzle-orm/pglite": false,
        "drizzle-orm/pglite/migrator": false,
      };
    }
    return config;
  },
};

export default nextConfig;
