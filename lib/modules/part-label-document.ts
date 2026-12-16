import { renderLabelDocument } from "../helpers/label-document.helper";
import type {
  LabelDocument,
  LineStyle,
} from "../helpers/label-document.helper";
import type { LabelSize } from "./label-sizes";

type PartLabel = {
  /** Part name, printed bold on at most two lines. */
  readonly name: string;
  /** Part number, printed as "Parça no <partNo>". */
  readonly partNo: string;
  /** Text the Code 128 barcode encodes: the part's barcode, else its part number. */
  readonly code: string;
  /** Shelf code, printed as "Raf <shelf>"; omitted when null or empty. */
  readonly shelf?: string | null;
};

type PartLabelOptions = {
  /** Label size (default "50x30"). */
  size?: LabelSize;
  /** Number of copies, one page each: an integer from 1 to 500 (default 1). */
  count?: number;
};

const CALLER = "partLabelDocument";
const MAX_COUNT = 500;
const NAME: LineStyle = {
  className: "hd-name",
  fontSize: 3,
  lines: 2,
  bold: true,
};
const PART_NO: LineStyle = {
  className: "hd-no",
  fontSize: 2.4,
  lines: 1,
  bold: false,
};
const SHELF: LineStyle = {
  className: "hd-shelf",
  fontSize: 2.4,
  lines: 1,
  bold: true,
};

/** Renders `count` copies of a part label as one printable HTML document, one page per copy. */
const partLabelDocument = (
  { name, partNo, code, shelf }: PartLabel,
  { size = "50x30", count = 1 }: PartLabelOptions = {}
): LabelDocument => {
  if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) {
    throw new RangeError(
      `${CALLER}: count must be an integer from 1 to ${MAX_COUNT}, received ${String(count)}`
    );
  }
  const hasShelf = typeof shelf === "string" && shelf.trim().length > 0;
  return renderLabelDocument(
    { caller: CALLER, title: "Parça etiketi", styles: [NAME, PART_NO, SHELF] },
    size,
    [
      {
        above: [
          { style: NAME, text: name },
          { style: PART_NO, text: `Parça no ${partNo}` },
        ],
        code,
        below: hasShelf ? [{ style: SHELF, text: `Raf ${shelf}` }] : [],
      },
    ],
    count
  );
};

export type { PartLabel, PartLabelOptions };
export default partLabelDocument;
