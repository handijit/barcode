import { describe, expect, test } from "vitest";

import encodeCode128 from "../lib/modules/encode-code128";
import encodeGs1128 from "../lib/modules/encode-gs1-128";

const widthsOf = (...patterns: string[]): number[] =>
  patterns.flatMap((pattern) => Array.from(pattern, Number));

describe("encodeGs1128", () => {
  test("should put FNC1 after the start symbol", () => {
    // Start C, FNC1, 01, 09, 50, 11, 01, 53, 00, 08, check 13, stop.
    expect(encodeGs1128("0109501101530008")).toEqual(
      widthsOf(
        "211232",
        "411131",
        "222122",
        "221213",
        "231131",
        "231212",
        "222122",
        "213131",
        "212222",
        "132212",
        "122132",
        "2331112"
      )
    );
  });

  test("should differ from plain Code 128 only by FNC1", () => {
    const plain = encodeCode128("0109501101530008");
    const gs1 = encodeGs1128("0109501101530008");
    expect(gs1.reduce((a, b) => a + b, 0)).toBe(
      plain.reduce((a, b) => a + b, 0) + 11
    );
  });

  test("should report itself in errors", () => {
    expect(() => encodeGs1128("ü")).toThrow(/^encodeGs1128: "ü" at index 0/);
    expect(() => encodeGs1128("")).toThrow(RangeError);
  });
});
