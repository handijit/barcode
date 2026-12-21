import { px, text } from "./label-document.helper";

/** The room a code has on a label. Lengths in design px (8 = 1 mm). */
type TextRoom = {
  /** Width of a line. */
  readonly width: number;
  /** The design's font size: a code that fits in it prints as designed. */
  readonly size: number;
  /** The smallest size of a code on one line; a longer one is broken into lines. */
  readonly floor: number;
  /** The width of a character in em. */
  readonly advance: (char: string) => number;
  /** The design's letter spacing. */
  readonly spacing: number;
};

type FittedText = {
  readonly size: number;
  readonly lines: readonly string[];
};

/** Lines at the floor size; smaller type gets more of them in the same height. */
const MAX_LINES = 2;
/** 2 mm, the smallest text of the labels: a code is broken inside a word before it gets smaller. */
const READABLE_SIZE = 16;
/** Type up to this much smaller is taken for a line less: no "04" alone on the last line. */
const FEWER_LINES = 0.8;
/** Room left for a system face wider than the label's own (the label prints without `fontCss`). */
const SAFETY = 0.96;

/** IBM Plex Mono: every character 0.6 em. */
const MONO_ADVANCE = 0.6;
const monoAdvance = (): number => MONO_ADVANCE;

// Archivo 800, U+0020 to U+007E in thousandths of an em.
const DISPLAY_ADVANCES = [
  189, 314, 473, 625, 579, 984, 816, 263, 374, 374, 407, 649, 318, 333, 318,
  302, 625, 625, 625, 625, 626, 625, 625, 625, 625, 625, 334, 334, 649, 649,
  649, 612, 1005, 746, 745, 752, 755, 699, 641, 815, 787, 329, 630, 770, 623,
  914, 787, 810, 698, 810, 750, 697, 675, 783, 729, 979, 736, 732, 682, 366,
  302, 366, 649, 534, 257, 616, 633, 612, 633, 619, 352, 632, 629, 288, 286,
  610, 288, 937, 629, 635, 633, 633, 407, 579, 385, 629, 574, 859, 612, 574,
  535, 391, 265, 391, 649,
];
const WIDEST = 1005;

/** Archivo 800; an accented letter is as wide as its base, an unknown one as the widest. */
const displayAdvance = (char: string): number => {
  const base = char === "ı" ? "i" : (char.normalize("NFD")[0] as string);
  return (DISPLAY_ADVANCES[base.charCodeAt(0) - 32] ?? WIDEST) / 1000;
};

/** Sums of widths are not exact in binary. */
const ROUNDING = 0.01;

/** `value` in lines of at most `width` at `size`; null when a piece is wider than a line. */
const wrap = (
  pieces: readonly string[],
  { advance, spacing }: TextRoom,
  size: number,
  width: number
): string[] | null => {
  const lines: string[] = [];
  let line = "";
  let used = 0;
  for (const piece of pieces) {
    const wide = [...piece].reduce(
      (total, char) => total + advance(char) * size + spacing,
      0
    );
    if (wide > width + ROUNDING) return null;
    if (used + wide > width + ROUNDING) {
      lines.push(line);
      line = "";
      used = 0;
    }
    line += piece;
    used += wide;
  }
  return [...lines, line];
};

/**
 * A code made to fit its room whole, never cut: smaller down to `floor` on one line, then broken
 * into lines after its separators ("DEPO-", "12-04"), inside a word only when the type would get
 * unreadable. Null when it fits as designed.
 */
const fitText = (value: string, room: TextRoom): FittedText | null => {
  if (wrap([value], room, room.size, room.width) !== null) return null;
  const linesAt = (size: number): number =>
    size > room.floor ? 1 : Math.floor((room.floor * MAX_LINES) / size);
  const search = (
    pieces: readonly string[],
    smallest: number
  ): FittedText | null => {
    let best: FittedText | null = null;
    for (let size = Math.floor(room.size); size >= smallest; size -= 1) {
      // Never below the readable size for the sake of a line.
      if (
        best !== null &&
        (size < best.size * FEWER_LINES || size < READABLE_SIZE)
      )
        break;
      const lines = wrap(pieces, room, size, room.width * SAFETY);
      if (
        lines !== null &&
        lines.length <= (best === null ? linesAt(size) : best.lines.length - 1)
      )
        best = { size, lines };
    }
    return best;
  };
  return (
    search(value.split(/(?<=[-\s./_])/), READABLE_SIZE) ??
    search([...value], 1) ?? { size: 1, lines: [value] }
  );
};

/** The lines of a fitted code as HTML. */
const linesHtml = ({ lines }: FittedText): string =>
  lines.map(text).join("<br>");

/** The inline style of a fitted code; `lineHeight` in design px. */
const fittedStyle = (size: number, lineHeight: number): string =>
  `font-size:${px(size)};line-height:${px(lineHeight)};white-space:nowrap`;

export {
  displayAdvance,
  fitText,
  fittedStyle,
  linesHtml,
  monoAdvance,
  READABLE_SIZE,
};
export type { FittedText, TextRoom };
