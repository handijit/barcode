import LABEL_SIZES from "../modules/label-sizes";
import type { LabelDimensions, LabelSize } from "../modules/label-sizes";

/** Returns the dimensions of `size`; throws TypeError, naming `caller`, for an unknown size. */
const labelDimensions = (size: LabelSize, caller: string): LabelDimensions => {
  // Own keys only: "toString" or "__proto__" must not resolve through the prototype.
  if (typeof size !== "string" || !Object.hasOwn(LABEL_SIZES, size)) {
    const expected = Object.keys(LABEL_SIZES)
      .map((key) => `"${key}"`)
      .join(", ");
    throw new TypeError(
      `${caller}: unknown label size ${String(size)}; expected one of ${expected}`
    );
  }
  return LABEL_SIZES[size];
};

export { labelDimensions };
