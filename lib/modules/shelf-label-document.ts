import {
  displayAdvance,
  fitText,
  fittedStyle,
  linesHtml,
} from "../helpers/fit-text.helper";
import {
  barcode,
  hasReadableBars,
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

type ShelfLabel = {
  /** Shelf code ("A-03-2"), the label's dominant text. */
  readonly shelf: string;
  /** Where it is, in words ("A bloğu · 3. raf · 2. göz"); none when empty. */
  readonly description?: string | null;
  /** The group of what it holds ("Filtreler"); none when empty. */
  readonly group?: string | null;
  /** How many parts are on it; none when null. */
  readonly partCount?: number | null;
  /** What the Code 128 encodes and prints under the bars (default: `shelf`). */
  readonly code?: string | null;
};

/** The sizes the shelf label is laid out for. */
type ShelfLabelSize = "40x30" | "60x40" | "100x50";

type ShelfLabelOptions = SizedLabelOptions<ShelfLabelSize>;

const CALLER = "shelfLabelDocument";

type ShelfLayout = {
  /** The box of the bars: width and height in millimetres. */
  readonly bars: readonly [number, number];
  /** The room of the shelf code: line width, font size and letter spacing (design px). */
  readonly code: readonly [number, number, number];
};

type ShelfLayouts = ShelfLayout & {
  readonly css: string;
  /** The layout of a code whose bars would be too thin to scan in the size's own. */
  readonly under?: ShelfLayout;
};

/** The shelf code's line height, in its font size. */
const CODE_LEADING = 0.95;

// The approved design (owner, 18 Dec 2026): 100×50 mm, drawn at 8 px a millimetre.
const WIDE_CSS = [
  `.hdl-shelf{padding:${px(28)} ${px(36)};display:flex;gap:${px(36)};align-items:stretch}`,
  `.hdl-shelf__main{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:${px(8)}}`,
  `.hdl-shelf__caption{font-size:${px(20)};font-weight:600;letter-spacing:${px(2)}}`,
  `.hdl-shelf__code{margin:0;font-weight:800;font-size:${px(120)};line-height:.95;letter-spacing:${px(2)}}`,
  `.hdl-shelf__where{font-size:${px(22)};line-height:1.3}`,
  `.hdl-shelf__foot{margin-top:auto;border-top:${line(3)} solid #000;padding-top:${px(12)};font-size:${px(22)};font-weight:600;line-height:1.3}`,
  `.hdl-shelf__side{width:${px(220)};flex:none;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:${px(10)}}`,
  `.hdl-shelf__text{max-width:100%;font-size:${px(20)};font-weight:600}`,
].join("");

/** The class of a label whose bars stand under the text though its size puts them beside it. */
const UNDER = "hdl-shelf--under";
// The same rows as the small sizes, on the 100×50 paper.
const UNDER_CSS = [
  `.${UNDER}{flex-direction:column;justify-content:space-between;gap:0}`,
  `.${UNDER} .hdl-shelf__main{flex:none;gap:${px(6)}}`,
  `.${UNDER} .hdl-shelf__caption{line-height:1.1}`,
  `.${UNDER} .hdl-shelf__code{font-size:${px(88)};letter-spacing:${px(1)}}`,
  `.${UNDER} .hdl-shelf__foot{padding-top:${px(6)}}`,
  `.${UNDER} .hdl-shelf__side{width:auto;gap:${px(6)}}`,
].join("");

/**
 * The small sizes: the same parts, the bars under the text over the label's whole width (beside it
 * they would be too narrow to scan). Lengths in design px.
 */
const stackedCss = ({
  padding: [block, inline],
  gap,
  code,
  text: size,
}: {
  padding: readonly [number, number];
  gap: number;
  code: number;
  text: number;
}): string =>
  [
    `.hdl-shelf{padding:${px(block)} ${px(inline)};display:flex;flex-direction:column;justify-content:space-between}`,
    `.hdl-shelf__main{min-width:0;display:flex;flex-direction:column;gap:${px(gap)}}`,
    `.hdl-shelf__caption{font-size:${px(size)};font-weight:600;letter-spacing:${px(1)};line-height:1.1}`,
    `.hdl-shelf__code{margin:0;font-weight:800;font-size:${px(code)};line-height:.95;letter-spacing:${px(1)}}`,
    `.hdl-shelf__where{font-size:${px(size)};line-height:1.3}`,
    `.hdl-shelf__foot{border-top:${line(2)} solid #000;padding-top:${px(gap)};font-size:${px(size)};font-weight:600;line-height:1.3}`,
    `.hdl-shelf__side{display:flex;flex-direction:column;align-items:center;gap:${px(gap)}}`,
    `.hdl-shelf__text{max-width:100%;font-size:${px(size)};font-weight:600;line-height:1.2}`,
  ].join("");

const LAYOUTS: Readonly<Record<ShelfLabelSize, ShelfLayouts>> = {
  "40x30": {
    css: stackedCss({ padding: [10, 16], gap: 3, code: 52, text: 16 }),
    bars: [36, 7],
    code: [288, 52, 1],
  },
  "60x40": {
    css: stackedCss({ padding: [16, 24], gap: 5, code: 76, text: 18 }),
    bars: [54, 10],
    code: [432, 76, 1],
  },
  "100x50": {
    css: WIDE_CSS,
    bars: [27.5, 18.75],
    code: [472, 120, 2],
    under: {
      bars: [91, 14],
      code: [728, 88, 1],
    },
  },
};

/** The shelf code: as designed when it fits, else whole in the same box, smaller or in lines. */
const shelfHtml = (shelf: string, { code }: ShelfLayout): string => {
  const [width, size, spacing] = code;
  const fitted = fitText(shelf, {
    width,
    size,
    floor: size / 2,
    advance: displayAdvance,
    spacing,
  });
  return fitted === null
    ? `<h1 class="hdl-shelf__code hdl-display hdl-one">${text(shelf)}</h1>`
    : `<h1 class="hdl-shelf__code hdl-display" style="${fittedStyle(fitted.size, (size * CODE_LEADING) / fitted.lines.length)}">${linesHtml(fitted)}</h1>`;
};

/** "Filtreler · 6 parça": the group and the count, whichever is given. */
const footOf = (group: string | null, count: number | null): string =>
  [group, count === null ? null : `${String(count)} parça`]
    .filter((each): each is string => each !== null)
    .join(" · ");

/**
 * Shelf labels (100×50 mm unless `size` says otherwise, thermal, black only), one page each: "RAF", the shelf code very large,
 * where it is, a rule, its group and part count; on the right (under them on the small
 * sizes) the Code 128 of its code with the code under it. A long code is never cut: it gets
 * smaller, then breaks into lines. Bars that would be too thin to scan beside the text stand under
 * it, over the label's width; a code too long for that too throws RangeError.
 */
const shelfLabelDocument = (
  labels: readonly ShelfLabel[],
  { fontCss, size = "100x50", title }: ShelfLabelOptions = {}
): LabelDocument => {
  if (!Array.isArray(labels) || labels.length === 0) {
    throw new RangeError(`${CALLER}: labels must hold at least one label`);
  }
  const layout = layoutOf(CALLER, LAYOUTS, size);
  let hasUnder = false;
  const sections = labels.map((label) => {
    const shelf = required(CALLER, "shelf", label.shelf);
    const code = optional(label.code) ?? shelf;
    const where = optional(label.description);
    const count =
      typeof label.partCount === "number" && Number.isFinite(label.partCount)
        ? Math.max(0, Math.round(label.partCount))
        : null;
    const foot = footOf(optional(label.group), count);
    const under = hasReadableBars(code, layout.bars[0])
      ? undefined
      : layout.under;
    if (under !== undefined) hasUnder = true;
    const own = under ?? layout;
    return `<section class="hdl-label hdl-shelf${under === undefined ? "" : ` ${UNDER}`}"><div class="hdl-shelf__main"><span class="hdl-shelf__caption">RAF</span>${shelfHtml(shelf, own)}<span class="hdl-shelf__where hdl-one">${where === null ? "&nbsp;" : text(where)}</span><div class="hdl-shelf__foot hdl-one">${foot === "" ? "&nbsp;" : text(foot)}</div></div><div class="hdl-shelf__side">${barcode(CALLER, code, own.bars, under !== undefined)}<span class="hdl-shelf__text hdl-mono hdl-one">${text(code)}</span></div></section>`;
  });
  return labelDocument(
    {
      title: optional(title) ?? "Raf etiketi",
      size,
      css: hasUnder ? `${layout.css}${UNDER_CSS}` : layout.css,
      ...(fontCss === undefined ? {} : { fontCss }),
    },
    sections
  );
};

export type { ShelfLabel, ShelfLabelOptions, ShelfLabelSize };
export default shelfLabelDocument;
