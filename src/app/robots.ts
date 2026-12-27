import type { MetadataRoute } from "next";

const base = process.env.APP_URL || "https://dineloop.craftlayer.store";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/cafeteria", "/login", "/auth/sign-in"],
      disallow: ["/api/", "/owner", "/staff", "/kitchen", "/account", "/institution", "/cafeteria/queue", "/cafeteria/qr"],
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
