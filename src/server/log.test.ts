import { DrizzleQueryError } from "drizzle-orm/errors";
import { describe, expect, it } from "vitest";
import { describeError } from "./log";

describe("error logging", () => {
  it("leaves query parameters out", () => {
    const cause = Object.assign(new Error("duplicate key"), { code: "23505", constraint: "customers_phone" });
    const err = new DrizzleQueryError("insert into customers values ($1)", ["+919876543210"], cause);
    expect(err.message).toContain("+919876543210");
    const logged = JSON.stringify(describeError(err));
    expect(logged).not.toContain("9876543210");
    expect(logged).toContain("23505");
  });

  it("keeps other errors as they are", () => {
    const err = new Error("boom");
    expect(describeError(err)).toBe(err);
  });
});
