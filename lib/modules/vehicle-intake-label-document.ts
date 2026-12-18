import {
  barcode,
  checkCount,
  kmText,
  labelDocument,
  line,
  optional,
  px,
  required,
  text,
} from "../helpers/label-document.helper";
import type {
  LabelDocument,
  LabelDocumentOptions,
} from "../helpers/label-document.helper";

type VehicleIntakeLabel = {
  /** The work order's number: printed at the top and encoded in the Code 128. */
  readonly workOrderNo: string;
  /** When the vehicle came in, as the label prints it ("18.12.2026 · 09:40"). */
  readonly receivedAt: string;
  /** The plate, the label's dominant text. */
  readonly plate: string;
  /** The customer's name; none when empty. */
  readonly customer?: string | null;
  /** The work type ("Periyodik bakım"); none when empty. */
  readonly workType?: string | null;
  /** The kilometre reading at the intake; none when null. */
  readonly km?: number | null;
};

type VehicleIntakeLabelOptions = LabelDocumentOptions & {
  /** Number of copies, one page each: an integer from 1 to 500 (default 1). */
  count?: number;
};

const CALLER = "vehicleIntakeLabelDocument";

// The approved design (owner, 18 Dec 2026): 60×40 mm, drawn at 8 px a millimetre.
const CSS = [
  `.hdl-intake{padding:${px(20)} ${px(24)} ${px(16)};display:flex;flex-direction:column;gap:${px(8)}}`,
  `.hdl-intake__top{display:flex;justify-content:space-between;align-items:baseline;gap:${px(12)}}`,
  `.hdl-intake__no{font-size:${px(18)};font-weight:600;letter-spacing:${px(0.5)}}`,
  `.hdl-intake__when{flex:none;font-size:${px(16)};font-weight:500}`,
  `.hdl-intake__frame{border:${line(3)} solid #000;border-radius:${px(8)};padding:${px(6)} ${px(12)};text-align:center}`,
  `.hdl-intake__plate{margin:0;font-weight:800;font-size:${px(52)};line-height:1.05;letter-spacing:${px(1)}}`,
  `.hdl-intake__row{display:flex;justify-content:space-between;gap:${px(12)};font-size:${px(18)};line-height:1.2}`,
  `.hdl-intake__customer{font-weight:600}`,
  `.hdl-intake__type{flex:none;max-width:50%}`,
  `.hdl-intake__foot{display:flex;align-items:flex-end;gap:${px(12)};margin-top:auto}`,
  `.hdl-intake__km{margin-left:auto;flex:none;font-size:${px(15)};line-height:1.25;text-align:right}`,
].join("");

/**
 * The vehicle intake label (60×40 mm, thermal, black only): the work order number and the time
 * it came in, the plate large in a rounded frame, the customer and the work type, the Code 128
 * of the work order number and the kilometre reading. `count` copies, one page each.
 */
const vehicleIntakeLabelDocument = (
  label: VehicleIntakeLabel,
  { count = 1, fontCss }: VehicleIntakeLabelOptions = {}
): LabelDocument => {
  checkCount(CALLER, count);
  const workOrderNo = required(CALLER, "workOrderNo", label.workOrderNo);
  const plate = required(CALLER, "plate", label.plate);
  const when = optional(label.receivedAt) ?? "";
  const customer = optional(label.customer);
  const type = optional(label.workType);
  const km =
    typeof label.km === "number" && Number.isFinite(label.km)
      ? kmText(label.km)
      : null;
  const section = `<section class="hdl-label hdl-intake"><div class="hdl-intake__top"><span class="hdl-intake__no hdl-mono hdl-one">${text(workOrderNo)}</span><span class="hdl-intake__when">${text(when)}</span></div><div class="hdl-intake__frame"><h1 class="hdl-intake__plate hdl-display hdl-one">${text(plate)}</h1></div><div class="hdl-intake__row"><span class="hdl-intake__customer hdl-one">${customer === null ? "&nbsp;" : text(customer)}</span>${type === null ? "" : `<span class="hdl-intake__type hdl-one">${text(type)}</span>`}</div><div class="hdl-intake__foot">${barcode(workOrderNo, 37.5, 7)}${km === null ? "" : `<span class="hdl-intake__km">${text(km)}</span>`}</div></section>`;
  return labelDocument(
    {
      title: "Araç kabul etiketi",
      size: "60x40",
      css: CSS,
      ...(fontCss === undefined ? {} : { fontCss }),
    },
    Array.from({ length: count }, () => section)
  );
};

export type { VehicleIntakeLabel, VehicleIntakeLabelOptions };
export default vehicleIntakeLabelDocument;
