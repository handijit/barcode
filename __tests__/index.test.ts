import { describe, expect, test } from "vitest";

import * as api from "../lib/index";

const EXPECTED_EXPORTS = [
  "LABEL_SIZES",
  "code128Svg",
  "deviceIntakeLabelDocument",
  "encodeCode128",
  "encodeGs1128",
  "labelPrintCss",
  "maintenanceCardDocument",
  "partLabelDocument",
  "shelfLabelDocument",
  "vehicleIntakeLabelDocument",
] as const;

describe("public entry point", () => {
  test("should expose exactly the documented surface", () => {
    expect(Object.keys(api).sort()).toEqual([...EXPECTED_EXPORTS].sort());
  });

  test("should work through the barrel", () => {
    expect(api.encodeCode128("12")).toEqual([
      2, 1, 1, 2, 3, 2, 1, 1, 2, 2, 3, 2, 1, 2, 2, 2, 3, 1, 2, 3, 3, 1, 1, 1, 2,
    ]);
    expect(api.code128Svg("12")).toMatch(/^<svg /);
    expect(api.encodeGs1128("12").slice(0, 12)).toEqual([
      2, 1, 1, 2, 3, 2, 4, 1, 1, 1, 3, 1,
    ]);
    expect(api.labelPrintCss("100x150")).toBe(
      "@page { size: 100mm 150mm; margin: 0; }"
    );
    expect(api.LABEL_SIZES.a4.width).toBe(210);
    expect(
      api.partLabelDocument({ name: "Filtre", stockCode: "P-000001" }).pages
    ).toBe(1);
    expect(api.shelfLabelDocument([{ shelf: "A-01" }]).widthMm).toBe(100);
  });

  test("should run the README quick start", () => {
    const svg = api.code128Svg("HI345678", {
      unit: "mm",
      moduleWidth: 0.375,
      height: 20,
      title: "Tracking number",
    });
    const css = api.labelPrintCss("100x150");
    expect(svg).toContain('width="45.375mm"');
    expect(css).toContain("100mm 150mm");
  });
});
