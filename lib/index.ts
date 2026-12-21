// lib/index.ts holds no logic; the list below IS the public contract.
import type {
  LabelDocument,
  LabelDocumentOptions,
} from "./helpers/label-document.helper";
import code128Svg from "./modules/code128-svg";
import type { Code128SvgOptions, LengthUnit } from "./modules/code128-svg";
import deviceIntakeLabelDocument from "./modules/device-intake-label-document";
import type { DeviceIntakeLabel } from "./modules/device-intake-label-document";
import encodeCode128 from "./modules/encode-code128";
import encodeGs1128 from "./modules/encode-gs1-128";
import labelPrintCss from "./modules/label-print-css";
import LABEL_SIZES from "./modules/label-sizes";
import type { LabelDimensions, LabelSize } from "./modules/label-sizes";
import maintenanceCardDocument from "./modules/maintenance-card-document";
import type { MaintenanceCard } from "./modules/maintenance-card-document";
import partLabelDocument from "./modules/part-label-document";
import type { PartLabel, PartLabelSize } from "./modules/part-label-document";
import shelfLabelDocument from "./modules/shelf-label-document";
import type {
  ShelfLabel,
  ShelfLabelSize,
} from "./modules/shelf-label-document";
import vehicleIntakeLabelDocument from "./modules/vehicle-intake-label-document";
import type { VehicleIntakeLabel } from "./modules/vehicle-intake-label-document";

export {
  code128Svg,
  deviceIntakeLabelDocument,
  encodeCode128,
  encodeGs1128,
  LABEL_SIZES,
  labelPrintCss,
  maintenanceCardDocument,
  partLabelDocument,
  shelfLabelDocument,
  vehicleIntakeLabelDocument,
};
export type {
  Code128SvgOptions,
  DeviceIntakeLabel,
  LabelDimensions,
  LabelDocument,
  LabelDocumentOptions,
  LabelSize,
  LengthUnit,
  MaintenanceCard,
  PartLabel,
  PartLabelSize,
  ShelfLabel,
  ShelfLabelSize,
  VehicleIntakeLabel,
};
