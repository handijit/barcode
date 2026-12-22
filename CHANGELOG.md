# Changelog

All notable changes to this package are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the package follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.4.0] - 2026-12-22

### Fixed

- **No label prints a barcode a scanner cannot read.** The bars of the 100×50 shelf label had 27.5 mm:
  "DEPO-12-04" got 0.17 mm a module, 22 characters 0.09 mm. The floor is 0.25 mm, two dots of a
  203 dpi head and GS1's minimum. Under it the bars of the 100×50 shelf label and of the vehicle
  intake label take the label's width, on whole dots; labels above it print byte for byte as before.

### Changed

- A code whose bars would be under 0.25 mm in every layout of the label throws `RangeError` (every
  size and template with bars) instead of printing unreadable. A code the bars cannot carry is
  a `TypeError`, as before.

## [2.3.0] - 2026-12-22

### Fixed

- **`shelfLabelDocument` and `partLabelDocument` never cut a code**, in every size. A long shelf code
  printed as "DEP…" on the 100×50 label, and a stock code lost its end beside a long shelf on the
  small ones. The shelf code, the code under the bars, the stock code and the framed shelf now print
  smaller, then in lines, in the same place. A label whose codes fit prints byte for byte as before.

## [2.2.0] - 2026-12-22

### Added

- `partLabelDocument(part, { size })`: the part or product label in `40x30`, `60x40` and `100x50`
  beside the default `50x30`. Type `PartLabelSize`.
- `shelfLabelDocument(labels, { size })`: the shelf label in `40x30` and `60x40` beside the default
  `100x50`; on the small ones the bars stand under the text over the label's width. Type
  `ShelfLabelSize`.
- `title` option on both: the HTML document's title (default "Parça etiketi", "Raf etiketi").

The two approved designs print exactly as before.

## [2.1.0] - 2026-12-20

### Added

- `deviceIntakeLabelDocument(label, options?)` (60×40): the device intake label, the vehicle
  intake label's layout for a phone, a tablet or an appliance: the work order no and the time it
  came in, the device's name in the frame, its identity (IMEI or serial no) under it, the
  customer and the work type, and the Code 128 of the work order no. Type `DeviceIntakeLabel`.

## [2.0.1] - 2026-12-18

### Fixed

- The maintenance card says "Son bakım –" before a vehicle's first maintenance instead of
  leaving its right column empty.

## [2.0.0] - 2026-12-18

### Added

- `vehicleIntakeLabelDocument(label, options?)` (60×40) and `maintenanceCardDocument(card,
options?)` (100×50): the vehicle intake label and the vehicle maintenance card of the
  approved designs (owner, 18 Dec 2026).
- `fontCss` option on every label template: the `@font-face` rules of Archivo, Inter and IBM
  Plex Mono to embed. Types `LabelDocumentOptions`, `VehicleIntakeLabel`, `MaintenanceCard`.

### Changed (breaking)

- `partLabelDocument` and `shelfLabelDocument` print the approved designs and replace the old
  ones: a part label is 50×30 with `name`, `brand`, `oemNo`, `stockCode` (the barcode) and
  `shelf` (`partNo`, `code` and `size` are gone); a shelf label is 100×50 with `shelf`,
  `description`, `group`, `partCount` and `code` (`name`, `partNo` and `size` are gone).
- Labels print black on white only, no line under 0.3 mm, long texts ellipsized on one line;
  their classes are namespaced `hdl-`.

## [1.2.0] - 2026-12-16

### Added

- `LABEL_SIZES` and `LabelSize`: the part and shelf label sizes `40x30`, `50x30`, `60x40` and
  `100x50` (millimetres, width × height); `labelPrintCss` accepts them.
- `partLabelDocument(part, options?)`: `count` copies (1–500, default 1) of a part label (name,
  `Parça no`, Code 128 barcode, optional `Raf`) as one standalone printable HTML document, one
  page per copy, default size `50x30`.
- `shelfLabelDocument(labels, options?)`: one shelf label per entry (large shelf code, name,
  `Parça no`, Code 128 barcode) as one standalone printable HTML document, default size
  `100x50`.
- Types `LabelDocument`, `PartLabel` and `ShelfLabel`. Both templates size the barcode's module
  width so the symbol, quiet zones included, fits the label width.

## [1.1.0] - 2026-12-12

### Added

- `encodeGs1128(elementString)`: GS1-128 module widths with FNC1 after the start symbol and
  every GS (`"\x1D"`) as the FNC1 separator after a variable-length field, planned by the same
  shortest-sequence encoder. `encodeCode128`, `code128Svg` and the label helpers give the same
  output as in 1.0.0.

## [1.0.0] - 2026-11-27

First release.

### Added

- `encodeCode128(text)`: Code 128 encoder for ASCII 0–127 with optimal code set
  selection (shortest symbol sequence over sets A, B and C, including SHIFT),
  mod-103 check symbol and stop pattern; returns bar/space module widths.
- `code128Svg(text, options?)`: SVG string renderer (no DOM needed) with
  `moduleWidth`, `unit` (`px` / `mm`), `height`, `quietZone`, `showText`,
  `fontSize`, `foreground`, `background` and `title` options.
- `LABEL_SIZES` (`100x100`, `100x150`, `a4`, in millimetres) and
  `labelPrintCss(size)` for edge-to-edge `@page` print rules.

[Unreleased]: https://github.com/handijit/barcode/compare/v1.2.0...HEAD
[1.2.0]: https://github.com/handijit/barcode/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/handijit/barcode/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/handijit/barcode/releases/tag/v1.0.0
