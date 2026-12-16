import { describe, expect, test } from "vitest";

import { usableWidthMm } from "../lib/helpers/label-document.helper";
import LABEL_SIZES from "../lib/modules/label-sizes";
import type { LabelSize } from "../lib/modules/label-sizes";
import partLabelDocument from "../lib/modules/part-label-document";
import shelfLabelDocument from "../lib/modules/shelf-label-document";

const PART = {
  name: "Yağ filtresi",
  partNo: "504209107",
  code: "8680001234567",
  shelf: "A-12",
} as const;
const SHELF = {
  shelf: "B-03-2",
  name: "Fren balatası ön",
  partNo: "2996619",
  code: "2996619",
} as const;
const SIZES = Object.keys(LABEL_SIZES) as LabelSize[];
const LONG_CODE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ-0123456789-abcdefghij";

const svgWidthsMm = (html: string): number[] =>
  [...html.matchAll(/<svg [^>]*?width="([\d.]+)mm"/g)].map((match) =>
    Number(match[1])
  );
const sectionCount = (html: string): number =>
  html.split('<section class="hd-label">').length - 1;

describe("partLabelDocument", () => {
  test("should render one standalone 50x30 page by default", () => {
    const doc = partLabelDocument(PART);
    expect(doc).toMatchObject({ widthMm: 50, heightMm: 30, pages: 1 });
    expect(doc.html).toMatch(
      /^<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Parça etiketi<\/title><style>@page \{ size: 50mm 30mm; margin: 0; \}/
    );
    expect(doc.html.match(/<style>/g)).toHaveLength(1);
    expect(doc.html).not.toMatch(/<script|<link|src=|href=|url\(/);
    expect(doc.html).toContain('<div class="hd-name">Yağ filtresi</div>');
    expect(doc.html).toContain('<div class="hd-no">Parça no 504209107</div>');
    expect(doc.html).toContain('<div class="hd-shelf">Raf A-12</div>');
    expect(doc.html).toContain(">8680001234567</text></svg>");
    expect(doc.html).toContain(".hd-label:last-child{break-after:auto}");
    expect(doc.html).toContain("width:50mm;height:30mm");
    expect(doc.html).toContain("-webkit-line-clamp:2");
    expect(sectionCount(doc.html)).toBe(1);
  });

  test("should render one page per copy", () => {
    const doc = partLabelDocument(PART, { count: 3, size: "40x30" });
    expect(doc).toMatchObject({ widthMm: 40, heightMm: 30, pages: 3 });
    expect(sectionCount(doc.html)).toBe(3);
    expect(partLabelDocument(PART, { count: 500 }).pages).toBe(500);
  });

  test.each([0, 501, 1.5, -1, Number.NaN, Infinity, null, "2"])(
    "should reject count %s",
    (count) => {
      expect(() => partLabelDocument(PART, { count: count as never })).toThrow(
        new RangeError(
          `partLabelDocument: count must be an integer from 1 to 500, received ${String(count)}`
        )
      );
    }
  );

  test.each([null, undefined, "", "   "])(
    "should omit the shelf when it is %j",
    (shelf) => {
      const { html } = partLabelDocument({ ...PART, shelf });
      expect(html).not.toContain("Raf");
      expect(html).not.toContain('<div class="hd-shelf">');
    }
  );

  test("should escape every text", () => {
    const { html } = partLabelDocument({
      name: `<b>"Kayış" & 'zincir'</b>\0`,
      partNo: "<1>",
      code: "A&B<C>",
      shelf: "R&D",
    });
    expect(html).toContain(
      "&lt;b&gt;&quot;Kayış&quot; &amp; &apos;zincir&apos;&lt;/b&gt;</div>"
    );
    expect(html).toContain("Parça no &lt;1&gt;");
    expect(html).toContain("Raf R&amp;D");
    expect(html).toContain(">A&amp;B&lt;C&gt;</text>");
    expect(html).not.toContain("<b>");
    expect(html).not.toContain("\0");
  });

  test("should give the bars more room when the shelf line is omitted", () => {
    const height = (html: string): number =>
      Number(/<svg [^>]*?height="([\d.]+)mm"/.exec(html)?.[1]);
    expect(height(partLabelDocument({ ...PART, shelf: null }).html)).toBe(
      height(partLabelDocument(PART).html) + 3.68
    );
  });

  test("should reject an unknown size like labelPrintCss", () => {
    expect(() => partLabelDocument(PART, { size: "a5" as never })).toThrow(
      new TypeError(
        'partLabelDocument: unknown label size a5; expected one of "40x30", "50x30", "60x40", "100x50", "100x100", "100x150", "a4"'
      )
    );
    expect(() =>
      partLabelDocument(PART, { size: "toString" as never })
    ).toThrow(TypeError);
  });

  test("should let encodeCode128 errors through", () => {
    expect(() => partLabelDocument({ ...PART, code: "" })).toThrow(
      new RangeError("encodeCode128: text must contain at least one character")
    );
    expect(() => partLabelDocument({ ...PART, code: "Ö1" })).toThrow(
      /^encodeCode128: "Ö" at index 0 is not ASCII/
    );
  });
});

describe("shelfLabelDocument", () => {
  test("should render one 100x50 page per entry by default", () => {
    const doc = shelfLabelDocument([SHELF, { ...SHELF, shelf: "B-03-3" }]);
    expect(doc).toMatchObject({ widthMm: 100, heightMm: 50, pages: 2 });
    expect(sectionCount(doc.html)).toBe(2);
    expect(doc.html).toContain("<title>Raf etiketi</title>");
    expect(doc.html).toContain("@page { size: 100mm 50mm; margin: 0; }");
    expect(doc.html).toContain(
      '<section class="hd-label"><div class="hd-shelf">B-03-2</div><div class="hd-name">Fren balatası ön</div><div class="hd-no">Parça no 2996619</div><svg '
    );
    expect(doc.html).toContain(">2996619</text></svg></section>");
    expect(doc.html).not.toMatch(/<script|<link|src=|href=|url\(/);
  });

  test("should make the shelf code the dominant text", () => {
    const { html } = shelfLabelDocument([SHELF], { size: "40x30" });
    const fontSizes = [...html.matchAll(/font-size:([\d.]+)mm/g)].map((match) =>
      Number(match[1])
    );
    const shelfSize = Number(
      /\.hd-shelf\{font-size:([\d.]+)mm/.exec(html)?.[1]
    );
    expect(shelfSize).toBe(Math.max(...fontSizes));
    expect(shelfSize).toBeGreaterThan(2 * 2.8);
  });

  test("should scale the text with the label height", () => {
    const shelfSize = (size: LabelSize): number =>
      Number(
        /\.hd-shelf\{font-size:([\d.]+)mm/.exec(
          shelfLabelDocument([SHELF], { size }).html
        )?.[1]
      );
    expect(shelfSize("40x30")).toBe(8);
    expect(shelfSize("100x50")).toBeCloseTo(13.333, 3);
    expect(shelfSize("a4")).toBe(24);
  });

  test("should escape every text", () => {
    const { html } = shelfLabelDocument([
      { shelf: "<A>", name: "a & b", partNo: '"1"', code: "<A>" },
    ]);
    expect(html).toContain('<div class="hd-shelf">&lt;A&gt;</div>');
    expect(html).toContain('<div class="hd-name">a &amp; b</div>');
    expect(html).toContain("Parça no &quot;1&quot;");
  });

  test("should reject an empty or missing list", () => {
    const error = new RangeError(
      "shelfLabelDocument: labels must hold at least one label"
    );
    expect(() => shelfLabelDocument([])).toThrow(error);
    expect(() => shelfLabelDocument(null as never)).toThrow(error);
  });

  test("should reject an unknown size and let encodeCode128 errors through", () => {
    expect(() => shelfLabelDocument([SHELF], { size: "a5" as never })).toThrow(
      /^shelfLabelDocument: unknown label size a5; expected one of "40x30"/
    );
    expect(() => shelfLabelDocument([{ ...SHELF, code: "ş" }])).toThrow(
      TypeError
    );
  });
});

describe("barcode fitting", () => {
  test.each(SIZES)("should fit the barcode on a %s label", (size) => {
    const { width, height } = LABEL_SIZES[size];
    const usable = usableWidthMm(width, height);
    for (const code of [PART.code, "1", LONG_CODE]) {
      const docs = [
        partLabelDocument({ ...PART, code }, { size }),
        shelfLabelDocument([{ ...SHELF, code }], { size }),
      ];
      for (const { html, widthMm } of docs) {
        expect(widthMm).toBe(width);
        const [svgWidth] = svgWidthsMm(html);
        expect(svgWidth).toBeGreaterThan(0);
        expect(svgWidth).toBeLessThanOrEqual(usable);
        expect(svgWidth).toBeLessThan(width);
      }
    }
  });

  test("should keep the 0.33 mm module when the symbol fits", () => {
    // "1": Start B, 1, check, stop = 46 modules + 20 quiet = 66 × 0.33 = 21.78 mm.
    expect(svgWidthsMm(partLabelDocument({ ...PART, code: "1" }).html)).toEqual(
      [21.78]
    );
  });

  test("should shrink the module when the symbol is too wide", () => {
    const [svgWidth] = svgWidthsMm(
      partLabelDocument({ ...PART, code: LONG_CODE }, { size: "40x30" }).html
    );
    expect(svgWidth).toBeLessThanOrEqual(37);
    expect(svgWidth).toBeGreaterThan(36.5);
  });
});
