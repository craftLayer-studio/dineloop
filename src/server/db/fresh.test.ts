import { describe, expect, it } from "vitest";
import { freshRead } from "./client";

// On Workers freshRead runs the read inside a transaction so Hyperdrive's query cache cannot serve a stale
// live view after a write. Off Workers it must be a plain pass-through.
describe("freshRead", () => {
  it("returns the read's result unchanged off Workers", async () => {
    expect(await freshRead(async () => ({ orders: 3 }))).toEqual({ orders: 3 });
  });
  it("passes errors through", async () => {
    await expect(freshRead(async () => Promise.reject(new Error("nope")))).rejects.toThrow("nope");
  });
});
