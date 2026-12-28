import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("search metadata", () => {
  it("uses the current product title, not the old guest-return slogan", () => {
    const layout = read("src/app/layout.tsx");
    expect(layout).toContain("DineLoop: QR table ordering for Indian restaurants");
    expect(layout).not.toContain("QR ordering that brings guests back");
    expect(layout).toContain("/demo/og.jpg");
    expect(layout).toContain("application/ld+json");
  });
  it("publishes llms.txt for the live demo", () => {
    const txt = read("public/llms.txt");
    expect(txt).toContain("https://dineloop.craftlayer.store");
    expect(txt).toContain("simulated");
  });
});
