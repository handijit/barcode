// lib/index.ts holds no logic; the list below IS the public contract.
import type { LabelDocument } from "./helpers/label-document.helper";
import code128Svg from "./modules/code128-svg";
import type { Code128SvgOptions, LengthUnit } from "./modules/code128-svg";
import encodeCode128 from "./modules/encode-code128";
import encodeGs1128 from "./modules/encode-gs1-128";
import labelPrintCss from "./modules/label-print-css";
import LABEL_SIZES from "./modules/label-sizes";
import type { LabelDimensions, LabelSize } from "./modules/label-sizes";
import partLabelDocument from "./modules/part-label-document";
import type { PartLabel } from "./modules/part-label-document";
import shelfLabelDocument from "./modules/shelf-label-document";
import type { ShelfLabel } from "./modules/shelf-label-document";

export {
  code128Svg,
  encodeCode128,
  encodeGs1128,
  LABEL_SIZES,
  labelPrintCss,
  partLabelDocument,
  shelfLabelDocument,
};
export type {
  Code128SvgOptions,
  LabelDimensions,
  LabelDocument,
  LabelSize,
  LengthUnit,
  PartLabel,
  ShelfLabel,
};
