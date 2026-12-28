import type { MetadataRoute } from "next";
import { PUBLIC_PATHS } from "@/components/site/links";

const base = process.env.APP_URL || "https://dineloop.craftlayer.store";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date("2026-12-28");
  return [...PUBLIC_PATHS, "/cafeteria"].map((path) => ({
    url: `${base}${path}`,
    lastModified,
    changeFrequency: "monthly" as const,
    priority: path === "/" ? 1 : 0.7,
  }));
}
