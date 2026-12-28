import { describe, expect, it } from "vitest";
import { arcParts, wedge } from "./dial-paths";

describe("dial wedge", () => {
  it("draws nothing for an empty share", () => {
    expect(wedge(0)).toBe("");
    expect(wedge(Number.NaN)).toBe("");
  });

  it("starts at twelve o'clock and runs clockwise", () => {
    expect(wedge(0.25)).toBe("M50 50L50 20A30 30 0 0 1 80 50Z");
  });

  it("takes the long way round past half", () => {
    expect(wedge(0.75)).toBe("M50 50L50 20A30 30 0 1 1 20 50Z");
  });

  it("closes the circle for a full share", () => {
    expect(wedge(1)).toBe("M50 20A30 30 0 1 1 50 80A30 30 0 1 1 50 20Z");
    expect(wedge(3)).toBe(wedge(1));
  });
});

describe("arc parts", () => {
  it("places each part after the one before, in percent of the arc", () => {
    expect(arcParts([3, 1, 4])).toEqual([
      { from: 0, length: 37.5 },
      { from: 37.5, length: 12.5 },
      { from: 50, length: 50 },
    ]);
  });

  it("is empty when there is nothing to count", () => {
    expect(arcParts([0, 0])).toEqual([
      { from: 0, length: 0 },
      { from: 0, length: 0 },
    ]);
  });
});
