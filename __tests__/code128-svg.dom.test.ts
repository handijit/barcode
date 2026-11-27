import { describe, expect, test } from "vitest";

import code128Svg from "../lib/modules/code128-svg";

const parse = (svg: string): Document =>
  new DOMParser().parseFromString(svg, "image/svg+xml");

describe("code128Svg in a browser DOM", () => {
  test("should be well-formed SVG a browser can parse", () => {
    const doc = parse(
      code128Svg("HI345678", { title: `Label <1> & "2"`, unit: "mm" })
    );
    expect(doc.getElementsByTagName("parsererror")).toHaveLength(0);
    const root = doc.documentElement;
    expect(root.namespaceURI).toBe("http://www.w3.org/2000/svg");
    expect(root.getAttribute("width")).toBe("39.93mm");
    expect(root.querySelector("title")?.textContent).toBe(`Label <1> & "2"`);
    expect(root.querySelectorAll("path")).toHaveLength(1);
    expect(root.querySelector("text")?.textContent).toBe("HI345678");
  });

  test("should stay parseable with control characters in the text", () => {
    const all = Array.from({ length: 128 }, (_, code) =>
      String.fromCharCode(code)
    ).join("");
    const doc = parse(code128Svg(all, { title: "\0￾" }));
    expect(doc.getElementsByTagName("parsererror")).toHaveLength(0);
  });

  test("should insert into an HTML document as an inline SVG", () => {
    document.body.innerHTML = code128Svg("1234");
    expect(document.querySelector("svg")?.getAttribute("role")).toBe("img");
  });
});
