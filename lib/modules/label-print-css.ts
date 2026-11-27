import LABEL_SIZES from "./label-sizes";
import type { LabelSize } from "./label-sizes";

/** Returns the `@page` rule that prints on a `size` label edge to edge (no page margin). */
const labelPrintCss = (size: LabelSize): string => {
  // Own keys only: "toString" or "__proto__" must not resolve through the prototype.
  if (typeof size !== "string" || !Object.hasOwn(LABEL_SIZES, size)) {
    const expected = Object.keys(LABEL_SIZES)
      .map((key) => `"${key}"`)
      .join(", ");
    throw new TypeError(
      `labelPrintCss: unknown label size ${String(size)}; expected one of ${expected}`
    );
  }
  const { width, height } = LABEL_SIZES[size];
  return `@page { size: ${width}mm ${height}mm; margin: 0; }`;
};

export default labelPrintCss;
