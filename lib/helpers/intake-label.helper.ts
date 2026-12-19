import { line, px } from "./label-document.helper";

// The intake labels' layout (owner's approved design, 18 Dec 2026; 60×40 mm at 8 px a
// millimetre): the vehicle's and the device's share every rule but their dominant text and foot.

/** The label, its top row (number, time) and the rounded frame of the dominant text. */
const INTAKE_HEAD_CSS = [
  `.hdl-intake{padding:${px(20)} ${px(24)} ${px(16)};display:flex;flex-direction:column;gap:${px(8)}}`,
  `.hdl-intake__top{display:flex;justify-content:space-between;align-items:baseline;gap:${px(12)}}`,
  `.hdl-intake__no{font-size:${px(18)};font-weight:600;letter-spacing:${px(0.5)}}`,
  `.hdl-intake__when{flex:none;font-size:${px(16)};font-weight:500}`,
  `.hdl-intake__frame{border:${line(3)} solid #000;border-radius:${px(8)};padding:${px(6)} ${px(12)};text-align:center}`,
].join("");

/** The row of the customer and the work type. */
const INTAKE_ROW_CSS = [
  `.hdl-intake__row{display:flex;justify-content:space-between;gap:${px(12)};font-size:${px(18)};line-height:1.2}`,
  `.hdl-intake__customer{font-weight:600}`,
  `.hdl-intake__type{flex:none;max-width:50%}`,
].join("");

export { INTAKE_HEAD_CSS, INTAKE_ROW_CSS };
