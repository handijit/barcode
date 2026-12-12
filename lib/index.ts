// lib/index.ts holds no logic; the list below IS the public contract.
import code128Svg from "./modules/code128-svg";
import type { Code128SvgOptions, LengthUnit } from "./modules/code128-svg";
import encodeCode128 from "./modules/encode-code128";
import encodeGs1128 from "./modules/encode-gs1-128";
import labelPrintCss from "./modules/label-print-css";
import LABEL_SIZES from "./modules/label-sizes";
import type { LabelDimensions, LabelSize } from "./modules/label-sizes";

export { code128Svg, encodeCode128, encodeGs1128, LABEL_SIZES, labelPrintCss };
export type { Code128SvgOptions, LabelDimensions, LabelSize, LengthUnit };
