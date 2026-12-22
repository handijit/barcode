import {
  barcode,
  checkCount,
  labelDocument,
  optional,
  px,
  required,
  text,
} from "../helpers/label-document.helper";
import type {
  LabelDocument,
  LabelDocumentOptions,
} from "../helpers/label-document.helper";
import {
  INTAKE_HEAD_CSS,
  INTAKE_ROW_CSS,
} from "../helpers/intake-label.helper";

type DeviceIntakeLabel = {
  /** The work order's number: printed at the top and encoded in the Code 128. */
  readonly workOrderNo: string;
  /** When the device came in, as the label prints it ("20.12.2026 · 10:15"). */
  readonly receivedAt: string;
  /** The device as people name it ("Apple iPhone 13"), the label's dominant text. */
  readonly device: string;
  /** Its identity with the identity's name ("IMEI 352099001761481"); none when empty. */
  readonly identity?: string | null;
  /** The customer's name; none when empty. */
  readonly customer?: string | null;
  /** The work type ("Ekran değişimi"); none when empty. */
  readonly workType?: string | null;
};

type DeviceIntakeLabelOptions = LabelDocumentOptions & {
  /** Number of copies, one page each: an integer from 1 to 500 (default 1). */
  count?: number;
};

const CALLER = "deviceIntakeLabelDocument";
/** The box of the bars: width and height in millimetres. */
const BARS = [52, 7] as const;

// The vehicle intake label's layout for a device: its name takes the plate's frame, its identity
// the row under it, and the Code 128 stands alone at the foot.
const CSS = [
  INTAKE_HEAD_CSS,
  `.hdl-intake__device{margin:0;font-weight:700;font-size:${px(30)};line-height:1.15}`,
  `.hdl-intake__identity{font-size:${px(16)};line-height:1.2;text-align:center}`,
  INTAKE_ROW_CSS,
  `.hdl-intake__foot--alone{display:flex;justify-content:center;align-items:flex-end;margin-top:auto}`,
].join("");

/**
 * The device intake label (60×40 mm, thermal, black only): the work order number and the time it
 * came in, the device's name large in a rounded frame, its identity (IMEI, serial number) under
 * it, the customer and the work type, and the Code 128 of the work order number. `count` copies,
 * one page each.
 */
const deviceIntakeLabelDocument = (
  label: DeviceIntakeLabel,
  { count = 1, fontCss }: DeviceIntakeLabelOptions = {}
): LabelDocument => {
  checkCount(CALLER, count);
  const workOrderNo = required(CALLER, "workOrderNo", label.workOrderNo);
  const device = required(CALLER, "device", label.device);
  const when = optional(label.receivedAt) ?? "";
  const identity = optional(label.identity);
  const customer = optional(label.customer);
  const type = optional(label.workType);
  const section = `<section class="hdl-label hdl-intake"><div class="hdl-intake__top"><span class="hdl-intake__no hdl-mono hdl-one">${text(workOrderNo)}</span><span class="hdl-intake__when">${text(when)}</span></div><div class="hdl-intake__frame"><h1 class="hdl-intake__device hdl-display hdl-one">${text(device)}</h1></div>${identity === null ? "" : `<span class="hdl-intake__identity hdl-mono hdl-one">${text(identity)}</span>`}<div class="hdl-intake__row"><span class="hdl-intake__customer hdl-one">${customer === null ? "&nbsp;" : text(customer)}</span>${type === null ? "" : `<span class="hdl-intake__type hdl-one">${text(type)}</span>`}</div><div class="hdl-intake__foot--alone">${barcode(CALLER, workOrderNo, BARS)}</div></section>`;
  return labelDocument(
    {
      title: "Cihaz kabul etiketi",
      size: "60x40",
      css: CSS,
      ...(fontCss === undefined ? {} : { fontCss }),
    },
    Array.from({ length: count }, () => section)
  );
};

export type { DeviceIntakeLabel, DeviceIntakeLabelOptions };
export default deviceIntakeLabelDocument;
