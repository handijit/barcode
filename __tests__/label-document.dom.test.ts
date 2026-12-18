import { describe, expect, test } from "vitest";

import maintenanceCardDocument from "../lib/modules/maintenance-card-document";
import partLabelDocument from "../lib/modules/part-label-document";
import shelfLabelDocument from "../lib/modules/shelf-label-document";
import vehicleIntakeLabelDocument from "../lib/modules/vehicle-intake-label-document";

const parse = (html: string): Document =>
  new DOMParser().parseFromString(html, "text/html");

describe("label documents in a browser DOM", () => {
  test("should parse every label as one section per page with no script or link", () => {
    for (const { html, pages, title } of [
      {
        ...vehicleIntakeLabelDocument(
          {
            workOrderNo: "IE1",
            receivedAt: "18.12.2026 · 09:40",
            plate: "34 ABC 123",
          },
          { count: 2 }
        ),
        title: "Araç kabul etiketi",
      },
      {
        ...partLabelDocument({
          name: `Kayış <&> "V"`,
          stockCode: "P-000007",
          shelf: "C-1",
        }),
        title: "Parça etiketi",
      },
      {
        ...shelfLabelDocument([{ shelf: "A-01" }, { shelf: "A-02" }]),
        title: "Raf etiketi",
      },
      {
        ...maintenanceCardDocument({
          company: "Usta",
          plate: "34 ABC 123",
          nextDate: "18.12.2027",
        }),
        title: "Araç bakım kartı",
      },
    ]) {
      const doc = parse(html);
      expect(doc.title).toBe(title);
      expect(doc.querySelectorAll("script, link")).toHaveLength(0);
      expect(doc.querySelectorAll("body > section.hdl-label")).toHaveLength(
        pages
      );
    }
  });

  test("should read the part label's texts back", () => {
    const doc = parse(
      partLabelDocument({
        name: `Kayış <&> "V"`,
        brand: "Gates",
        oemNo: "6PK1070",
        stockCode: "P-000007",
        shelf: "C-1",
      }).html
    );
    expect(doc.querySelector(".hdl-part__name")?.textContent).toBe(
      `Kayış <&> "V"`
    );
    expect(doc.querySelector(".hdl-part__sub")?.textContent).toBe(
      "Gates · 6PK1070"
    );
    expect(doc.querySelector(".hdl-part__code")?.textContent).toBe("P-000007");
    expect(doc.querySelector(".hdl-part__shelf")?.textContent).toBe("Raf C-1");
    expect(doc.querySelector("svg")?.getAttribute("aria-label")).toBe(
      "P-000007"
    );
  });

  test("should draw the logo contained, never cropped", () => {
    const doc = parse(
      maintenanceCardDocument({
        logo: "data:image/png;base64,AA==",
        company: "Usta",
        plate: "34 A 1",
        nextDate: "1.1.2028",
      }).html
    );
    expect(doc.querySelector(".hdl-card__logo img")?.getAttribute("src")).toBe(
      "data:image/png;base64,AA=="
    );
    expect(doc.querySelector("style")?.textContent).toContain(
      "object-fit:contain"
    );
  });
});
