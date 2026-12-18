import {
  barcode,
  checkCount,
  labelDocument,
  line,
  optional,
  px,
  required,
  text,
} from "../helpers/label-document.helper";
import type {
  LabelDocument,
  LabelDocumentOptions,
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

type PartLabelOptions = LabelDocumentOptions & {
  /** Number of copies, one page each: an integer from 1 to 500 (default 1). */
  count?: number;
};

const CALLER = "partLabelDocument";

// The approved design (owner, 18 Dec 2026): 50×30 mm, drawn at 8 px a millimetre.
const CSS = [
  `.hdl-part{padding:${px(16)} ${px(20)} ${px(12)};display:flex;flex-direction:column;gap:${px(6)}}`,
  `.hdl-part__name{margin:0;font-weight:700;font-size:${px(30)};line-height:1.1}`,
  `.hdl-part__sub{font-size:${px(16)};line-height:1.2}`,
  `.hdl-part__bars{margin-top:auto}`,
  `.hdl-part__foot{display:flex;justify-content:space-between;align-items:baseline;gap:${px(8)}}`,
  `.hdl-part__code{font-size:${px(18)};font-weight:600}`,
  `.hdl-part__shelf{flex:none;font-size:${px(18)};font-weight:600;border:${line(2)} solid #000;border-radius:${px(6)};padding:0 ${px(8)}}`,
].join("");

/**
 * The part label (50×30 mm, thermal, black only): the part's name, its brand and OEM number, the
 * Code 128 of its stock code, then the stock code and the framed shelf. `count` copies, one page
 * each.
 */
const partLabelDocument = (
  part: PartLabel,
  { count = 1, fontCss }: PartLabelOptions = {}
): LabelDocument => {
  checkCount(CALLER, count);
  const name = required(CALLER, "name", part.name);
  const stockCode = required(CALLER, "stockCode", part.stockCode);
  const sub = [optional(part.brand), optional(part.oemNo)]
    .filter((each): each is string => each !== null)
    .join(" · ");
  const shelf = optional(part.shelf);
  const section = `<section class="hdl-label hdl-part"><h1 class="hdl-part__name hdl-display hdl-one">${text(name)}</h1><div class="hdl-part__sub hdl-one">${sub === "" ? "&nbsp;" : text(sub)}</div><div class="hdl-part__bars">${barcode(stockCode, 45, 8)}</div><div class="hdl-part__foot"><span class="hdl-part__code hdl-mono hdl-one">${text(stockCode)}</span>${shelf === null ? "" : `<span class="hdl-part__shelf hdl-mono">Raf ${text(shelf)}</span>`}</div></section>`;
  return labelDocument(
    {
      title: "Parça etiketi",
      size: "50x30",
      css: CSS,
      ...(fontCss === undefined ? {} : { fontCss }),
    },
    Array.from({ length: count }, () => section)
  );
};

export type { PartLabel, PartLabelOptions };
export default partLabelDocument;
