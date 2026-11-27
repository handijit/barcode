import { escapeXml } from "../helpers/xml.helper";
import encodeCode128 from "./encode-code128";

type LengthUnit = "px" | "mm";

type Code128SvgOptions = {
  /** Width of the narrowest bar, in `unit` (default 2 px or 0.33 mm). */
  moduleWidth?: number;
  /** Unit of every length option and of the SVG size (default "px"). */
  unit?: LengthUnit;
  /** Bar height excluding the text line, in `unit` (default 80 px or 15 mm). */
  height?: number;
  /** Blank margin on the left and right, in modules (default 10, the Code 128 minimum). */
  quietZone?: number;
  /** Print the encoded text under the bars (default true). */
  showText?: boolean;
  /** Font size of the text line, in `unit` (default 14 px or 3 mm). */
  fontSize?: number;
  /** Colour of the bars and the text (default "#000000"). */
  foreground?: string;
  /** Colour of the background, quiet zones included (default "#ffffff"). */
  background?: string;
  /** Accessible name, emitted as `<title>` and `aria-label` (default: `aria-label` is the text). */
  title?: string;
};

const UNIT_DEFAULTS = {
  px: { moduleWidth: 2, height: 80, fontSize: 14 },
  mm: { moduleWidth: 0.33, height: 15, fontSize: 3 },
} as const;
const DEFAULT_QUIET_ZONE = 10;
const DEFAULT_FOREGROUND = "#000000";
const DEFAULT_BACKGROUND = "#ffffff";
// Text line below the bars, in ems: the baseline sits 1.1 em under the bars, the line ends 1.4 em down.
const TEXT_BASELINE_EM = 1.1;
const TEXT_LINE_EM = 1.4;
// Enough for 0.001 mm / 0.001 px precision while cutting floating-point noise (0.9900000000000001).
const DECIMALS = 4;

const formatNumber = (value: number): string =>
  String(Number(value.toFixed(DECIMALS)));

const positiveOr = (value: number | undefined, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : fallback;

/** Renders `text` as a Code 128 barcode SVG string; needs no DOM. */
const code128Svg = (
  text: string,
  {
    unit,
    moduleWidth,
    height,
    quietZone,
    showText = true,
    fontSize,
    foreground = DEFAULT_FOREGROUND,
    background = DEFAULT_BACKGROUND,
    title,
  }: Code128SvgOptions = {}
): string => {
  const widths = encodeCode128(text);
  const lengthUnit: LengthUnit = unit === "mm" ? "mm" : "px";
  const defaults = UNIT_DEFAULTS[lengthUnit];
  const moduleSize = positiveOr(moduleWidth, defaults.moduleWidth);
  const barHeight = positiveOr(height, defaults.height);
  const textSize = positiveOr(fontSize, defaults.fontSize);
  const margin =
    typeof quietZone === "number" &&
    Number.isFinite(quietZone) &&
    quietZone >= 0
      ? Math.floor(quietZone)
      : DEFAULT_QUIET_ZONE;
  const hasText = showText !== false;

  // Positions are counted in whole modules and scaled once, so no rounding error accumulates
  // from bar to bar.
  const bars: string[] = [];
  let cursor = margin;
  widths.forEach((width, index) => {
    if (index % 2 === 0) {
      const barWidth = formatNumber(width * moduleSize);
      bars.push(
        `M${formatNumber(cursor * moduleSize)} 0h${barWidth}v${formatNumber(barHeight)}h-${barWidth}z`
      );
    }
    cursor += width;
  });

  const totalWidth = formatNumber((cursor + margin) * moduleSize);
  const totalHeight = formatNumber(
    barHeight + (hasText ? textSize * TEXT_LINE_EM : 0)
  );
  const hasTitle = typeof title === "string" && title.length > 0;
  const label = escapeXml(hasTitle ? title : text);
  const fill = escapeXml(foreground);

  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}${lengthUnit}" height="${totalHeight}${lengthUnit}" viewBox="0 0 ${totalWidth} ${totalHeight}" role="img" aria-label="${label}">`,
    hasTitle ? `<title>${label}</title>` : "",
    `<rect width="${totalWidth}" height="${totalHeight}" fill="${escapeXml(background)}"/>`,
    `<path fill="${fill}" shape-rendering="crispEdges" d="${bars.join("")}"/>`,
    hasText
      ? `<text x="${formatNumber(((cursor + margin) * moduleSize) / 2)}" y="${formatNumber(barHeight + textSize * TEXT_BASELINE_EM)}" fill="${fill}" font-family="monospace" font-size="${formatNumber(textSize)}" text-anchor="middle">${escapeXml(text)}</text>`
      : "",
    "</svg>",
  ];
  return parts.join("");
};

export type { Code128SvgOptions, LengthUnit };
export default code128Svg;
