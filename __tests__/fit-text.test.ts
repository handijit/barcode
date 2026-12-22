import { describe, expect, test } from "vitest";

import {
  displayAdvance,
  fitText,
  monoAdvance,
} from "../lib/helpers/fit-text.helper";
import type { TextRoom } from "../lib/helpers/fit-text.helper";
import partLabelDocument from "../lib/modules/part-label-document";
import shelfLabelDocument from "../lib/modules/shelf-label-document";

const ROOM: TextRoom = {
  width: 200,
  size: 20,
  floor: 16,
  advance: monoAdvance,
  spacing: 0,
};
const SHELF_SIZES = ["40x30", "60x40", "100x50"] as const;
const PART_SIZES = ["40x30", "50x30", "60x40", "100x50"] as const;
const LONG = [
  "DEPO-12-04",
  "R-DEPO-12-04",
  "DEPO-MERKEZ-KORIDOR-12-RAF-04",
  "KORIDORMERKEZDEPOSU",
  "W".repeat(40),
];

/** The longest codes whose bars a scanner reads on each part label. */
const STOCK_CODES = {
  "40x30": ["8690000000012", "R-A-03-2"],
  "50x30": ["8690000000012", "DEPO-12-04"],
  "60x40": ["8690000000012", "R-DEPO-12-04"],
  "100x50": ["FLT-BOSCH-0451103316-YEDEK", "DEPO-MERKEZ-KORIDOR-12"],
} as const;

/** The printed text of the element with `name` in its class, its lines joined. */
const printed = (html: string, name: string): string =>
  (html.match(new RegExp(`class="${name}[^>]*>(.*?)</`))?.[1] ?? "").replaceAll(
    "<br>",
    ""
  );
const classOf = (html: string, name: string): string =>
  html.match(new RegExp(`class="(${name}[^"]*)"`))?.[1] ?? "";

describe("fitText", () => {
  test("should leave a text that fits as designed, to the last character", () => {
    expect(fitText("1234567890123456", ROOM)).toBeNull(); // 16 × 12 px
    expect(fitText("12345678901234567", ROOM)).not.toBeNull();
  });

  test("should get smaller on one line down to the floor", () => {
    expect(fitText("12345678901234567", ROOM)).toEqual({
      size: 18,
      lines: ["12345678901234567"],
    });
  });

  test("should then break after a separator", () => {
    expect(fitText("DEPO-MERKEZ-KORIDOR-12", ROOM)).toEqual({
      size: 16,
      lines: ["DEPO-MERKEZ-KORIDOR-", "12"],
    });
  });

  test("should break inside a word only when the type would get unreadable", () => {
    const value = "KORIDORMERKEZDEPOSU12345";
    const fitted = fitText(value, ROOM);
    expect(fitted?.size).toBe(16);
    expect(fitted?.lines).toHaveLength(2);
    expect(fitted?.lines.join("")).toBe(value);
  });

  test("should take a line less when the type stays nearly as large", () => {
    const room = { ...ROOM, width: 236, size: 40, floor: 20 };
    // Two lines at 20 px would leave "04" alone; one line needs 18 px.
    expect(fitText("RAF-DEPOLAR-KAT-12-04", room)?.lines).toHaveLength(1);
  });

  test("should still give the whole text back when nothing is left to try", () => {
    const value = "x".repeat(2000);
    expect(fitText(value, { ...ROOM, width: 10 })).toEqual({
      size: 1,
      lines: [value],
    });
  });

  test("should measure an accented letter as its base, an unknown one as the widest", () => {
    expect(displayAdvance("Ş")).toBe(displayAdvance("S"));
    expect(displayAdvance("ı")).toBe(displayAdvance("i"));
    expect(displayAdvance("漢")).toBe(1.005);
  });
});

describe("a long code on a label is never cut", () => {
  test.each(SHELF_SIZES)("should print the shelf code whole at %s", (size) => {
    for (const shelf of LONG) {
      const { html } = shelfLabelDocument([{ shelf, code: "B-12" }], {
        size,
      });
      expect(printed(html, "hdl-shelf__code")).toBe(shelf);
      expect(classOf(html, "hdl-shelf__code")).not.toContain("hdl-one");
    }
  });

  test("should keep the shelf code's box, whatever its lines", () => {
    for (const shelf of LONG) {
      const { html } = shelfLabelDocument([{ shelf, code: "B-12" }]);
      const [, height, body] = html.match(
        /<h1 [^>]*line-height:([\d.]+)mm[^>]*>(.*?)<\/h1>/
      ) as RegExpMatchArray;
      const lines = (body as string).split("<br>").length;
      // 120 px at .95 is 14.25 mm: what stands under it does not move.
      expect(Number(height) * lines).toBeCloseTo(14.25, 2);
    }
  });

  test("should print the longest code the bars carry whole under them", () => {
    // Two digits a symbol is the densest text: its bars are always wider than its characters.
    for (const [size, digits] of [
      ["40x30", 16],
      ["60x40", 28],
      ["100x50", 54],
    ] as const) {
      const code = "8".repeat(digits);
      const { html } = shelfLabelDocument([{ shelf: "A-1", code }], { size });
      const font = Number(
        [
          ...html.matchAll(/hdl-shelf__text\{[^}]*font-size:([\d.]+)mm/g),
        ][0]?.[1]
      );
      const bars = Number(html.match(/<svg [^>]*?width="([\d.]+)mm"/)?.[1]);
      expect(digits * 0.6 * font).toBeLessThanOrEqual(bars);
      expect(() =>
        shelfLabelDocument([{ shelf: "A-1", code: `${code}88888888` }], {
          size,
        })
      ).toThrow(RangeError);
    }
  });

  test.each(PART_SIZES)(
    "should print the stock code and the shelf whole at %s",
    (size) => {
      for (const stockCode of STOCK_CODES[size])
        for (const shelf of [...LONG, null]) {
          const { html } = partLabelDocument(
            { name: "Buji", stockCode, shelf },
            { size }
          );
          expect(printed(html, "hdl-part__code")).toBe(stockCode);
          expect(printed(html, "hdl-part__shelf")).toBe(
            shelf === null ? "" : `Raf ${shelf}`
          );
        }
    }
  );

  test("should give the shelf the room a short stock code leaves", () => {
    const { html } = partLabelDocument(
      { name: "Buji", stockCode: "8690000000012", shelf: "DEPO-12-04" },
      { size: "40x30" }
    );
    expect(html).toContain(">8690000000012</span>");
    expect(html).toContain(">Raf DEPO-12-04</span>");
    expect(html).toContain("font-size:2mm");
  });

  test("should escape every line", () => {
    const { html } = shelfLabelDocument([{ shelf: "<KORIDOR>-&-MERKEZ-12" }]);
    expect(printed(html, "hdl-shelf__code")).toBe(
      "&lt;KORIDOR&gt;-&amp;-MERKEZ-12"
    );
  });
});
