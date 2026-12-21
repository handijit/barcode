import { describe, expect, expectTypeOf, test } from "vitest";

import {
  code128Svg,
  deviceIntakeLabelDocument,
  encodeCode128,
  encodeGs1128,
  LABEL_SIZES,
  labelPrintCss,
  maintenanceCardDocument,
  partLabelDocument,
  shelfLabelDocument,
  vehicleIntakeLabelDocument,
} from "../lib/index";
import type {
  Code128SvgOptions,
  DeviceIntakeLabel,
  LabelDimensions,
  LabelDocument,
  LabelSize,
  LengthUnit,
  MaintenanceCard,
  PartLabel,
  PartLabelSize,
  ShelfLabel,
  ShelfLabelSize,
  VehicleIntakeLabel,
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
    expectTypeOf<LabelSize>().toEqualTypeOf<
      "40x30" | "50x30" | "60x40" | "100x50" | "100x100" | "100x150" | "a4"
    >();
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

  test("should type the label documents", () => {
    expectTypeOf(partLabelDocument).parameter(0).toEqualTypeOf<PartLabel>();
    expectTypeOf(shelfLabelDocument)
      .parameter(0)
      .toEqualTypeOf<readonly ShelfLabel[]>();
    expectTypeOf(
      partLabelDocument({ name: "a", stockCode: "c" })
    ).toEqualTypeOf<LabelDocument>();
    expectTypeOf(vehicleIntakeLabelDocument)
      .parameter(0)
      .toEqualTypeOf<VehicleIntakeLabel>();
    expectTypeOf(deviceIntakeLabelDocument)
      .parameter(0)
      .toEqualTypeOf<DeviceIntakeLabel>();
    expectTypeOf(maintenanceCardDocument)
      .parameter(0)
      .toEqualTypeOf<MaintenanceCard>();
    expectTypeOf<LabelDocument>().toEqualTypeOf<{
      readonly html: string;
      readonly widthMm: number;
      readonly heightMm: number;
      readonly pages: number;
    }>();
    expectTypeOf<PartLabel["shelf"]>().toEqualTypeOf<
      string | null | undefined
    >();
    expectTypeOf<
      NonNullable<Parameters<typeof partLabelDocument>[1]>["fontCss"]
    >().toEqualTypeOf<string | undefined>();
    expectTypeOf<PartLabelSize>().toEqualTypeOf<
      "40x30" | "50x30" | "60x40" | "100x50"
    >();
    expectTypeOf<ShelfLabelSize>().toEqualTypeOf<
      "40x30" | "60x40" | "100x50"
    >();
  });
});
