# @handijitcom/barcode

[![npm version](https://img.shields.io/npm/v/@handijitcom/barcode.svg)](https://www.npmjs.com/package/@handijitcom/barcode)
[![npm downloads](https://img.shields.io/npm/dm/@handijitcom/barcode.svg)](https://www.npmjs.com/package/@handijitcom/barcode)
[![license](https://img.shields.io/npm/l/@handijitcom/barcode.svg)](./LICENSE)

Code 128 and GS1-128 barcodes for shipping labels, written from scratch in TypeScript. The
encoder picks code sets A, B and C optimally (the shortest possible symbol), and
the renderer returns a plain SVG string with crisp, whole-module bars, so the
same call works in Node, in browsers, in workers and during SSR. Small
helpers give you the label page sizes and the print CSS for part, shelf,
thermal and A4 labels, and four templates render complete printable vehicle
intake, part and shelf labels and a vehicle maintenance card.

- **Zero runtime dependencies**, no DOM, no canvas, no side effects on import.
- **7.26 kB** gzip for the minified browser bundle (`npm run size`).
- **Optimal encoding:** dynamic programming over code sets A/B/C with SHIFT,
  so digit runs, control characters and text mix in the fewest symbols.
- **Print-ready SVG:** `shape-rendering="crispEdges"`, positions computed in
  whole modules, sizes in `px` or `mm`, a 10-module quiet zone by default.
- **GS1-128:** FNC1 in start position and as the separator after a
  variable-length field, on the same optimal planner.
- **Accessible:** `role="img"`, `aria-label` and an optional `<title>`.
- **Label templates:** `vehicleIntakeLabelDocument`, `partLabelDocument`,
  `shelfLabelDocument` and `maintenanceCardDocument` return one standalone HTML
  document, one page per label, black only for thermal printers.
- **137 unit tests, 100 % coverage** (statements, branches, functions, lines).

## Table of contents

- [Requirements](#requirements)
- [Installation](#installation)
- [Quick start](#quick-start)
- [When to use it](#when-to-use-it)
- [API reference](#api-reference)
- [Guides](#guides)
- [Semantics](#semantics)
- [Performance](#performance)
- [Bundle size](#bundle-size)
- [TypeScript](#typescript)
- [FAQ](#faq)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Releasing](#releasing)
- [License](#license)

## Requirements

- Node.js 24 or newer.
- Any evergreen browser (ES2022). The package never touches `window` or
  `document`.

## Installation

```sh
npm install @handijitcom/barcode
# or
yarn add @handijitcom/barcode
# or
pnpm add @handijitcom/barcode
```

## Quick start

```ts
import { code128Svg, labelPrintCss } from "@handijitcom/barcode";

// 0.375 mm modules = 3 dots on a 203 dpi thermal printer.
const svg = code128Svg("HI345678", {
  unit: "mm",
  moduleWidth: 0.375,
  height: 20,
  title: "Tracking number",
});

// Put this in a <style> of the print view.
const css = labelPrintCss("100x150"); // "@page { size: 100mm 150mm; margin: 0; }"
```

## When to use it

Use it when you need Code 128 (shipping labels, tracking numbers, order and
SKU codes, warehouse slips) as SVG or as raw module widths for your own
renderer (canvas, PDF, ZPL).

Do not use it for QR codes or other 2D symbologies (see
[Roadmap](#roadmap)), for checking GS1 application identifiers (`encodeGs1128`
encodes the element string it is given), or for text outside ASCII 0–127:
Code 128 cannot encode it and the functions throw.

## API reference

### `encodeCode128(text)`

```ts
encodeCode128(text: string): number[]
```

Encodes `text` and returns the module widths of the whole symbol: bar, space,
bar, … from the start symbol to the stop symbol including its termination bar.
Quiet zones are not included. The array always has an odd length and starts and
ends with a bar.

| Parameter | Type     | Description                           |
| --------- | -------- | ------------------------------------- |
| `text`    | `string` | ASCII characters 0–127, at least one. |

```ts
encodeCode128("12");
// Start C, 12, check 14, stop:
// [2,1,1,2,3,2, 1,1,2,2,3,2, 1,2,2,2,3,1, 2,3,3,1,1,1,2]
```

Throws `TypeError` when `text` is not a string or contains a non-ASCII
character (the message names the character and its index), `RangeError` when
`text` is empty.

### `encodeGs1128(elementString)`

```ts
encodeGs1128(elementString: string): number[]
```

Encodes a GS1 element string as GS1-128 and returns module widths in the same
shape as `encodeCode128`. FNC1 follows the start symbol, and every GS
character (`"\x1D"`, which is also what a scanner sends for FNC1) becomes the
FNC1 that ends a variable-length field. The code sets are planned as in
`encodeCode128`; FNC1 is one symbol in every set. The application identifiers
are not checked: build and validate the element string in your GS1 layer.

```ts
// (01)09501101530008(10)ABC(17)270101: a GS after the variable-length lot.
encodeGs1128("0109501101530008" + "10ABC\x1D" + "17270101");
```

Throws like `encodeCode128`, with `encodeGs1128:` in the message. A GS
outside `encodeGs1128` is an ordinary control character (set A value 93), so
`encodeCode128` output is unchanged.

### `code128Svg(text, options?)`

```ts
code128Svg(text: string, options?: Code128SvgOptions): string
```

Returns a standalone SVG document as a string. Every length option is in
`unit`; the `width`, `height` and `viewBox` of the SVG use the same unit, so
1 user unit = 1 px or 1 mm.

| Option        | Type           | Default            | Description                                                      |
| ------------- | -------------- | ------------------ | ---------------------------------------------------------------- |
| `unit`        | `"px" \| "mm"` | `"px"`             | Unit of every length option and of the SVG size.                 |
| `moduleWidth` | `number`       | `2` px / `0.33` mm | Width of the narrowest bar.                                      |
| `height`      | `number`       | `80` px / `15` mm  | Bar height, without the text line.                               |
| `quietZone`   | `number`       | `10`               | Blank margin left and right, in modules (floored to an integer). |
| `showText`    | `boolean`      | `true`             | Print the text under the bars (monospace, centred).              |
| `fontSize`    | `number`       | `14` px / `3` mm   | Font size of the text line.                                      |
| `foreground`  | `string`       | `"#000000"`        | Bar and text colour.                                             |
| `background`  | `string`       | `"#ffffff"`        | Background colour, quiet zones included.                         |
| `title`       | `string`       | none               | Accessible name as `<title>` and `aria-label`.                   |

```ts
code128Svg("1234", { moduleWidth: 3, height: 40, showText: false });
// <svg xmlns="http://www.w3.org/2000/svg" width="231px" height="40px" viewBox="0 0 231 40" ...
```

Output structure: one background `<rect>`, one `<path>` holding every bar (one
`M…z` segment per bar), an optional `<text>`. Without `title`, `aria-label` is
the encoded text.

Edge cases:

- Invalid settings fall back to the default instead of producing a broken
  image: a non-positive or non-finite `moduleWidth`, `height` or `fontSize`, a
  negative or non-finite `quietZone`, an unknown `unit`.
- Text, title and colours are XML-escaped; characters XML 1.0 cannot carry
  (NUL and most control characters) are left out of the text line and the
  label, but they are still encoded in the bars.
- Errors for invalid `text` are the same as `encodeCode128` and name it.

### `LABEL_SIZES`

```ts
const LABEL_SIZES: Readonly<Record<LabelSize, LabelDimensions>>;
// { "40x30":   { width: 40,  height: 30 },
//   "50x30":   { width: 50,  height: 30 },
//   "60x40":   { width: 60,  height: 40 },
//   "100x50":  { width: 100, height: 50 },
//   "100x100": { width: 100, height: 100 },
//   "100x150": { width: 100, height: 150 },
//   a4:        { width: 210, height: 297 } }   (millimetres, width × height)
```

Page sizes of common labels: 40×30, 50×30, 60×40 and 100×50 mm part and shelf
labels, 100×100 mm and 100×150 mm (4×4″ and 4×6″ thermal) shipping labels, and
A4. The object and its entries are frozen.

### `labelPrintCss(size)`

```ts
labelPrintCss(size: LabelSize): string
```

Returns the `@page` rule that makes the browser print on that label edge to
edge:

```ts
labelPrintCss("100x150"); // "@page { size: 100mm 150mm; margin: 0; }"
```

Throws `TypeError` for an unknown size (the message lists the valid ones).

### Label documents (the approved Oto Servis designs)

Five templates return one standalone printable HTML document each (`LabelDocument`: `html`,
`widthMm`, `heightMm`, `pages`). They print on thermal labels: black on white only, no grey,
no line thinner than 0.3 mm, every long name or description ellipsized on one line, real Code 128 bars sized to
the design's box. The layouts are the owner's approved designs (18 Dec 2026, drawn at
8 px = 1 mm); each is drawn for one size; the part and the
shelf label also come in the other label sizes, the same rows scaled to the paper.

Every label's bars print at least 0.25 mm a module, two dots of a 203 dpi head: GS1's floor, and the
width under which rounding to dots can turn one Code 128 character into another. A shelf code (100×50)
or a vehicle's work order number too long for that beside the text gets its bars over the label's
width, on whole dots; every label above the floor keeps its layout. A code too long for the width too
is a `RangeError` that names it: ask for a wider label or a shorter code.

On the part and the shelf label a code is never cut (the shelf code, the stock code, the framed shelf): one that does not fit as designed prints smaller, then breaks into lines after a separator
(`-`, `/`, `.`, `_`, a space), and inside a word only when it would get smaller than 2 mm. The rest
of the label keeps its place. Widths are measured with Archivo and IBM Plex Mono, the faces `fontCss`
embeds.

| Template                                                       | Size   | Content                                                                                                                                                                                                      |
| -------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `vehicleIntakeLabelDocument(label, { count?, fontCss? })`      | 60×40  | Work order no (mono) and the time it came in; the plate large (Archivo 800) in a rounded frame; customer and work type; Code 128 of the work order no and the kilometres                                     |
| `deviceIntakeLabelDocument(label, { count?, fontCss? })`       | 60×40  | The vehicle intake label's layout for a device (2.1.0): the device’s name (Archivo 700) in the frame, its identity (IMEI or serial, mono) under it, customer and work type, Code 128 of the work order no    |
| `partLabelDocument(part, { count?, size?, title?, fontCss? })` | 50×30  | Part name (Archivo 700), brand · OEM no, Code 128 of the stock code, the stock code (mono) and the framed `Raf X`                                                                                            |
| `shelfLabelDocument(labels, { size?, title?, fontCss? })`      | 100×50 | `RAF`, the shelf code very large, where it is (blok · raf · göz), a rule, group and part count; the Code 128 of the shelf code on the right with its text                                                    |
| `maintenanceCardDocument(card, { fontCss? })`                  | 100×50 | Company logo (contained, never cropped; none without one), name, phone and plate; `SONRAKİ BAKIM` with the day large, `ya da N km`, `Hangisi önce gelirse`; last maintenance day and km, `Yapılan` and `Yağ` |

```ts
// A product label for a shop: partLabelDocument(product, { size: "40x30", title: "Ürün etiketi" })
type VehicleIntakeLabel = {
  workOrderNo: string;
  receivedAt: string;
  plate: string;
  customer?: string | null;
  workType?: string | null;
  km?: number | null;
};
type DeviceIntakeLabel = {
  workOrderNo: string;
  receivedAt: string;
  device: string; // "Apple iPhone 13"
  identity?: string | null; // "IMEI 352099001761481"
  customer?: string | null;
  workType?: string | null;
};
type PartLabel = {
  name: string;
  brand?: string | null;
  oemNo?: string | null;
  stockCode: string;
  shelf?: string | null;
};
type ShelfLabel = {
  shelf: string;
  description?: string | null;
  group?: string | null;
  partCount?: number | null;
  code?: string | null;
};
type MaintenanceCard = {
  logo?: string | null;
  company: string;
  phone?: string | null;
  plate: string;
  nextDate: string;
  nextKm?: number | null;
  lastDate?: string | null;
  lastKm?: number | null;
  done?: string | null;
  oil?: string | null;
};
```

- `size` (2.2.0): the part label in `"40x30"`, `"50x30"` (default), `"60x40"` or `"100x50"`
  (`PartLabelSize`); the shelf label in `"40x30"`, `"60x40"` or `"100x50"` (default)
  (`ShelfLabelSize`), the bars under the text on the two small ones. Another size throws
  `TypeError`.
- `title` (2.2.0): the HTML document's title, which names the print job and is never printed on the
  label (default "Parça etiketi" and "Raf etiketi"; blank is the default).
- Bars narrow with the code's length: on a 40×30 label an EAN-13 keeps 0.25 mm modules (two dots
  at 203 dpi); a code much longer than that needs a wider label.
- `fontCss`: `@font-face` rules for Archivo, Inter and IBM Plex Mono with the fonts as `data:`
  URLs (a program passes the fonts it embeds in its printouts). Without it the faces fall back
  to the system's; the layout stays the same. Classes are namespaced `hdl-`, so a document
  stylesheet passed along does not restyle the label.
- Dates come in as they print (`"18.12.2026 · 09:40"`); kilometres as numbers (`84.250 km`).
- `count`: copies, one page each, an integer 1 to 500 (else `RangeError`). A required text that
  is empty throws `TypeError`; an empty `labels` array throws `RangeError`. A `logo` that is not
  a `data:image/...;base64,` URL is left out.
- Every text is HTML-escaped; characters XML 1.0 cannot carry are dropped.

## Guides

### Printing a 100×150 thermal label from a web app

```ts
import { code128Svg, labelPrintCss } from "@handijitcom/barcode";

const printLabel = (trackingNumber: string): void => {
  const style = document.createElement("style");
  style.textContent = labelPrintCss("100x150");
  document.head.append(style);

  // Your layout; the package only supplies the barcode and the page rule.
  const label = document.querySelector("#label")!;
  label.innerHTML = code128Svg(trackingNumber, {
    unit: "mm",
    moduleWidth: 0.375,
    height: 25,
    title: `Tracking number ${trackingNumber}`,
  });

  window.print();
};
```

Pick `moduleWidth` as a whole number of printer dots so every bar lands on
the dot grid: 0.125 mm per dot at 203 dpi (0.25 / 0.375 / 0.5 mm), 0.0847 mm
per dot at 300 dpi (0.254 / 0.339 mm).

### Server-side rendering

`code128Svg` returns a string, so it can be inlined into HTML on the server,
written to a `.svg` file, or turned into a data URL:

```ts
const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(code128Svg("HI345678"))}`;
```

### Your own renderer

`encodeCode128` and `encodeGs1128` return module widths; multiply by the module size and
alternate bar and space, starting with a bar, to draw on a canvas, in a PDF or
in a printer language.

## Semantics

| Input                               | Encoding                                                              |
| ----------------------------------- | --------------------------------------------------------------------- |
| Digits only, even count (`"1234"`)  | Start C, one symbol per digit pair                                    |
| Digits only, odd count (`"12345"`)  | Start C for the pairs, CODE B for the last digit                      |
| Text then ≥ 4 digits at the end     | Set B, CODE C before the digit run (`"HI345678"`)                     |
| ≥ 6 digits inside text              | CODE C and back (4 digits inside text cost the same in B, so B stays) |
| One control character inside text   | SHIFT (`"a\tb"`)                                                      |
| Several control characters          | Start A or CODE A                                                     |
| Ties                                | Fewest symbols first; then stay in the current set; then C, B, A      |
| `encodeGs1128`: GS (`"\x1D"`)       | FNC1 (value 102) in any set; FNC1 also right after the start symbol   |
| Non-ASCII, empty string, non-string | `TypeError`, `RangeError`, `TypeError`                                |

The check symbol is (start value + Σ symbol value × position) mod 103.

## Performance

`npm run bench` (measures `build/index.mjs`):

Node v26.11.0 · Apple M5 · darwin/arm64

| Scenario                                   | Iterations | Total (ms) |  µs/op |
| ------------------------------------------ | ---------: | ---------: | -----: |
| encodeCode128: 8-char tracking number      |    200,000 |       93.0 |  0.465 |
| encodeCode128: 30-char mixed text          |    100,000 |      161.1 |  1.611 |
| encodeCode128: 100 digits                  |     50,000 |      218.1 |  4.362 |
| encodeCode128: control characters + digits |    100,000 |       84.2 |  0.842 |
| code128Svg: 8-char tracking number (px)    |    100,000 |      660.4 |  6.604 |
| code128Svg: 30-char mixed text (mm)        |     50,000 |     1138.9 | 22.777 |

Encoding is O(n) in time and memory.

## Bundle size

`npm run size`:

| File                 | Raw      | Gzip     | Brotli   |
| -------------------- | -------- | -------- | -------- |
| `build/index.mjs`    | 45.50 kB | 13.87 kB | 12.07 kB |
| `build/index.cjs`    | 45.78 kB | 13.91 kB | 12.11 kB |
| `build/index.umd.js` | 20.45 kB | 7.26 kB  | 6.46 kB  |
| `build/index.d.ts`   | 10.94 kB | 3.41 kB  | 2.91 kB  |

The minified browser bundle has a 7400 B gzip budget (the label designs are
3 kB of it, fitting a long code whole 1 kB); `npm run verify` fails
above it.

| Entry      | File                                                             |
| ---------- | ---------------------------------------------------------------- |
| ESM        | `build/index.mjs` (`import`)                                     |
| CommonJS   | `build/index.cjs` (`require`)                                    |
| `<script>` | `build/index.umd.js`, global `handijitBarcode` (unpkg, jsDelivr) |
| TypeScript | `build/index.d.mts` / `build/index.d.ts`                         |

## TypeScript

Exported types: `Code128SvgOptions`, `LengthUnit` (`"px" | "mm"`), `LabelSize`
(`"40x30" | "50x30" | "60x40" | "100x50" | "100x100" | "100x150" | "a4"`),
`LabelDimensions`, `LabelDocument`, `PartLabel`, `PartLabelSize`, `ShelfLabel` and
`ShelfLabelSize`. Passing an unknown
unit or label size is a compile error.

## FAQ

**Why does my barcode look blurry on screen?** Use a whole-pixel `moduleWidth`
(the default is 2 px) and do not scale the SVG by a fractional factor.

**Why do lowercase letters or `é` fail?** Lowercase works (set B). `é` and any
other character above ASCII 127 cannot be encoded in Code 128; transliterate
first.

**Does it support GS1-128 (FNC1)?** Yes, since 1.1: `encodeGs1128`. The SVG
renderer draws Code 128 only.

## Roadmap

- QR code encoder and SVG renderer.

## Contributing

```sh
npm install
npm run verify      # lint (ESLint + Prettier), typecheck, tests (100 % coverage), build, size, package lint
npm run test:smoke  # install the packed tarball in a clean project and load it (after a build)
npm run bench
```

The ESLint, Prettier, TypeScript and Vitest settings come from
[`@handijitcom/config`](https://github.com/handijit/config)'s library presets;
CI runs the gate on Node 24 (the engines floor) and 26 (the Active LTS).

113 unit tests (Vitest, node and jsdom), 100 % coverage of statements,
branches, functions and lines. No third-party barcode code: the symbol table
and the encoder are written here and checked against hand-computed references
and an independent decoder in the tests.

## Releasing

1. Add a `## [x.y.z] - date` section to `CHANGELOG.md`.
2. `npm version patch|minor|major`.
3. Push to `master`. `publish.yml` runs the same gates, smoke-tests the packed
   tarball, publishes to npm with provenance using the repository's
   `NPM_ACCESS_TOKEN` secret, tags `vx.y.z` and creates the GitHub Release.

## License

[MIT](./LICENSE)
