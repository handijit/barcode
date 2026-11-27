type LabelSize = "100x100" | "100x150" | "a4";

type LabelDimensions = {
  /** Page width in millimetres. */
  readonly width: number;
  /** Page height in millimetres. */
  readonly height: number;
};

/** Page sizes of common shipping labels, in millimetres: 100×100 and 100×150 thermal, A4. */
const LABEL_SIZES: Readonly<Record<LabelSize, LabelDimensions>> = Object.freeze(
  {
    "100x100": Object.freeze({ width: 100, height: 100 }),
    "100x150": Object.freeze({ width: 100, height: 150 }),
    a4: Object.freeze({ width: 210, height: 297 }),
  }
);

export type { LabelDimensions, LabelSize };
export default LABEL_SIZES;
