import { describe, expect, test } from "vitest";

import code128Svg from "../lib/modules/code128-svg";
import encodeCode128 from "../lib/modules/encode-code128";

// HI345678 is 101 modules; with two 10-module quiet zones the symbol is 121 modules wide.
const TEXT = "HI345678";

const attribute = (
  svg: string,
  tag: string,
  name: string
): string | undefined =>
  new RegExp(`<${tag}\\b[^>]*\\s${name}="([^"]*)"`).exec(svg)?.[1];

const barsOf = (svg: string): string[] =>
  (attribute(svg, "path", "d") ?? "").split("M").filter(Boolean);

describe("code128Svg", () => {
  test("should render a pixel SVG with the documented defaults", () => {
    const svg = code128Svg(TEXT);
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(
      true
    );
    expect(svg.endsWith("</svg>")).toBe(true);
    expect(attribute(svg, "svg", "width")).toBe("242px");
    expect(attribute(svg, "svg", "height")).toBe("99.6px");
    expect(attribute(svg, "svg", "viewBox")).toBe("0 0 242 99.6");
    expect(attribute(svg, "svg", "role")).toBe("img");
    expect(attribute(svg, "svg", "aria-label")).toBe(TEXT);
    expect(svg).not.toContain("<title>");
    expect(attribute(svg, "rect", "fill")).toBe("#ffffff");
    expect(attribute(svg, "path", "fill")).toBe("#000000");
    expect(attribute(svg, "path", "shape-rendering")).toBe("crispEdges");
  });

  test("should draw one path segment per bar, after the quiet zone", () => {
    const bars = barsOf(code128Svg(TEXT));
    const widths = encodeCode128(TEXT);
    expect(bars).toHaveLength((widths.length + 1) / 2);
    // Start B begins with a 2-module bar: x = 10 modules × 2 px.
    expect(bars[0]).toBe("20 0h4v80h-4z");
    // The termination bar is the last 2 modules before the right quiet zone.
    expect(bars.at(-1)).toBe("218 0h4v80h-4z");
  });

  test("should print the text centred under the bars", () => {
    const svg = code128Svg(TEXT);
    expect(svg).toContain(
      `<text x="121" y="95.4" fill="#000000" font-family="monospace" font-size="14" text-anchor="middle">${TEXT}</text>`
    );
  });

  test("should drop the text line when showText is false", () => {
    const svg = code128Svg(TEXT, { showText: false });
    expect(svg).not.toContain("<text");
    expect(attribute(svg, "svg", "height")).toBe("80px");
  });

  test("should size everything in millimetres with unit mm", () => {
    const svg = code128Svg(TEXT, { unit: "mm" });
    expect(attribute(svg, "svg", "width")).toBe("39.93mm");
    expect(attribute(svg, "svg", "height")).toBe("19.2mm");
    expect(attribute(svg, "svg", "viewBox")).toBe("0 0 39.93 19.2");
    expect(barsOf(svg)[0]).toBe("3.3 0h0.66v15h-0.66z");
  });

  test("should keep coordinates free of floating-point noise", () => {
    const svg = code128Svg("Order 2026/11 #00123456", {
      unit: "mm",
      moduleWidth: 0.1,
    });
    expect(svg).not.toMatch(/\d\.\d{5,}/);
  });

  test("should apply the custom size, colour and quiet zone options", () => {
    const svg = code128Svg("1234", {
      moduleWidth: 3,
      height: 40,
      quietZone: 0,
      fontSize: 10,
      foreground: "navy",
      background: "transparent",
    });
    // 57 modules × 3 px, no quiet zone.
    expect(attribute(svg, "svg", "width")).toBe("171px");
    expect(attribute(svg, "svg", "height")).toBe("54px");
    expect(barsOf(svg)[0]).toBe("0 0h6v40h-6z");
    expect(attribute(svg, "rect", "fill")).toBe("transparent");
    expect(attribute(svg, "text", "fill")).toBe("navy");
    expect(attribute(svg, "text", "font-size")).toBe("10");
  });

  test("should floor a fractional quiet zone to whole modules", () => {
    expect(barsOf(code128Svg("1", { quietZone: 2.9 }))[0]).toMatch(/^4 0h/);
  });

  test("should fall back to the defaults for out-of-range settings", () => {
    const fallback = code128Svg(TEXT, {
      unit: "cm" as never,
      moduleWidth: -1,
      height: Number.NaN,
      fontSize: Number.POSITIVE_INFINITY,
      quietZone: -3,
      showText: "no" as never,
    });
    expect(fallback).toBe(code128Svg(TEXT));
    expect(code128Svg(TEXT, { quietZone: Number.NaN })).toBe(code128Svg(TEXT));
  });

  test("should expose the title as <title> and aria-label", () => {
    const svg = code128Svg(TEXT, { title: "Tracking number HI345678" });
    expect(svg).toContain("<title>Tracking number HI345678</title>");
    expect(attribute(svg, "svg", "aria-label")).toBe(
      "Tracking number HI345678"
    );
    expect(code128Svg(TEXT, { title: "" })).toBe(code128Svg(TEXT));
  });

  test("should escape markup in the text, title and colours", () => {
    const svg = code128Svg(`A<B&"C">`, {
      title: "<script>",
      foreground: '"/><script>',
    });
    expect(svg).not.toContain("<script>");
    expect(svg).toContain(">A&lt;B&amp;&quot;C&quot;&gt;</text>");
    expect(svg).toContain("<title>&lt;script&gt;</title>");
  });

  test("should leave control characters out of the human-readable text", () => {
    const svg = code128Svg("A\0B");
    expect(svg).toContain(">AB</text>");
    expect(attribute(svg, "svg", "aria-label")).toBe("AB");
  });

  test("should reject text Code 128 cannot encode", () => {
    expect(() => code128Svg("ğ")).toThrow(TypeError);
    expect(() => code128Svg("")).toThrow(RangeError);
    expect(() => code128Svg(7 as never)).toThrow(TypeError);
  });
});
