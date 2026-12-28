import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import middleware, { config } from "@/middleware";
import { isForeignWrite } from "./same-origin";

const APP = "https://dineloop.example";
const check = (method: string, headers: Record<string, string>) => isForeignWrite(method, new Headers({ host: "dineloop.example", ...headers }), APP);

describe("isForeignWrite", () => {
  it("lets reads through from anywhere", () => {
    expect(check("GET", { "sec-fetch-site": "cross-site", origin: "https://evil.example" })).toBe(false);
  });

  it("refuses writes another site sends", () => {
    expect(check("POST", { "sec-fetch-site": "cross-site" })).toBe(true);
    expect(check("DELETE", { origin: "https://evil.example" })).toBe(true);
    expect(check("PATCH", { origin: "null" })).toBe(true);
  });

  it("refuses writes from a sibling subdomain", () => {
    expect(check("POST", { "sec-fetch-site": "same-site", origin: "https://other.example" })).toBe(true);
  });

  it("lets our own pages and non-browser clients write", () => {
    expect(check("POST", { "sec-fetch-site": "same-origin", origin: APP })).toBe(false);
    expect(check("POST", { origin: APP })).toBe(false);
    expect(check("POST", {})).toBe(false);
  });
});

describe("middleware", () => {
  const send = (headers: Record<string, string>) => middleware(new NextRequest("https://dineloop.example/api/demo/reset", { method: "POST", headers }));

  it("guards every API route and answers a foreign write with 403", () => {
    expect(config.matcher).toEqual(["/api/:path*"]);
    expect(send({ origin: "https://evil.example" }).status).toBe(403);
    expect(send({ host: "dineloop.example", origin: "https://dineloop.example" }).status).toBe(200);
  });
});
