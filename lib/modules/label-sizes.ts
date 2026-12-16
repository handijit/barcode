type LabelSize =
  "40x30" | "50x30" | "60x40" | "100x50" | "100x100" | "100x150" | "a4";

type LabelDimensions = {
  /** Page width in millimetres. */
  readonly width: number;
  /** Page height in millimetres. */
  readonly height: number;
};

/**
 * Page sizes of common labels, in millimetres (width × height): 40×30, 50×30, 60×40 and 100×50
 * part and shelf labels, 100×100 and 100×150 thermal shipping labels, A4.
 */
const LABEL_SIZES: Readonly<Record<LabelSize, LabelDimensions>> = Object.freeze(
  {
    "40x30": Object.freeze({ width: 40, height: 30 }),
    "50x30": Object.freeze({ width: 50, height: 30 }),
    "60x40": Object.freeze({ width: 60, height: 40 }),
    "100x50": Object.freeze({ width: 100, height: 50 }),
    "100x100": Object.freeze({ width: 100, height: 100 }),
    "100x150": Object.freeze({ width: 100, height: 150 }),
    a4: Object.freeze({ width: 210, height: 297 }),
  }
);

export type { LabelDimensions, LabelSize };
export default LABEL_SIZES;
