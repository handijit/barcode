import {
  barcode,
  checkCount,
  labelDocument,
  layoutOf,
  line,
  optional,
  px,
  required,
  text,
} from "../helpers/label-document.helper";
import type {
  LabelDocument,
  SizedLabelOptions,
} from "../helpers/label-document.helper";

type PartLabel = {
  /** Part name (Archivo 700, one line). */
  readonly name: string;
  /** Brand, printed before the OEM number ("Bosch · 0 451 103 316"); none when empty. */
  readonly brand?: string | null;
  /** OEM / manufacturer part number; none when empty. */
  readonly oemNo?: string | null;
  /** The stock code: the Code 128 barcode encodes it and it prints under the bars. */
  readonly stockCode: string;
  /** Shelf code, printed framed as "Raf <shelf>"; none when empty. */
  readonly shelf?: string | null;
};

/** The sizes the part label is laid out for. */
type PartLabelSize = "40x30" | "50x30" | "60x40" | "100x50";

type PartLabelOptions = SizedLabelOptions<PartLabelSize> & {
  /** Number of copies, one page each: an integer from 1 to 500 (default 1). */
  count?: number;
};

const CALLER = "partLabelDocument";

type PartLayout = {
  /** Padding top, sides and bottom, then the gap between the rows (design px, 8 = 1 mm). */
  readonly space: readonly [number, number, number, number];
  /** Font sizes of the name, the brand line and the foot (design px). */
  readonly font: readonly [number, number, number];
  /** The box of the bars: width and height in millimetres. */
  readonly bars: readonly [number, number];
};

// 50×30 is the approved design (owner, 18 Dec 2026), drawn at 8 px a millimetre; the other sizes
// are the same rows, scaled to their paper.
const LAYOUTS: Readonly<Record<PartLabelSize, PartLayout>> = {
  "40x30": { space: [16, 16, 12, 6], font: [26, 16, 18], bars: [36, 8] },
  "50x30": { space: [16, 20, 12, 6], font: [30, 16, 18], bars: [45, 8] },
  "60x40": { space: [20, 24, 16, 8], font: [38, 20, 22], bars: [54, 12] },
  "100x50": { space: [28, 36, 24, 10], font: [56, 28, 30], bars: [91, 16] },
};

const cssOf = ({
  space: [top, side, bottom, gap],
  font: [name, sub, foot],
}: PartLayout): string =>
  [
    `.hdl-part{padding:${px(top)} ${px(side)} ${px(bottom)};display:flex;flex-direction:column;gap:${px(gap)}}`,
    `.hdl-part__name{margin:0;font-weight:700;font-size:${px(name)};line-height:1.1}`,
    `.hdl-part__sub{font-size:${px(sub)};line-height:1.2}`,
    `.hdl-part__bars{margin-top:auto}`,
    `.hdl-part__foot{display:flex;justify-content:space-between;align-items:baseline;gap:${px(8)}}`,
    `.hdl-part__code{font-size:${px(foot)};font-weight:600}`,
    `.hdl-part__shelf{flex:none;font-size:${px(foot)};font-weight:600;border:${line(2)} solid #000;border-radius:${px(6)};padding:0 ${px(8)}}`,
  ].join("");

/**
 * The part or product label (50×30 mm unless `size` says otherwise, thermal, black only): the part's name, its brand and OEM number, the
 * Code 128 of its stock code, then the stock code and the framed shelf. `count` copies, one page
 * each.
 */
const partLabelDocument = (
  part: PartLabel,
  { count = 1, fontCss, size = "50x30", title }: PartLabelOptions = {}
): LabelDocument => {
  checkCount(CALLER, count);
  const layout = layoutOf(CALLER, LAYOUTS, size);
  const name = required(CALLER, "name", part.name);
  const stockCode = required(CALLER, "stockCode", part.stockCode);
  const sub = [optional(part.brand), optional(part.oemNo)]
    .filter((each): each is string => each !== null)
    .join(" · ");
  const shelf = optional(part.shelf);
  const section = `<section class="hdl-label hdl-part"><h1 class="hdl-part__name hdl-display hdl-one">${text(name)}</h1><div class="hdl-part__sub hdl-one">${sub === "" ? "&nbsp;" : text(sub)}</div><div class="hdl-part__bars">${barcode(stockCode, ...layout.bars)}</div><div class="hdl-part__foot"><span class="hdl-part__code hdl-mono hdl-one">${text(stockCode)}</span>${shelf === null ? "" : `<span class="hdl-part__shelf hdl-mono">Raf ${text(shelf)}</span>`}</div></section>`;
  return labelDocument(
    {
      title: optional(title) ?? "Parça etiketi",
      size,
      css: cssOf(layout),
      ...(fontCss === undefined ? {} : { fontCss }),
    },
    Array.from({ length: count }, () => section)
  );
};

export type { PartLabel, PartLabelOptions, PartLabelSize };
export default partLabelDocument;
