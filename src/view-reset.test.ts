import { describe, expect, it } from "vitest";
import { MAX_VIEW_RESET, MIN_VIEW_RESET, normalizeViewResetAfter } from "./view-reset";

describe("normalizeViewResetAfter", () => {
  it("is off unless given a positive number of seconds", () => {
    for (const v of [undefined, null, 0, -30, NaN, Infinity, "60", true, {}])
      expect(normalizeViewResetAfter(v)).toBe(0);
  });

  it("returns milliseconds within the limits", () => {
    expect(normalizeViewResetAfter(60)).toBe(60_000);
    expect(normalizeViewResetAfter(1)).toBe(MIN_VIEW_RESET * 1000);
    expect(normalizeViewResetAfter(1e6)).toBe(MAX_VIEW_RESET * 1000);
  });
});
