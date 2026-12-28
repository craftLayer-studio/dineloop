import { describe, expect, it } from "vitest";
import { safeNext, withNext } from "./next-path";

describe("safeNext", () => {
  it("keeps a path on this site with its query", () => {
    expect(safeNext("/invite/abc_DEF-123")).toBe("/invite/abc_DEF-123");
    expect(safeNext("/owner/reports?days=30#dishes")).toBe("/owner/reports?days=30#dishes");
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/%0a//evil.example\n",
    "/\t/evil.example",
    "javascript:alert(1)",
    "owner",
    "",
    "/./" + "/evil.example",
    "/api/auth/logout",
  ])("refuses %j", (value) => {
    expect(safeNext(value)).toBeUndefined();
  });

  it("refuses values that are not text", () => {
    expect(safeNext(undefined)).toBeUndefined();
    expect(safeNext(["/owner"])).toBeUndefined();
  });
});

describe("withNext", () => {
  it("encodes the path, and leaves the link alone without one", () => {
    expect(withNext("/auth/sign-in", "/owner?a=1")).toBe("/auth/sign-in?next=%2Fowner%3Fa%3D1");
    expect(withNext("/auth/sign-in", undefined)).toBe("/auth/sign-in");
  });
});
