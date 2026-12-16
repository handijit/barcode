# Changelog

All notable changes to this package are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and the package follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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
