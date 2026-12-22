import code128Svg from "../modules/code128-svg";
import encodeCode128 from "../modules/encode-code128";
import labelPrintCss from "../modules/label-print-css";
import type { LabelSize } from "../modules/label-sizes";
import { labelDimensions } from "./label-size.helper";
import { escapeXml } from "./xml.helper";

type LabelDocument = {
  /** One complete standalone HTML document, one `<section class="hdl-label">` per page. */
  readonly html: string;
  /** Page width in millimetres (`LABEL_SIZES[size].width`). */
  readonly widthMm: number;
  /** Page height in millimetres (`LABEL_SIZES[size].height`). */
  readonly heightMm: number;
  /** Number of pages, which is the number of labels. */
  readonly pages: number;
};

/** What every label document takes beside its content. */
type LabelDocumentOptions = {
  /**
   * `@font-face` rules for Archivo, Inter and IBM Plex Mono (the fonts as `data:` URLs, the way a
   * program embeds them in its printouts, e.g. `@handijitcom/print`'s `readDocumentCss`). Without
   * them the label falls back to the system's faces; the layout stays the same.
   */
  fontCss?: string;
};

/** What a label made in several sizes takes beside its content. */
type SizedLabelOptions<Size extends LabelSize> = LabelDocumentOptions & {
  /** The label's size, one of the sizes the template is laid out for. */
  size?: Size;
  /**
   * The HTML document's title (the print job's name; never printed on the label). Blank is the
   * template's own title.
   */
  title?: string;
};

const MAX_COPIES = 500;
// The thinnest line a thermal head prints reliably (the owner's label rules, 18 Dec 2026).
const MIN_LINE_MM = 0.3;
const MAX_MODULE_WIDTH_MM = 0.5;
/** A dot of a 203 dpi thermal head (8 dots a millimetre). */
const DOT_MM = 0.125;
/**
 * The thinnest module that prints readable: two dots. GS1 sets the same floor for GS1-128 ("the
 * X-dimension should never be less than 0.250 millimetres", GS1 UK). A head rounds every edge to a
 * dot, so a measured pair of elements is up to a dot off; Code 128 tells them apart by half a
 * module, and a dot is half a module at two dots.
 */
const MIN_MODULE_WIDTH_MM = 2 * DOT_MM;
const QUIET_ZONE_MODULES = 10;
const MODULE_PRECISION = 1000;

const FONTS = {
  display: `Archivo,system-ui,-apple-system,"Segoe UI","Helvetica Neue",Arial,sans-serif`,
  body: `Inter,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif`,
  mono: `"IBM Plex Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace`,
} as const;

/** A length of the 8 px = 1 mm design as CSS millimetres. */
const px = (value: number): string => `${Number((value / 8).toFixed(3))}mm`;

/** A frame or rule of the design: at least `MIN_LINE_MM` thick. */
const line = (designPx: number): string =>
  `${Number(Math.max(designPx / 8, MIN_LINE_MM).toFixed(3))}mm`;

/** Text, escaped for the HTML of a label. */
const text = (value: string): string => escapeXml(value);

/** The module width a Code 128 of `code` gets in `widthMm`, quiet zones included. */
const moduleWidthIn = (code: string, widthMm: number): number => {
  const modules =
    encodeCode128(code).reduce((total, width) => total + width, 0) +
    2 * QUIET_ZONE_MODULES;
  return Math.min(
    MAX_MODULE_WIDTH_MM,
    Math.floor((widthMm / modules) * MODULE_PRECISION) / MODULE_PRECISION
  );
};

/** Whether a scanner can read the bars of `code` in `widthMm`. */
const hasReadableBars = (code: string, widthMm: number): boolean =>
  moduleWidthIn(code, widthMm) >= MIN_MODULE_WIDTH_MM;

/**
 * A Code 128 barcode of `code` that fits `widthMm` × `heightMm` exactly or narrower, no text.
 * Throws RangeError, naming `caller`, for a code whose bars would be too thin to scan: a label is
 * never printed with a barcode that cannot be read. `isOnDots` rounds the modules down to whole
 * dots of the printer.
 */
const barcode = (
  caller: string,
  code: string,
  [widthMm, heightMm]: readonly [number, number],
  isOnDots = false
): string => {
  const widest = moduleWidthIn(code, widthMm);
  if (widest < MIN_MODULE_WIDTH_MM) {
    throw new RangeError(
      `${caller}: the barcode of "${code}" does not fit this label; its bars would be ${widest} mm, under the ${MIN_MODULE_WIDTH_MM} mm a scanner reads. Use a wider label or a shorter code`
    );
  }
  return code128Svg(code, {
    unit: "mm",
    moduleWidth: isOnDots ? Math.floor(widest / DOT_MM) * DOT_MM : widest,
    height: heightMm,
    quietZone: QUIET_ZONE_MODULES,
    showText: false,
    title: code,
  });
};

/** A kilometre reading as people write it: "84.250 km". */
const kmText = (km: number): string =>
  `${String(Math.round(km)).replace(/\B(?=(\d{3})+(?!\d))/g, ".")} km`;

/** Checks a copy count: an integer from 1 to 500. */
const checkCount = (caller: string, count: number): void => {
  if (!Number.isInteger(count) || count < 1 || count > MAX_COPIES) {
    throw new RangeError(
      `${caller}: count must be an integer from 1 to ${MAX_COPIES}, received ${String(count)}`
    );
  }
};

/** Checks a required text: a non-empty string. */
const required = (caller: string, name: string, value: unknown): string => {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`${caller}: ${name} must be a non-empty string`);
  }
  return value;
};

/** The layout of `size`; throws TypeError, naming `caller`, for a size the template is not made in. */
const layoutOf = <Size extends LabelSize, Layout>(
  caller: string,
  layouts: Readonly<Record<Size, Layout>>,
  size: Size
): Layout => {
  if (!Object.hasOwn(layouts, size)) {
    const expected = Object.keys(layouts)
      .map((key) => `"${key}"`)
      .join(", ");
    throw new TypeError(
      `${caller}: unknown label size ${String(size)}; expected one of ${expected}`
    );
  }
  return layouts[size];
};

/** An optional text: null, undefined or blank is none. */
const optional = (value: string | null | undefined): string | null =>
  typeof value === "string" && value.trim() !== "" ? value : null;

/**
 * One standalone HTML document of `sections` (one label each) on `size` pages: black on white
 * (thermal printing), the label's own `css`, the fonts when given.
 */
const labelDocument = (
  {
    title,
    size,
    css,
    fontCss,
  }: { title: string; size: LabelSize; css: string; fontCss?: string },
  sections: readonly string[]
): LabelDocument => {
  const { width, height } = labelDimensions(size, title);
  const style = [
    typeof fontCss === "string" ? fontCss : "",
    labelPrintCss(size),
    "html,body{margin:0;padding:0;background:#fff;color:#000}",
    `.hdl-label{box-sizing:border-box;width:${width}mm;height:${height}mm;overflow:hidden;position:relative;background:#fff;color:#000;font-family:${FONTS.body};break-after:page;print-color-adjust:exact;-webkit-print-color-adjust:exact}`,
    ".hdl-label:last-child{break-after:auto}",
    ".hdl-label *{box-sizing:border-box}",
    ".hdl-one{display:block;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    `.hdl-mono{font-family:${FONTS.mono}}`,
    `.hdl-display{font-family:${FONTS.display}}`,
    ".hdl-label svg{display:block}",
    css,
  ].join("");
  return {
    html: `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${text(title)}</title><style>${style}</style></head><body>${sections.join("")}</body></html>`,
    widthMm: width,
    heightMm: height,
    pages: sections.length,
  };
};

export {
  barcode,
  checkCount,
  hasReadableBars,
  kmText,
  labelDocument,
  layoutOf,
  line,
  optional,
  px,
  required,
  text,
};
export type { LabelDocument, LabelDocumentOptions, SizedLabelOptions };
