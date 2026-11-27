import { describe, expect, test } from "vitest";

import encodeCode128 from "../lib/modules/encode-code128";

describe("encodeCode128", () => {
  test("should return the module widths of HI345678", () => {
    // Start B, H, I, CODE C, 34, 56, 78, check 68, stop.
    const expected = [
      "211214",
      "231113",
      "231311",
      "113141",
      "131123",
      "331121",
      "241112",
      "141221",
      "2331112",
    ].flatMap((pattern) => Array.from(pattern, Number));
    expect(encodeCode128("HI345678")).toEqual(expected);
  });

  test("should start with a bar and end with the 2-module termination bar", () => {
    const widths = encodeCode128("1234");
    // Odd length: bar, space, ..., bar.
    expect(widths.length % 2).toBe(1);
    expect(widths.slice(-7)).toEqual([2, 3, 3, 1, 1, 1, 2]);
    // 11 modules per symbol (start, 12, 34, check) + 13 for stop.
    expect(widths.reduce((a, b) => a + b, 0)).toBe(4 * 11 + 13);
  });

  test("should return a fresh array on every call", () => {
    const first = encodeCode128("A");
    first.length = 0;
    expect(encodeCode128("A").length).toBeGreaterThan(0);
  });

  test("should report itself in errors", () => {
    expect(() => encodeCode128("ü")).toThrow(/^encodeCode128: /);
    expect(() => encodeCode128("")).toThrow(RangeError);
  });
});
