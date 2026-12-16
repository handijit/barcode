import { renderLabelDocument } from "../helpers/label-document.helper";
import type {
  LabelDocument,
  LineStyle,
} from "../helpers/label-document.helper";
import type { LabelSize } from "./label-sizes";

type ShelfLabel = {
  /** Shelf code, the label's dominant text. */
  readonly shelf: string;
  /** Name of the part stored on the shelf. */
  readonly name: string;
  /** Part number, printed as "Parça no <partNo>". */
  readonly partNo: string;
  /** Text the Code 128 barcode encodes: the part's barcode, else its part number. */
  readonly code: string;
};

type ShelfLabelOptions = {
  /** Label size (default "100x50"). */
  size?: LabelSize;
};

const CALLER = "shelfLabelDocument";
const SHELF: LineStyle = {
  className: "hd-shelf",
  fontSize: 8,
  lines: 1,
  bold: true,
};
const NAME: LineStyle = {
  className: "hd-name",
  fontSize: 2.8,
  lines: 1,
  bold: true,
};
const PART_NO: LineStyle = {
  className: "hd-no",
  fontSize: 2.4,
  lines: 1,
  bold: false,
};

/** Renders shelf labels as one printable HTML document, one page per entry. */
const shelfLabelDocument = (
  labels: readonly ShelfLabel[],
  { size = "100x50" }: ShelfLabelOptions = {}
): LabelDocument => {
  if (!Array.isArray(labels) || labels.length === 0) {
    throw new RangeError(`${CALLER}: labels must hold at least one label`);
  }
  return renderLabelDocument(
    { caller: CALLER, title: "Raf etiketi", styles: [SHELF, NAME, PART_NO] },
    size,
    labels.map(({ shelf, name, partNo, code }) => ({
      above: [
        { style: SHELF, text: shelf },
        { style: NAME, text: name },
        { style: PART_NO, text: `Parça no ${partNo}` },
      ],
      code,
      below: [],
    }))
  );
};

export type { ShelfLabel, ShelfLabelOptions };
export default shelfLabelDocument;
