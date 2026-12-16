import { labelDimensions } from "../helpers/label-size.helper";
import type { LabelSize } from "./label-sizes";

/** Returns the `@page` rule that prints on a `size` label edge to edge (no page margin). */
const labelPrintCss = (size: LabelSize): string => {
  const { width, height } = labelDimensions(size, "labelPrintCss");
  return `@page { size: ${width}mm ${height}mm; margin: 0; }`;
};

export default labelPrintCss;
