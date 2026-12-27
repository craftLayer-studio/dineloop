import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Phones request /favicon.ico and /apple-touch-icon.png on every first load. Both used to 404.
const root = join(__dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p));

describe("browser icons", () => {
  it("ships a real favicon.ico at the app root", () => {
    const ico = read("src/app/favicon.ico");
    expect([...ico.subarray(0, 4)]).toEqual([0, 0, 1, 0]);
    expect(ico.subarray(22, 26).toString("latin1")).toBe("\x89PNG");
  });
  it("ships apple touch icons, including the path iOS probes without a link tag", () => {
    for (const p of ["src/app/apple-icon.png", "public/apple-touch-icon.png", "public/apple-touch-icon-precomposed.png"]) {
      expect(read(p).subarray(1, 4).toString("latin1")).toBe("PNG");
    }
  });
  it("has an SVG icon in the brand colours", () => {
    const svg = read("src/app/icon.svg").toString("utf8");
    expect(svg).toContain("<svg");
    expect(svg).toContain("#F2B33D");
  });
});
