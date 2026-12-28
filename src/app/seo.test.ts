import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Landing } from "@/components/Landing";
import { ContactPage } from "@/components/site/ContactPage";
import { DemoHub, DemoUnavailable } from "@/components/site/DemoHub";
import { FeaturesPage } from "@/components/site/FeaturesPage";
import { FOOTER_GROUPS, HEADER_LINKS, PUBLIC_PATHS } from "@/components/site/links";
import { PAGE_META, pageMeta, type InnerPath } from "@/components/site/meta";
import { PricingPage } from "@/components/site/PricingPage";
import { PrivacyPage } from "@/components/site/PrivacyPage";
import { RefundsPage } from "@/components/site/RefundsPage";
import { SecurityPage } from "@/components/site/SecurityPage";
import { SolutionsPage } from "@/components/site/SolutionsPage";
import { TermsPage } from "@/components/site/TermsPage";
import robots from "./robots";
import sitemap from "./sitemap";

const root = join(__dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const INNER = PUBLIC_PATHS.filter((p) => p !== "/") as InnerPath[];

describe("search metadata", () => {
  it("uses the current product title, not the old guest-return slogan", () => {
    const layout = read("src/app/layout.tsx");
    expect(layout).toContain("DineLoop: QR table ordering for Indian restaurants");
    expect(layout).not.toContain("QR ordering that brings guests back");
    expect(layout).toContain("/demo/og.jpg");
    expect(layout).toContain("application/ld+json");
  });

  it("publishes llms.txt with every public page and what is simulated", () => {
    const txt = read("public/llms.txt");
    expect(txt).toContain("https://dineloop.craftlayer.store");
    expect(txt).toContain("simulated");
    for (const path of INNER) expect(txt, path).toContain(`https://dineloop.craftlayer.store${path}`);
  });
});

describe("public pages", () => {
  it.each(INNER)("%s has a route that uses its own title and description", (path) => {
    const file = `src/app${path}/page.tsx`;
    expect(existsSync(join(root, file))).toBe(true);
    expect(read(file)).toContain(`pageMeta("${path}")`);
    expect(pageMeta(path).alternates?.canonical).toBe(path);
    expect(pageMeta(path).openGraph?.title).toContain(PAGE_META[path].title);
  });

  it("gives each page a different title and a description that fits a search result", () => {
    const entries = Object.values(PAGE_META);
    expect(new Set(entries.map((e) => e.title)).size).toBe(entries.length);
    expect(new Set(entries.map((e) => e.description)).size).toBe(entries.length);
    for (const { title, description } of entries) {
      expect(`${title} | DineLoop`.length, title).toBeLessThanOrEqual(60);
      expect(description.length, title).toBeGreaterThan(50);
      expect(description.length, title).toBeLessThanOrEqual(160);
    }
  });

  it("links the header and footer only to public pages", () => {
    const hrefs = [...HEADER_LINKS, ...FOOTER_GROUPS.flatMap((g) => [...g.links])].map((l) => l.href.split("#")[0]);
    for (const href of hrefs) expect(PUBLIC_PATHS as readonly string[]).toContain(href);
  });

  it("points footer anchors at sections that exist", () => {
    const solutions = read("src/components/site/SolutionsPage.tsx");
    const anchors = FOOTER_GROUPS.flatMap((g) => [...g.links]).flatMap((l) => l.href.split("#")[1] ?? []);
    expect(anchors.length).toBeGreaterThan(0);
    for (const id of anchors) expect(solutions).toContain(`id="${id}"`);
  });

  it("lists every public page in the sitemap and blocks none of them in robots.txt", () => {
    const urls = sitemap().map((e) => new URL(e.url).pathname);
    for (const path of PUBLIC_PATHS) expect(urls).toContain(path);
    const [rules] = [robots().rules].flat();
    const blocked = [rules.disallow ?? []].flat();
    for (const path of PUBLIC_PATHS) expect(blocked.some((b) => path.startsWith(b)), path).toBe(false);
  });

  it("shows the draft notice on every legal page", () => {
    expect(read("src/components/site/LegalPage.tsx")).toContain("awaiting legal review");
    for (const name of ["PrivacyPage", "TermsPage", "RefundsPage"]) expect(read(`src/components/site/${name}.tsx`)).toContain("<LegalPage");
  });
});

const DemoWithTables = () => createElement(DemoHub, { tables: [{ label: "T1", seats: 4, href: "/t/abc" }] });

const RENDERED: [string, ComponentType][] = [
  ["home", Landing],
  ["features", FeaturesPage],
  ["solutions", SolutionsPage],
  ["pricing", PricingPage],
  ["demo", DemoWithTables],
  ["demo unavailable", DemoUnavailable],
  ["security", SecurityPage],
  ["contact", ContactPage],
  ["privacy", PrivacyPage],
  ["terms", TermsPage],
  ["refunds", RefundsPage],
];

describe.each(RENDERED)("rendered %s page", (_, Page) => {
  const html = renderToStaticMarkup(createElement(Page));

  it("has one h1 and never skips a heading level", () => {
    const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
    expect(levels.filter((l) => l === 1)).toHaveLength(1);
    levels.forEach((level, i) => expect(level - (levels[i - 1] ?? 0), `heading ${i + 1}: ${levels.join(" ")}`).toBeLessThanOrEqual(1));
  });

  it("links only to routes that exist", () => {
    const paths = [...html.matchAll(/href="(\/[^"?#]*)/g)].map((m) => m[1]).filter((p) => !p.startsWith("/t/") && !p.startsWith("/demo/"));
    expect(paths.length).toBeGreaterThan(0);
    for (const path of paths) expect(existsSync(join(root, "src/app", path, "page.tsx")), path).toBe(true);
  });

  it("points every in-page link at an id on the page", () => {
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) expect(html).toContain(`id="${id}"`);
  });

  it("keeps em dashes and unfinished text out of the copy", () => {
    expect(html).not.toMatch(/\u2014|lorem|undefined|NaN|TODO/i);
  });
});
