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
  it("lets browsers keep hashed build files", () => {
    expect(read("public/_headers").toString("utf8")).toMatch(/^\/_next\/static\/\*\n\s+Cache-Control: .*immutable$/m);
  });
  it("ships the landing intro film and poster", () => {
    const mp4 = read("public/demo/dineloop-intro.mp4");
    expect(mp4.subarray(4, 8).toString("latin1")).toBe("ftyp");
    const jpg = read("public/demo/dineloop-intro.jpg");
    expect([...jpg.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
  });
  it("ships the Open Graph image", () => {
    const jpg = read("public/demo/og.jpg");
    expect([...jpg.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
  });
  it("ships the landing dish photographs", () => {
    for (const name of ["paneer-tikka", "chicken-65", "butter-chicken", "dal-makhani", "veg-biryani", "butter-naan"]) {
      const jpg = read(`public/demo/dishes/${name}.jpg`);
      expect([...jpg.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
    }
  });
});
