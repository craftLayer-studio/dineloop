import { describe, expect, it } from "vitest";
import { rootDb, schema } from "./db/client";
import { hitLimit } from "./rate-limit";

const LIMIT = { max: 3, windowMs: 1000 };
const T = Date.UTC(2026, 11, 28);

describe("hitLimit", () => {
  it("allows up to max hits per window, then blocks until the window resets", async () => {
    for (const ms of [0, 100, 200]) expect(await hitLimit("a", LIMIT, T + ms)).toBeUndefined();
    expect(await hitLimit("a", LIMIT, T + 300)).toBe(1);
    expect(await hitLimit("b", LIMIT, T + 300)).toBeUndefined();
    expect(await hitLimit("a", LIMIT, T + 1001)).toBeUndefined();
  });

  it("counts parallel hits exactly", async () => {
    const results = await Promise.all(Array.from({ length: 10 }, () => hitLimit("burst", LIMIT, T)));
    expect(results.filter((r) => r === undefined)).toHaveLength(LIMIT.max);
  });

  it("stores hashed keys only", async () => {
    await hitLimit("otp:203.0.113.9:+919800000001", LIMIT, T);
    const rows = await (await rootDb()).select().from(schema.rateLimits);
    expect(JSON.stringify(rows)).not.toMatch(/203\.0\.113\.9|9800000001/);
  });
});
