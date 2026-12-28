import type { MetadataRoute } from "next";

const base = process.env.APP_URL || "https://dineloop.craftlayer.store";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-12-28");
  return [
    { url: `${base}/`, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/cafeteria`, lastModified, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/login`, lastModified, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/auth/sign-in`, lastModified, changeFrequency: "monthly", priority: 0.3 },
  ];
}
