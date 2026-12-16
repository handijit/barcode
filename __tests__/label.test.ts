import { describe, expect, test } from "vitest";

import labelPrintCss from "../lib/modules/label-print-css";
import LABEL_SIZES from "../lib/modules/label-sizes";

describe("LABEL_SIZES", () => {
  test("should list the part, shelf and shipping label sizes in millimetres", () => {
    expect(LABEL_SIZES).toEqual({
      "40x30": { width: 40, height: 30 },
      "50x30": { width: 50, height: 30 },
      "60x40": { width: 60, height: 40 },
      "100x50": { width: 100, height: 50 },
      "100x100": { width: 100, height: 100 },
      "100x150": { width: 100, height: 150 },
      a4: { width: 210, height: 297 },
    });
  });

  test("should be frozen all the way down", () => {
    expect(Object.isFrozen(LABEL_SIZES)).toBe(true);
    for (const size of Object.values(LABEL_SIZES)) {
      expect(Object.isFrozen(size)).toBe(true);
    }
  });
});

describe("labelPrintCss", () => {
  test.each([
    ["40x30", "@page { size: 40mm 30mm; margin: 0; }"],
    ["50x30", "@page { size: 50mm 30mm; margin: 0; }"],
    ["60x40", "@page { size: 60mm 40mm; margin: 0; }"],
    ["100x50", "@page { size: 100mm 50mm; margin: 0; }"],
    ["100x100", "@page { size: 100mm 100mm; margin: 0; }"],
    ["100x150", "@page { size: 100mm 150mm; margin: 0; }"],
    ["a4", "@page { size: 210mm 297mm; margin: 0; }"],
  ] as const)("should return the @page rule for %s", (size, css) => {
    expect(labelPrintCss(size)).toBe(css);
  });

  test("should reject an unknown size with the valid list", () => {
    expect(() => labelPrintCss("a5" as never)).toThrow(
      new TypeError(
        'labelPrintCss: unknown label size a5; expected one of "40x30", "50x30", "60x40", "100x50", "100x100", "100x150", "a4"'
      )
    );
  });

  test("should not resolve inherited keys or non-strings", () => {
    expect(() => labelPrintCss("toString" as never)).toThrow(TypeError);
    expect(() => labelPrintCss("__proto__" as never)).toThrow(TypeError);
    expect(() => labelPrintCss(100 as never)).toThrow(TypeError);
    expect(() => labelPrintCss(Symbol("a4") as never)).toThrow(TypeError);
  });
});
