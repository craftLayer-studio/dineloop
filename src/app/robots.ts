import type { MetadataRoute } from "next";

const base = process.env.APP_URL || "https://dineloop.craftlayer.store";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Signed-in screens, and links that carry a table, invitation or opt-out token.
      disallow: ["/api/", "/app", "/owner", "/staff", "/kitchen", "/account", "/institution", "/cafeteria/queue", "/cafeteria/qr", "/invite/", "/t/", "/c/", "/u/"],
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
