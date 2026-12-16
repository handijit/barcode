import code128Svg from "../modules/code128-svg";
import encodeCode128 from "../modules/encode-code128";
import labelPrintCss from "../modules/label-print-css";
import type { LabelSize } from "../modules/label-sizes";
import { labelDimensions } from "./label-size.helper";
import { escapeXml } from "./xml.helper";

type LabelDocument = {
  /** One complete standalone HTML document, one `<section class="hd-label">` per page. */
  readonly html: string;
  /** Page width in millimetres (`LABEL_SIZES[size].width`). */
  readonly widthMm: number;
  /** Page height in millimetres (`LABEL_SIZES[size].height`). */
  readonly heightMm: number;
  /** Number of pages, which is the number of labels. */
  readonly pages: number;
};

/** One kind of text line on a label; sizes are in millimetres on the 40×30 reference label. */
type LineStyle = {
  readonly className: string;
  readonly fontSize: number;
  readonly lines: number;
  readonly bold: boolean;
};

type LabelLine = { readonly style: LineStyle; readonly text: string };

/** The content of one label: text lines, the Code 128 barcode of `code`, more text lines. */
type LabelContent = {
  readonly above: readonly LabelLine[];
  readonly code: string;
  readonly below: readonly LabelLine[];
};

type LabelTemplate = {
  readonly caller: string;
  readonly title: string;
  readonly styles: readonly LineStyle[];
};

// Every length scales with the label: 1 on the 40×30 reference, capped so A4 stays sensible.
const REFERENCE_WIDTH_MM = 40;
const REFERENCE_HEIGHT_MM = 30;
const MAX_SCALE = 3;
const PADDING_MM = 1.5;
const GAP_MM = 0.8;
const LINE_HEIGHT = 1.2;
const BARCODE_FONT_MM = 2.2;
// code128Svg's text line is 1.4 em tall and its quiet zone 10 modules on each side.
const BARCODE_TEXT_LINE_EM = 1.4;
const QUIET_ZONE_MODULES = 20;
const MAX_BAR_HEIGHT_MM = 15;
const MIN_BAR_HEIGHT_MM = 1;
// The code128Svg default; narrower only when the symbol would not fit the label otherwise.
const MAX_MODULE_WIDTH_MM = 0.33;
// Monospace glyphs are about 0.6 em wide; the barcode text must not be wider than the bars.
const MONOSPACE_ADVANCE_EM = 0.62;
const MODULE_PRECISION = 10_000;
const FONT_STACK =
  'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';

const mm = (value: number): string => `${Number(value.toFixed(3))}mm`;

/** Scale factor of every length on a `width` × `height` label (1 on the 40×30 reference). */
const labelScale = (width: number, height: number): number =>
  Math.min(height / REFERENCE_HEIGHT_MM, width / REFERENCE_WIDTH_MM, MAX_SCALE);

/** Width left for the content of a `width` × `height` label, in millimetres. */
const usableWidthMm = (width: number, height: number): number =>
  width - 2 * PADDING_MM * labelScale(width, height);

const styleCss = (
  { className, fontSize, lines, bold }: LineStyle,
  scale: number
): string => {
  const size = fontSize * scale;
  const clamp =
    lines > 1
      ? `display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${lines};line-clamp:${lines}`
      : "white-space:nowrap;text-overflow:ellipsis";
  return `.${className}{font-size:${mm(size)};line-height:${LINE_HEIGHT};max-height:${mm(size * LINE_HEIGHT * lines)};font-weight:${bold ? 700 : 400};${clamp}}`;
};

const lineHeightMm = ({ style }: LabelLine, scale: number): number =>
  style.fontSize * scale * LINE_HEIGHT * style.lines;

const renderLine = ({ style, text }: LabelLine): string =>
  `<div class="${style.className}">${escapeXml(text)}</div>`;

const renderLabel = (
  { above, code, below }: LabelContent,
  width: number,
  height: number
): string => {
  const scale = labelScale(width, height);
  const lines = [...above, ...below];
  const textHeight = lines.reduce(
    (total, line) => total + lineHeightMm(line, scale),
    0
  );
  const barcodeFont = BARCODE_FONT_MM * scale;
  // The barcode takes the height the text lines, the gaps and its own text line leave.
  const freeHeight =
    height -
    2 * PADDING_MM * scale -
    GAP_MM * scale * lines.length -
    textHeight -
    barcodeFont * BARCODE_TEXT_LINE_EM;
  const barHeight = Math.max(
    MIN_BAR_HEIGHT_MM,
    Math.min(freeHeight, MAX_BAR_HEIGHT_MM * scale)
  );
  const modules =
    encodeCode128(code).reduce((total, width) => total + width, 0) +
    QUIET_ZONE_MODULES;
  // Rounded down to the SVG's precision, so the rendered width never exceeds the usable width.
  const moduleWidth = Math.min(
    MAX_MODULE_WIDTH_MM,
    Math.floor((usableWidthMm(width, height) / modules) * MODULE_PRECISION) /
      MODULE_PRECISION
  );
  const svg = code128Svg(code, {
    unit: "mm",
    moduleWidth,
    height: barHeight,
    fontSize: Math.min(
      barcodeFont,
      (modules * moduleWidth) / (MONOSPACE_ADVANCE_EM * code.length)
    ),
  });
  return `<section class="hd-label">${above.map(renderLine).join("")}${svg}${below.map(renderLine).join("")}</section>`;
};

/**
 * Renders `labels` as one standalone HTML document on `size` pages, one label per page, each
 * label repeated `copies` times.
 */
const renderLabelDocument = (
  { caller, title, styles }: LabelTemplate,
  size: LabelSize,
  labels: readonly LabelContent[],
  copies = 1
): LabelDocument => {
  const { width, height } = labelDimensions(size, caller);
  const scale = labelScale(width, height);
  const css = [
    labelPrintCss(size),
    "html,body{margin:0;padding:0;background:#fff;color:#000}",
    `.hd-label{box-sizing:border-box;width:${mm(width)};height:${mm(height)};padding:${mm(PADDING_MM * scale)};display:flex;flex-direction:column;justify-content:center;gap:${mm(GAP_MM * scale)};overflow:hidden;background:#fff;color:#000;font-family:${FONT_STACK};break-after:page;print-color-adjust:exact;-webkit-print-color-adjust:exact}`,
    ".hd-label:last-child{break-after:auto}",
    ".hd-label>*{flex:none;min-width:0;overflow:hidden}",
    ".hd-label>svg{display:block;margin:0 auto}",
    ...styles.map((style) => styleCss(style, scale)),
  ].join("");
  const sections = labels
    .map((label) => renderLabel(label, width, height).repeat(copies))
    .join("");
  return {
    html: `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${escapeXml(title)}</title><style>${css}</style></head><body>${sections}</body></html>`,
    widthMm: width,
    heightMm: height,
    pages: labels.length * copies,
  };
};

export { labelScale, renderLabelDocument, usableWidthMm };
export type { LabelContent, LabelDocument, LineStyle };
