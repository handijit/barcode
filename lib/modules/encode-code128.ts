import { toCode128Codewords } from "../helpers/code128-codewords.helper";
import { CODE128_PATTERNS } from "../helpers/code128-patterns.helper";

/**
 * Encodes ASCII text as a Code 128 symbol and returns its module widths: bar, space, bar...,
 * from the start symbol to the stop symbol (quiet zones excluded).
 */
const encodeCode128 = (text: string): number[] => {
  const widths: number[] = [];
  for (const codeword of toCode128Codewords(text, "encodeCode128")) {
    // Codewords come from the encoder and are always 0–106, so the lookup cannot miss.
    widths.push(...(CODE128_PATTERNS[codeword] as readonly number[]));
  }
  return widths;
};

export default encodeCode128;
