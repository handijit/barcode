import { describe, expect, test } from "vitest";

import { CODE128_PATTERNS } from "../lib/helpers/code128-patterns.helper";

const sum = (widths: readonly number[]): number =>
  widths.reduce((total, width) => total + width, 0);

describe("CODE128_PATTERNS", () => {
  test("should hold the 106 symbols plus stop", () => {
    expect(CODE128_PATTERNS).toHaveLength(107);
  });

  test("should give every symbol 6 elements over 11 modules", () => {
    for (const pattern of CODE128_PATTERNS.slice(0, 106)) {
      expect(pattern).toHaveLength(6);
      expect(sum(pattern)).toBe(11);
    }
  });

  test("should give the stop symbol 7 elements over 13 modules", () => {
    expect(CODE128_PATTERNS[106]).toEqual([2, 3, 3, 1, 1, 1, 2]);
  });

  test("should keep the even bar parity every Code 128 symbol has", () => {
    for (const pattern of CODE128_PATTERNS) {
      const bars = pattern.filter((_, index) => index % 2 === 0);
      expect(sum(bars) % 2).toBe(0);
    }
  });

  test("should use widths 1 to 4 only and never repeat a symbol", () => {
    const seen = new Set(CODE128_PATTERNS.map((pattern) => pattern.join("")));
    expect(seen.size).toBe(107);
    expect(CODE128_PATTERNS.flat().every((w) => w >= 1 && w <= 4)).toBe(true);
  });

  test("should match the published start symbols and value 0", () => {
    expect(CODE128_PATTERNS[0]).toEqual([2, 1, 2, 2, 2, 2]);
    expect(CODE128_PATTERNS[103]).toEqual([2, 1, 1, 4, 1, 2]);
    expect(CODE128_PATTERNS[104]).toEqual([2, 1, 1, 2, 1, 4]);
    expect(CODE128_PATTERNS[105]).toEqual([2, 1, 1, 2, 3, 2]);
  });
});
