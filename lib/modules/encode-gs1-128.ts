import { toCode128Codewords } from "../helpers/code128-codewords.helper";
import { CODE128_PATTERNS } from "../helpers/code128-patterns.helper";

/**
 * Encodes a GS1 element string as a GS1-128 symbol and returns its module widths, like
 * `encodeCode128`: FNC1 follows the start symbol, and each GS (`"\x1D"`, what a scanner sends
 * for FNC1) in `elementString` becomes the FNC1 that ends a variable-length field. The
 * application identifiers are not checked; that is the caller's GS1 layer.
 */
const encodeGs1128 = (elementString: string): number[] => {
  const widths: number[] = [];
  for (const codeword of toCode128Codewords(
    elementString,
    "encodeGs1128",
    true
  )) {
    // Codewords come from the encoder and are always 0–106, so the lookup cannot miss.
    widths.push(...(CODE128_PATTERNS[codeword] as readonly number[]));
  }
  return widths;
};

export default encodeGs1128;
