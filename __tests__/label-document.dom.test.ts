import { describe, expect, test } from "vitest";

import partLabelDocument from "../lib/modules/part-label-document";
import shelfLabelDocument from "../lib/modules/shelf-label-document";

const parse = (html: string): Document =>
  new DOMParser().parseFromString(html, "text/html");

describe("label documents in a browser DOM", () => {
  test("should parse a part label document with one section per page", () => {
    const { html, pages } = partLabelDocument(
      { name: `Kayış <&> "V"`, partNo: "K-7", code: "K-7", shelf: "C-1" },
      { count: 4, size: "60x40" }
    );
    const doc = parse(html);
    expect(doc.title).toBe("Parça etiketi");
    expect(doc.querySelector("meta")?.getAttribute("charset")).toBe("utf-8");
    expect(doc.querySelectorAll("style")).toHaveLength(1);
    expect(doc.querySelectorAll("script, link, img")).toHaveLength(0);
    const sections = doc.querySelectorAll("body > section.hd-label");
    expect(sections).toHaveLength(pages);
    expect(doc.body.children).toHaveLength(4);
    const first = sections[0] as Element;
    expect(first.querySelector(".hd-name")?.textContent).toBe(`Kayış <&> "V"`);
    expect(first.querySelector(".hd-no")?.textContent).toBe("Parça no K-7");
    expect(first.querySelector(".hd-shelf")?.textContent).toBe("Raf C-1");
    expect(first.querySelector("svg text")?.textContent).toBe("K-7");
  });

  test("should parse a shelf label document with one section per entry", () => {
    const labels = ["A-1", "A-2", "A-3"].map((shelf) => ({
      shelf,
      name: "Buji",
      partNo: "B-9",
      code: "4006633123456",
    }));
    const { html, pages } = shelfLabelDocument(labels);
    const doc = parse(html);
    expect(doc.title).toBe("Raf etiketi");
    const sections = [...doc.querySelectorAll("section.hd-label")];
    expect(sections).toHaveLength(pages);
    expect(
      sections.map((s) => s.querySelector(".hd-shelf")?.textContent)
    ).toEqual(["A-1", "A-2", "A-3"]);
    expect(sections[2]?.querySelector("svg")?.getAttribute("width")).toMatch(
      /mm$/
    );
  });
});
