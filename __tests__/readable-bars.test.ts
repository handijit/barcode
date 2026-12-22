import { describe, expect, test } from "vitest";

import code128Svg from "../lib/modules/code128-svg";
import deviceIntakeLabelDocument from "../lib/modules/device-intake-label-document";
import encodeCode128 from "../lib/modules/encode-code128";
import partLabelDocument from "../lib/modules/part-label-document";
import shelfLabelDocument from "../lib/modules/shelf-label-document";
import vehicleIntakeLabelDocument from "../lib/modules/vehicle-intake-label-document";

const DOT_MM = 0.125;

/** The module width of the first barcode of a document. */
const moduleOf = (html: string, code: string): number => {
  const width = Number(html.match(/<svg [^>]*?width="([\d.]+)mm"/)?.[1]);
  const modules = encodeCode128(code).reduce((sum, each) => sum + each, 20);
  return width / modules;
};

/**
 * Whether a 203 dpi print of `code` decodes wherever the head's dots fall: every edge moves to the
 * nearest dot, then each pair of elements is read the way Code 128 is, as a share of its symbol.
 */
const decodes = (code: string, moduleMm: number): boolean => {
  const widths = encodeCode128(code);
  for (let phase = 0; phase < DOT_MM; phase += DOT_MM / 20) {
    let at = phase;
    const edges = [Math.round(at / DOT_MM)];
    for (const width of widths) {
      at += width * moduleMm;
      edges.push(Math.round(at / DOT_MM));
    }
    const edge = (index: number): number => edges[index] as number;
    for (let start = 0; start + 6 < widths.length; start += 6)
      for (let i = start; i < start + 4; i += 1) {
        const read = Math.round(
          ((edge(i + 2) - edge(i)) * 11) / (edge(start + 6) - edge(start))
        );
        if (read !== (widths[i] as number) + (widths[i + 1] as number))
          return false;
      }
  }
  return true;
};

const vehicle = (workOrderNo: string, km: number | null = 84_250) =>
  vehicleIntakeLabelDocument({
    workOrderNo,
    receivedAt: "09:40",
    plate: "34 ABC 123",
    km,
  }).html;

describe("bars a 203 dpi printer prints readable", () => {
  test("should be why the bars of a long shelf code leave the side of the label", () => {
    // 27.5 mm beside the text: 1.5 dots a module.
    expect(decodes("R-A-03-2", 27.5 / 143)).toBe(false);
    const { html } = shelfLabelDocument([{ shelf: "R-A-03-2" }]);
    expect(html).toContain('class="hdl-label hdl-shelf hdl-shelf--under"');
    expect(moduleOf(html, "R-A-03-2")).toBeCloseTo(0.5, 5);
  });

  test("should print them on whole dots, over the label's width", () => {
    for (const shelf of [
      "A-03-2",
      "DEPO-12-04",
      "KORIDORMERKEZDEPOSU",
      "DEPO-MERKEZ-KORIDOR-12",
    ]) {
      const { html } = shelfLabelDocument([{ shelf }]);
      const dots = moduleOf(html, shelf) / DOT_MM;
      expect(dots).toBeCloseTo(Math.round(dots), 5);
      expect(Math.round(dots)).toBeGreaterThanOrEqual(2);
      expect(decodes(shelf, Math.round(dots) * DOT_MM)).toBe(true);
    }
  });

  test("should keep a short code beside the text, also in a sheet with a long one", () => {
    const short = shelfLabelDocument([{ shelf: "B-12" }]).html;
    expect(short).not.toContain("hdl-shelf--under");
    const { html } = shelfLabelDocument([
      { shelf: "B-12" },
      { shelf: "DEPO-12-04" },
    ]);
    const section = short.slice(
      short.indexOf("<section"),
      short.indexOf("</section>")
    );
    expect(html).toContain(section);
    expect(html).toContain("hdl-shelf--under");
  });

  test("should put a long work order no's bars over the kilometres", () => {
    expect(vehicle("IE000142")).toContain('<div class="hdl-intake__foot"><svg');
    const html = vehicle("IE-2026-000142");
    expect(html).toContain(
      '<div class="hdl-intake__foot" style="flex-wrap:wrap">'
    );
    expect(moduleOf(html, "IE-2026-000142")).toBeCloseTo(0.25, 5);
  });

  test("should refuse a code no layout of the size can print readable", () => {
    const long = "DEPO-MERKEZ-KORIDOR-12-RAF-04";
    for (const [caller, print] of [
      ["shelfLabelDocument", () => shelfLabelDocument([{ shelf: long }])],
      [
        "shelfLabelDocument",
        () => shelfLabelDocument([{ shelf: "DEPO-12-04" }], { size: "40x30" }),
      ],
      [
        "partLabelDocument",
        () => partLabelDocument({ name: "Buji", stockCode: long }),
      ],
      ["vehicleIntakeLabelDocument", () => vehicle(long)],
      [
        "deviceIntakeLabelDocument",
        () =>
          deviceIntakeLabelDocument({
            workOrderNo: long,
            receivedAt: "",
            device: "Galaxy A54",
          }),
      ],
    ] as const) {
      expect(print).toThrow(RangeError);
      expect(print).toThrow(`${caller}: the barcode of "`);
      expect(print).toThrow("under the 0.25 mm a scanner reads");
    }
  });

  test("should leave the module width of a drawing of one's own to the caller", () => {
    expect(code128Svg("1234", { unit: "mm", moduleWidth: 0.1 })).toContain(
      "<svg"
    );
  });
});
