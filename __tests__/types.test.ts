import { describe, expect, expectTypeOf, test } from "vitest";

import {
  code128Svg,
  encodeCode128,
  encodeGs1128,
  LABEL_SIZES,
  labelPrintCss,
} from "../lib/index";
import type {
  Code128SvgOptions,
  LabelDimensions,
  LabelSize,
  LengthUnit,
} from "../lib/index";

describe("type surface", () => {
  test("should type the encoder as string in, widths out", () => {
    expectTypeOf(encodeCode128).parameters.toEqualTypeOf<[text: string]>();
    expectTypeOf(encodeCode128("A")).toEqualTypeOf<number[]>();
    expectTypeOf(encodeGs1128).parameters.toEqualTypeOf<
      [elementString: string]
    >();
    expectTypeOf(encodeGs1128("01")).toEqualTypeOf<number[]>();
  });

  test("should type the SVG renderer with optional options", () => {
    expectTypeOf(code128Svg("A")).toEqualTypeOf<string>();
    expectTypeOf(code128Svg)
      .parameter(1)
      .toEqualTypeOf<Code128SvgOptions | undefined>();
    expectTypeOf<LengthUnit>().toEqualTypeOf<"px" | "mm">();
    expectTypeOf<Code128SvgOptions["unit"]>().toEqualTypeOf<
      LengthUnit | undefined
    >();
  });

  test("should reject a unit other than px or mm", () => {
    // @ts-expect-error only px and mm are supported
    expect(code128Svg("A", { unit: "cm" })).toBe(code128Svg("A"));
  });

  test("should narrow label sizes to the known keys", () => {
    expectTypeOf<LabelSize>().toEqualTypeOf<"100x100" | "100x150" | "a4">();
    expectTypeOf(LABEL_SIZES.a4).toEqualTypeOf<LabelDimensions>();
    expectTypeOf(labelPrintCss).parameter(0).toEqualTypeOf<LabelSize>();
    // @ts-expect-error a5 is not a known label size
    expect(() => labelPrintCss("a5")).toThrow(TypeError);
  });

  test("should keep LABEL_SIZES read-only", () => {
    expect(() => {
      // @ts-expect-error LABEL_SIZES is read-only
      LABEL_SIZES.a4 = { width: 1, height: 1 };
    }).toThrow(TypeError);
    expect(() => {
      // @ts-expect-error dimensions are read-only
      LABEL_SIZES.a4.width = 1;
    }).toThrow(TypeError);
  });
});
