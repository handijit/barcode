import { describe, expect, test } from "vitest";

import encodeCode128 from "../lib/modules/encode-code128";
import deviceIntakeLabelDocument from "../lib/modules/device-intake-label-document";
import maintenanceCardDocument from "../lib/modules/maintenance-card-document";
import partLabelDocument from "../lib/modules/part-label-document";
import shelfLabelDocument from "../lib/modules/shelf-label-document";
import vehicleIntakeLabelDocument from "../lib/modules/vehicle-intake-label-document";

// The approved designs' sample values (owner, 18 Dec 2026).
const PART = {
  name: "Yağ filtresi",
  brand: "Bosch",
  oemNo: "0 451 103 316",
  stockCode: "P-000124",
  shelf: "A-03-2",
} as const;
const SHELF = {
  shelf: "A-03-2",
  description: "A bloğu · 3. raf · 2. göz",
  group: "Filtreler",
  partCount: 6,
  code: "R-A-03-2",
} as const;
const INTAKE = {
  workOrderNo: "IE000142",
  receivedAt: "18.12.2026 · 09:40",
  plate: "34 ABC 123",
  customer: "Selin Özdemir",
  workType: "Periyodik bakım",
  km: 84_250,
} as const;
const DEVICE = {
  workOrderNo: "ONR000057",
  receivedAt: "20.12.2026 · 10:15",
  device: "Apple iPhone 13",
  identity: "IMEI 352099001761481",
  customer: "Ayşe Yılmaz",
  workType: "Ekran değişimi",
} as const;
const CARD = {
  logo: "data:image/png;base64,iVBORw0KGgo=",
  company: "Usta Oto Servis",
  phone: "0532 123 45 67",
  plate: "34 ABC 123",
  nextDate: "18.12.2027",
  nextKm: 94_250,
  lastDate: "18.12.2026",
  lastKm: 84_250,
  done: "Motor yağı, yağ filtresi, hava filtresi",
  oil: "5W-30",
} as const;

/** The bars of every Code 128 in a document, as module widths read back from the SVG path. */
const barcodes = (html: string): string[] =>
  [...html.matchAll(/<svg [^>]*aria-label="([^"]+)"/g)].map(
    (match) => match[1] as string
  );
const svgWidthsMm = (html: string): number[] =>
  [...html.matchAll(/<svg [^>]*?width="([\d.]+)mm"/g)].map((match) =>
    Number(match[1])
  );
const sections = (html: string): number =>
  html.split('<section class="hdl-label ').length - 1;

describe("the approved label designs (golden renders)", () => {
  test("should render the vehicle intake label at 60×40", () => {
    const doc = vehicleIntakeLabelDocument(INTAKE);
    expect([doc.widthMm, doc.heightMm, doc.pages]).toEqual([60, 40, 1]);
    expect(doc.html).toMatchSnapshot();
  });

  test("should render the device intake label at 60×40", () => {
    const doc = deviceIntakeLabelDocument(DEVICE);
    expect([doc.widthMm, doc.heightMm, doc.pages]).toEqual([60, 40, 1]);
    expect(doc.html).toMatchSnapshot();
  });

  test("should render the part label at 50×30", () => {
    const doc = partLabelDocument(PART);
    expect([doc.widthMm, doc.heightMm, doc.pages]).toEqual([50, 30, 1]);
    expect(doc.html).toMatchSnapshot();
  });

  test("should render the shelf label at 100×50", () => {
    // The sample's own code is too long to scan beside the text; a short one keeps the design.
    const doc = shelfLabelDocument([{ ...SHELF, code: "B-12" }]);
    expect([doc.widthMm, doc.heightMm, doc.pages]).toEqual([100, 50, 1]);
    expect(doc.html).toMatchSnapshot();
  });

  test("should render the maintenance card at 100×50", () => {
    const doc = maintenanceCardDocument(CARD);
    expect([doc.widthMm, doc.heightMm, doc.pages]).toEqual([100, 50, 1]);
    expect(doc.html).toMatchSnapshot();
  });
});

describe("thermal printing rules", () => {
  const all = [
    vehicleIntakeLabelDocument(INTAKE).html,
    deviceIntakeLabelDocument(DEVICE).html,
    partLabelDocument(PART).html,
    shelfLabelDocument([SHELF]).html,
    maintenanceCardDocument(CARD).html,
  ];

  test("should print black on white only: no grey, no colour", () => {
    for (const html of all) {
      const colours = new Set(
        [...html.matchAll(/#[0-9a-fA-F]{3,6}\b/g)].map((match) =>
          (match[0] as string).toLowerCase()
        )
      );
      for (const colour of colours)
        expect(["#000", "#000000", "#fff", "#ffffff"]).toContain(colour);
      expect(html).not.toMatch(/rgba?\(|grey|gray|opacity/);
    }
  });

  test("should draw no line thinner than 0.3 mm", () => {
    for (const html of all)
      for (const match of html.matchAll(/border(?:-\w+)?:([\d.]+)mm solid/g))
        expect(Number(match[1])).toBeGreaterThanOrEqual(0.3);
  });

  test("should ellipsize every long text on one line", () => {
    const long = "Çok uzun bir müşteri adı ".repeat(8);
    const doc = vehicleIntakeLabelDocument({ ...INTAKE, customer: long });
    expect(doc.html).toContain(
      ".hdl-one{display:block;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
    );
    expect(doc.html).toContain('class="hdl-intake__customer hdl-one"');
  });

  test("should embed the fonts given, before the layout", () => {
    const fontCss =
      '@font-face{font-family:"Inter";src:url(data:font/woff2;base64,AA==)}';
    for (const html of [
      vehicleIntakeLabelDocument(INTAKE, { fontCss }).html,
      deviceIntakeLabelDocument(DEVICE, { fontCss }).html,
      partLabelDocument(PART, { fontCss }).html,
      shelfLabelDocument([SHELF], { fontCss }).html,
      maintenanceCardDocument(CARD, { fontCss }).html,
    ])
      expect(html).toContain(`<style>${fontCss}@page`);
  });

  test("should name Archivo, Inter and IBM Plex Mono", () => {
    for (const html of all) {
      expect(html).toContain("font-family:Archivo,");
      expect(html).toContain("font-family:Inter,");
      expect(html).toContain('font-family:"IBM Plex Mono",');
    }
  });
});

describe("real Code 128 barcodes", () => {
  test("should encode the work order no, the stock code and the shelf code", () => {
    expect(barcodes(vehicleIntakeLabelDocument(INTAKE).html)).toEqual([
      "IE000142",
    ]);
    expect(barcodes(deviceIntakeLabelDocument(DEVICE).html)).toEqual([
      "ONR000057",
    ]);
    expect(barcodes(partLabelDocument(PART).html)).toEqual(["P-000124"]);
    expect(barcodes(shelfLabelDocument([SHELF]).html)).toEqual(["R-A-03-2"]);
    expect(barcodes(maintenanceCardDocument(CARD).html)).toEqual([]);
  });

  test("should fit the bars in the design's box", () => {
    expect(
      svgWidthsMm(vehicleIntakeLabelDocument(INTAKE).html)[0]
    ).toBeLessThanOrEqual(37.5);
    expect(
      svgWidthsMm(deviceIntakeLabelDocument(DEVICE).html)[0]
    ).toBeLessThanOrEqual(52);
    expect(svgWidthsMm(partLabelDocument(PART).html)[0]).toBeLessThanOrEqual(
      45
    );
    expect(
      svgWidthsMm(shelfLabelDocument([{ shelf: "B-12" }]).html)[0]
    ).toBeLessThanOrEqual(27.5);
  });

  test("should draw the same bars encodeCode128 gives", () => {
    const html = partLabelDocument(PART).html;
    const bars = (html.match(/ d="([^"]+)"/)?.[1] ?? "").split("M").length - 1;
    expect(bars).toBe(Math.ceil(encodeCode128("P-000124").length / 2));
  });
});

describe("contents", () => {
  test("should leave out what is not given", () => {
    const intake = vehicleIntakeLabelDocument({
      workOrderNo: "IE1",
      receivedAt: "",
      plate: "06 A 1",
    }).html;
    expect(intake).not.toContain('class="hdl-intake__km"');
    expect(intake).not.toContain('class="hdl-intake__type');
    const device = deviceIntakeLabelDocument({
      workOrderNo: "ONR1",
      receivedAt: "",
      device: "Galaxy A54",
    }).html;
    expect(device).not.toContain('class="hdl-intake__identity');
    expect(device).not.toContain('class="hdl-intake__type');
    expect(device).toContain(
      '<span class="hdl-intake__customer hdl-one">&nbsp;</span>'
    );
    const part = partLabelDocument({
      name: "Buji",
      stockCode: "P-000001",
    }).html;
    expect(part).not.toContain('class="hdl-part__shelf');
    const card = maintenanceCardDocument({
      company: "Usta",
      plate: "06 A 1",
      nextDate: "01.01.2028",
    }).html;
    expect(card).not.toContain("<img");
    expect(card).not.toContain('class="hdl-card__km');
    expect(card).not.toContain("Yağ:");
    // Before the first maintenance the column still says so.
    expect(card).toContain('Son bakım</span><span class="hdl-one">–</span>');
  });

  test("should print the kilometres the Turkish way", () => {
    expect(vehicleIntakeLabelDocument(INTAKE).html).toContain("84.250 km");
    expect(maintenanceCardDocument(CARD).html).toContain("ya da 94.250 km");
    expect(maintenanceCardDocument(CARD).html).toContain(
      "18.12.2026 · 84.250 km"
    );
  });

  test("should refuse a logo that is not a data image", () => {
    const html = maintenanceCardDocument({
      ...CARD,
      logo: "https://example.com/logo.png",
    }).html;
    expect(html).not.toContain("<img");
  });

  test("should escape what it prints", () => {
    const html = partLabelDocument({
      ...PART,
      name: `<b>"Kayış"</b> & V`,
    }).html;
    expect(html).toContain("&lt;b&gt;&quot;Kayış&quot;&lt;/b&gt; &amp; V");
  });

  test("should repeat copies, one page each", () => {
    expect(sections(partLabelDocument(PART, { count: 3 }).html)).toBe(3);
    expect(vehicleIntakeLabelDocument(INTAKE, { count: 2 }).pages).toBe(2);
    expect(deviceIntakeLabelDocument(DEVICE, { count: 2 }).pages).toBe(2);
    expect(shelfLabelDocument([SHELF, { shelf: "B-01" }]).pages).toBe(2);
  });

  test("should refuse a bad count or a missing required text", () => {
    expect(() => partLabelDocument(PART, { count: 0 })).toThrow(RangeError);
    expect(() => vehicleIntakeLabelDocument(INTAKE, { count: 501 })).toThrow(
      RangeError
    );
    expect(() => partLabelDocument({ ...PART, stockCode: " " })).toThrow(
      TypeError
    );
    expect(() => deviceIntakeLabelDocument({ ...DEVICE, device: "" })).toThrow(
      TypeError
    );
    expect(() => deviceIntakeLabelDocument(DEVICE, { count: 0 })).toThrow(
      RangeError
    );
    expect(() => shelfLabelDocument([])).toThrow(RangeError);
    expect(() => maintenanceCardDocument({ ...CARD, plate: "" })).toThrow(
      TypeError
    );
  });
});

describe("the part and shelf label in the other sizes", () => {
  const PART_SIZES = ["40x30", "50x30", "60x40", "100x50"] as const;
  const SHELF_SIZES = ["40x30", "60x40", "100x50"] as const;

  test.each(["40x30", "60x40", "100x50"] as const)(
    "should render the part label at %s",
    (size) => {
      expect(partLabelDocument(PART, { size }).html).toMatchSnapshot();
    }
  );

  test.each(["40x30", "60x40"] as const)(
    "should render the shelf label at %s",
    (size) => {
      expect(shelfLabelDocument([SHELF], { size }).html).toMatchSnapshot();
    }
  );

  test("should keep the approved designs as the defaults", () => {
    expect(partLabelDocument(PART, { size: "50x30" })).toEqual(
      partLabelDocument(PART)
    );
    expect(shelfLabelDocument([SHELF], { size: "100x50" })).toEqual(
      shelfLabelDocument([SHELF])
    );
  });

  test("should print each on its own page size, the bars inside it", () => {
    for (const [size, doc] of [
      ...PART_SIZES.map(
        (each) => [each, partLabelDocument(PART, { size: each })] as const
      ),
      ...SHELF_SIZES.map(
        (each) => [each, shelfLabelDocument([SHELF], { size: each })] as const
      ),
    ]) {
      expect(`${doc.widthMm}x${doc.heightMm}`).toBe(size);
      expect(doc.html).toContain(
        `@page { size: ${doc.widthMm}mm ${doc.heightMm}mm; margin: 0; }`
      );
      expect(svgWidthsMm(doc.html)[0]).toBeLessThanOrEqual(doc.widthMm - 4);
      for (const match of doc.html.matchAll(
        /border(?:-\w+)?:([\d.]+)mm solid/g
      ))
        expect(Number(match[1])).toBeGreaterThanOrEqual(0.3);
    }
  });

  test("should keep an EAN-13's bars scannable on the smallest label", () => {
    const html = partLabelDocument(
      { ...PART, stockCode: "8690000000012" },
      { size: "40x30" }
    ).html;
    const modules =
      encodeCode128("8690000000012").reduce((sum, width) => sum + width, 0) +
      20;
    // 0.25 mm: two dots of a 203 dpi head.
    expect((svgWidthsMm(html)[0] as number) / modules).toBeGreaterThanOrEqual(
      0.25
    );
  });

  test("should take the document's title, escaped; blank is the template's own", () => {
    expect(partLabelDocument(PART, { title: "Ürün <etiketi>" }).html).toContain(
      "<title>Ürün &lt;etiketi&gt;</title>"
    );
    expect(
      shelfLabelDocument([SHELF], { title: "Göz etiketi" }).html
    ).toContain("<title>Göz etiketi</title>");
    expect(partLabelDocument(PART, { title: " " }).html).toContain(
      "<title>Parça etiketi</title>"
    );
  });

  test("should refuse a size the template is not made in", () => {
    expect(() =>
      partLabelDocument(PART, { size: "a4" as unknown as "40x30" })
    ).toThrow(
      new TypeError(
        'partLabelDocument: unknown label size a4; expected one of "40x30", "50x30", "60x40", "100x50"'
      )
    );
    expect(() =>
      shelfLabelDocument([SHELF], { size: "50x30" as unknown as "40x30" })
    ).toThrow(/^shelfLabelDocument: unknown label size 50x30/);
  });
});
