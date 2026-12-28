import type { Metadata } from "next";
import type { PUBLIC_PATHS } from "./links";

/** The home page keeps the site title and description from the root layout. */
export type InnerPath = Exclude<(typeof PUBLIC_PATHS)[number], "/">;

/** Search title and description of every public page except home. One place, so none is missing or repeated. */
export const PAGE_META: Record<InnerPath, { title: string; description: string }> = {
  "/features": {
    title: "What DineLoop does",
    description: "QR ordering, kitchen display, waiter floor, GST bills with tip and split, loyalty stamps, sales reports and staff access in one product.",
  },
  "/solutions": {
    title: "For restaurants, cafes and campuses",
    description: "How a table service restaurant, a seated cafe and a campus cafeteria in India would run a service on DineLoop.",
  },
  "/pricing": {
    title: "Pricing",
    description: "DineLoop costs ₹999, ₹2,499 or ₹4,999 a month per outlet, without commission. Every account starts with a 14-day free trial.",
  },
  "/demo": {
    title: "Live demo",
    description: "Order at a table of Juniper Kitchen, a made-up restaurant running on DineLoop, and watch the slip reach the kitchen, the floor and the owner.",
  },
  "/security": {
    title: "Security",
    description: "How DineLoop separates businesses, protects sign-ins and records changes, what is still missing, and how to report a problem.",
  },
  "/contact": {
    title: "Contact",
    description: "Write to DineLoop about a pilot at your restaurant, a problem during service, or your data.",
  },
  "/privacy": {
    title: "Privacy",
    description: "What personal data DineLoop stores, why, who can see it, and how to have it corrected or erased.",
  },
  "/terms": {
    title: "Terms of service",
    description: "The working terms for using DineLoop, including the free trial, guest payments and the live demo.",
  },
  "/refunds": {
    title: "Refunds and cancellation",
    description: "How to stop using DineLoop, and how refunds work for plans and for meals.",
  },
};

/** Metadata of an inner page. Open Graph is repeated here because a page without it shares the home page's title. */
export function pageMeta(path: InnerPath): Metadata {
  const { title, description } = PAGE_META[path];
  const shared = `${title} | DineLoop`;
  const images = [{ url: "/demo/og.jpg", width: 1200, height: 630, alt: "One slip runs the whole table, beside three dishes from the DineLoop demo menu" }];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", locale: "en_IN", siteName: "DineLoop", url: path, title: shared, description, images },
    twitter: { card: "summary_large_image", title: shared, description, images: ["/demo/og.jpg"] },
  };
}
