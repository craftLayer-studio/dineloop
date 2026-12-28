import { describe, expect, it } from "vitest";
import { fileResponse } from "./byte-range";

const file = new TextEncoder().encode("0123456789").buffer as ArrayBuffer;
const ask = (range?: string, extra: Record<string, string> = {}) =>
  fileResponse(new Headers({ ...(range ? { range } : {}), ...extra }), file, { "Content-Type": "video/mp4", ETag: '"v1"' });

describe("fileResponse", () => {
  it("sends the whole file and offers ranges when none is asked for", async () => {
    const res = ask();
    expect(res.status).toBe(200);
    expect(res.headers.get("accept-ranges")).toBe("bytes");
    expect(res.headers.get("content-length")).toBe("10");
    expect(await res.text()).toBe("0123456789");
  });

  it("answers Safari's two-byte probe with 206", async () => {
    const res = ask("bytes=0-1");
    expect(res.status).toBe(206);
    expect(res.headers.get("content-range")).toBe("bytes 0-1/10");
    expect(res.headers.get("content-length")).toBe("2");
    expect(res.headers.get("content-type")).toBe("video/mp4");
    expect(await res.text()).toBe("01");
  });

  it.each([
    ["bytes=4-", "bytes 4-9/10", "456789"],
    ["bytes=-3", "bytes 7-9/10", "789"],
    ["bytes=-50", "bytes 0-9/10", "0123456789"],
    ["bytes=8-99", "bytes 8-9/10", "89"],
  ])("reads %s", async (range, contentRange, text) => {
    const res = ask(range);
    expect(res.status).toBe(206);
    expect(res.headers.get("content-range")).toBe(contentRange);
    expect(await res.text()).toBe(text);
  });

  it.each(["bytes=10-", "bytes=99-120", "bytes=-0"])("refuses %s, which is outside the file", (range) => {
    const res = ask(range);
    expect(res.status).toBe(416);
    expect(res.headers.get("content-range")).toBe("bytes */10");
  });

  it.each(["bytes=-", "bytes=5-2", "bytes=0-1,4-5", "items=0-1", "bytes=a-b"])("ignores %s, which it cannot read", (range) => {
    expect(ask(range).status).toBe(200);
  });

  it("sends the whole file when the browser holds part of an older one", () => {
    expect(ask("bytes=4-", { "if-range": '"v0"' }).status).toBe(200);
    expect(ask("bytes=4-", { "if-range": '"v1"' }).status).toBe(206);
  });
});
