import {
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

type MaintenanceCard = {
  /** The company's logo as a `data:` image URL; none when null (no box is drawn). */
  readonly logo?: string | null;
  /** The company's name. */
  readonly company: string;
  /** The company's phone as it prints; none when empty. */
  readonly phone?: string | null;
  /** The vehicle's plate. */
  readonly plate: string;
  /** The next maintenance day as it prints ("18.12.2027"). */
  readonly nextDate: string;
  /** The kilometre of the next maintenance; none when null. */
  readonly nextKm?: number | null;
  /** The last maintenance day as it prints; none when empty. */
  readonly lastDate?: string | null;
  /** The kilometre at the last maintenance; none when null. */
  readonly lastKm?: number | null;
  /** What was done, summarised ("Motor yağı, yağ filtresi, hava filtresi"); none when empty. */
  readonly done?: string | null;
  /** The oil that went in ("5W-30"); none when empty. */
  readonly oil?: string | null;
};

type MaintenanceCardOptions = LabelDocumentOptions;

const CALLER = "maintenanceCardDocument";
const IMAGE_URL =
  /^data:image\/(png|jpeg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/;

// The approved design (owner, 18 Dec 2026): 100×50 mm, drawn at 8 px a millimetre.
const CSS = [
  `.hdl-card{padding:${px(24)} ${px(32)};display:flex;flex-direction:column;gap:${px(14)}}`,
  `.hdl-card__head{display:flex;align-items:center;gap:${px(16)};border-bottom:${line(3)} solid #000;padding-bottom:${px(12)}}`,
  `.hdl-card__logo{width:${px(140)};height:${px(48)};flex:none;display:flex;align-items:center;justify-content:center}`,
  `.hdl-card__logo img{max-width:100%;max-height:100%;object-fit:contain;display:block;filter:saturate(0) contrast(10)}`,
  `.hdl-card__company{display:flex;flex-direction:column;min-width:0}`,
  `.hdl-card__name{font-size:${px(20)};font-weight:600;line-height:1.2}`,
  `.hdl-card__phone{font-size:${px(16)};line-height:1.3}`,
  `.hdl-card__plate{margin-left:auto;flex:none;font-weight:800;font-size:${px(26)};letter-spacing:${px(1)}}`,
  `.hdl-card__body{display:flex;gap:${px(24)};flex:1 1 auto;min-height:0}`,
  `.hdl-card__next{flex:1.3 1 0;min-width:0;display:flex;flex-direction:column;gap:${px(4)}}`,
  `.hdl-card__title{margin:0;font-weight:700;font-size:${px(22)};letter-spacing:${px(2)}}`,
  `.hdl-card__date{font-weight:800;font-size:${px(56)};line-height:1.05}`,
  `.hdl-card__km{font-weight:800;font-size:${px(40)};line-height:1.1}`,
  `.hdl-card__hint{font-size:${px(16)};line-height:1.3}`,
  `.hdl-card__last{flex:1 1 0;min-width:0;border-left:${line(3)} solid #000;padding-left:${px(20)};display:flex;flex-direction:column;gap:${px(6)};font-size:${px(18)};line-height:1.3}`,
  `.hdl-card__label{font-weight:600}`,
  `.hdl-card__gap{margin-top:${px(6)}}`,
  `.hdl-card__oil{margin-top:auto}`,
].join("");

/**
 * The vehicle's maintenance card (100×50 mm, thermal, black only): the company's logo (fit in
 * its box, never cropped; nothing without one), name and phone and the plate; "SONRAKİ BAKIM"
 * with its day large, "ya da N km" and "Hangisi önce gelirse"; the last maintenance's day and
 * kilometre ("–" before the first), what was done and the oil.
 */
const maintenanceCardDocument = (
  card: MaintenanceCard,
  { fontCss }: MaintenanceCardOptions = {}
): LabelDocument => {
  const company = required(CALLER, "company", card.company);
  const plate = required(CALLER, "plate", card.plate);
  const nextDate = required(CALLER, "nextDate", card.nextDate);
  const logo =
    typeof card.logo === "string" && IMAGE_URL.test(card.logo)
      ? card.logo
      : null;
  const phone = optional(card.phone);
  const nextKm =
    typeof card.nextKm === "number" && Number.isFinite(card.nextKm)
      ? kmText(card.nextKm)
      : null;
  const lastKm =
    typeof card.lastKm === "number" && Number.isFinite(card.lastKm)
      ? kmText(card.lastKm)
      : null;
  const last = [optional(card.lastDate), lastKm]
    .filter((each): each is string => each !== null)
    .join(" · ");
  const done = optional(card.done);
  const oil = optional(card.oil);
  const section = [
    `<section class="hdl-label hdl-card"><div class="hdl-card__head">`,
    logo === null
      ? ""
      : `<div class="hdl-card__logo"><img src="${text(logo)}" alt=""></div>`,
    `<div class="hdl-card__company"><span class="hdl-card__name hdl-one">${text(company)}</span>`,
    phone === null
      ? ""
      : `<span class="hdl-card__phone hdl-one">${text(phone)}</span>`,
    `</div><span class="hdl-card__plate hdl-display">${text(plate)}</span></div>`,
    `<div class="hdl-card__body"><div class="hdl-card__next"><h1 class="hdl-card__title hdl-display">SONRAKİ BAKIM</h1>`,
    `<span class="hdl-card__date hdl-display hdl-one">${text(nextDate)}</span>`,
    nextKm === null
      ? ""
      : `<span class="hdl-card__km hdl-display hdl-one">ya da ${text(nextKm)}</span><span class="hdl-card__hint">Hangisi önce gelirse</span>`,
    `</div><div class="hdl-card__last">`,
    `<span class="hdl-card__label">Son bakım</span><span class="hdl-one">${last === "" ? "–" : text(last)}</span>`,
    done === null
      ? ""
      : `<span class="hdl-card__label hdl-card__gap">Yapılan</span><span class="hdl-one">${text(done)}</span>`,
    oil === null
      ? ""
      : `<span class="hdl-card__oil hdl-one">Yağ: ${text(oil)}</span>`,
    `</div></div></section>`,
  ].join("");
  return labelDocument(
    {
      title: "Araç bakım kartı",
      size: "100x50",
      css: CSS,
      ...(fontCss === undefined ? {} : { fontCss }),
    },
    [section]
  );
};

export type { MaintenanceCard, MaintenanceCardOptions };
export default maintenanceCardDocument;
