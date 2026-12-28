import path from "node:path";
import type { NextConfig } from "next";

// `opennextjs-cloudflare build` runs `pnpm build` with NEXT_PRIVATE_STANDALONE=true. In that build the
// PGlite module is swapped for a stub so PGlite and its WASM stay out of the Worker bundle.
const forCloudflare = process.env.NEXT_PRIVATE_STANDALONE === "true";

// Next.js and Astryx put inline scripts and styles in the page, so those two need 'unsafe-inline'. Everything else
// is limited to this site; the Cloudflare hosts are its optional visitor analytics.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "media-src 'self'",
  "connect-src 'self' https://cloudflareinsights.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];
// Table, invitation and unsubscribe links are capabilities: never send them to another site as a referrer.
const TOKEN_PATHS = ["/t/:token*", "/c/:token*", "/u/:token*", "/invite/:token*"];

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      ...TOKEN_PATHS.map((source) => ({ source, headers: [{ key: "Referrer-Policy", value: "no-referrer" }] })),
    ];
  },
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
