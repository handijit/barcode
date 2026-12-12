type CodeSet = 0 | 1 | 2;

const SET_A = 0;
const SET_B = 1;
const SET_C = 2;

// Tie-break order: when two plans are equally short, C (denser) wins, then B (text) before A.
const SETS_BY_PREFERENCE: readonly CodeSet[] = [SET_C, SET_B, SET_A];
const SET_COUNT = 3;

// Indexed by code set: Start A/B/C, and the CODE A/B/C symbol that switches into that set.
const START_CODEWORDS = [103, 104, 105] as const;
const SWITCH_CODEWORDS = [101, 100, 99] as const;
const SHIFT_CODEWORD = 98;
// FNC1 has the same value in sets A, B and C.
const FNC1_CODEWORD = 102;
const STOP_CODEWORD = 106;
const CHECKSUM_MODULUS = 103;

const MAX_ASCII = 127;
// In GS1 mode the GS control character (what a scanner sends for FNC1) stands for FNC1.
const GROUP_SEPARATOR = 29;

// Planner decisions per (position, code set); a switch is stored as ACTION_SWITCH + target set.
const ACTION_ENCODE = 0;
const ACTION_SHIFT = 1;
const ACTION_SWITCH = 2;

const isDigit = (code: number): boolean => code >= 48 && code <= 57;

const otherTextSet = (set: CodeSet): CodeSet => (set === SET_A ? SET_B : SET_A);

/**
 * Characters one codeword of `set` consumes at `index`, or 0 when the set cannot encode them.
 * With `gs1`, GS is FNC1, which every set has.
 */
const spanOf = (
  text: string,
  index: number,
  set: CodeSet,
  gs1: boolean
): number => {
  const code = text.charCodeAt(index);
  if (gs1 && code === GROUP_SEPARATOR) return 1;
  // charCodeAt past the end is NaN, so a trailing single digit is never taken as a pair.
  if (set === SET_C) {
    return isDigit(code) && isDigit(text.charCodeAt(index + 1)) ? 2 : 0;
  }
  if (set === SET_A) return code < 96 ? 1 : 0;
  return code >= 32 ? 1 : 0;
};

/** Symbol value of the characters at `index` in `set`; the caller has checked `spanOf`. */
const valueOf = (
  text: string,
  index: number,
  set: CodeSet,
  gs1: boolean
): number => {
  const code = text.charCodeAt(index);
  if (gs1 && code === GROUP_SEPARATOR) return FNC1_CODEWORD;
  if (set === SET_C) return (code - 48) * 10 + text.charCodeAt(index + 1) - 48;
  // Set A puts the control characters (0–31) after the printable ones: NUL is value 64.
  if (set === SET_A && code < 32) return code + 64;
  return code - 32;
};

const assertEncodable = (text: unknown, caller: string): string => {
  if (typeof text !== "string") {
    throw new TypeError(
      `${caller}: expected a string, received ${text === null ? "null" : typeof text}`
    );
  }
  if (text.length === 0) {
    throw new RangeError(`${caller}: text must contain at least one character`);
  }
  for (let index = 0; index < text.length; index++) {
    if (text.charCodeAt(index) > MAX_ASCII) {
      const character = String.fromCodePoint(text.codePointAt(index) as number);
      throw new TypeError(
        `${caller}: "${character}" at index ${index} is not ASCII; Code 128 encodes characters 0–127 only`
      );
    }
  }
  return text;
};

/**
 * Plans the shortest symbol sequence by dynamic programming over (position, current code set),
 * so CODE C runs, shifts and switches are placed optimally rather than by look-ahead heuristics.
 */
const planDataCodewords = (text: string, gs1: boolean): number[] => {
  const { length } = text;
  // cost[i * 3 + set]: fewest symbols that encode text[i..] when `set` is active; the row for
  // i = length stays 0.
  const cost = new Float64Array((length + 1) * SET_COUNT);
  const action = new Uint8Array(length * SET_COUNT);
  const costAt = (index: number, set: CodeSet): number =>
    cost[index * SET_COUNT + set] as number;
  const direct: [number, number, number] = [0, 0, 0];

  for (let index = length - 1; index >= 0; index--) {
    for (const set of SETS_BY_PREFERENCE) {
      let best = Infinity;
      let choice = ACTION_ENCODE;
      const span = spanOf(text, index, set, gs1);
      if (span > 0) best = 1 + costAt(index + span, set);
      if (set !== SET_C && spanOf(text, index, otherTextSet(set), gs1) > 0) {
        const shifted = 2 + costAt(index + 1, set);
        if (shifted < best) {
          best = shifted;
          choice = ACTION_SHIFT;
        }
      }
      direct[set] = best;
      action[index * SET_COUNT + set] = choice;
    }
    // Every ASCII character fits set A or B, so a switch always leads to a finite plan; switching
    // twice in a row is never shorter than switching once to the final set.
    for (const set of SETS_BY_PREFERENCE) {
      let best = direct[set];
      for (const target of SETS_BY_PREFERENCE) {
        if (target !== set && 1 + direct[target] < best) {
          best = 1 + direct[target];
          action[index * SET_COUNT + set] = ACTION_SWITCH + target;
        }
      }
      cost[index * SET_COUNT + set] = best;
    }
  }

  let set: CodeSet = SET_C;
  for (const candidate of SETS_BY_PREFERENCE) {
    if (costAt(0, candidate) < costAt(0, set)) set = candidate;
  }

  const codewords: number[] = [START_CODEWORDS[set]];
  let index = 0;
  while (index < length) {
    const step = action[index * SET_COUNT + set] as number;
    if (step >= ACTION_SWITCH) {
      set = (step - ACTION_SWITCH) as CodeSet;
      codewords.push(SWITCH_CODEWORDS[set]);
    } else if (step === ACTION_SHIFT) {
      codewords.push(
        SHIFT_CODEWORD,
        valueOf(text, index, otherTextSet(set), gs1)
      );
      index += 1;
    } else {
      codewords.push(valueOf(text, index, set, gs1));
      index += spanOf(text, index, set, gs1);
    }
  }
  return codewords;
};

/**
 * Full Code 128 symbol sequence for `text`: start, data, mod-103 check symbol and stop.
 * With `gs1` (GS1-128) the data starts with FNC1 and every GS in `text` becomes FNC1.
 * Throws TypeError for a non-string or non-ASCII text and RangeError for an empty one.
 */
const toCode128Codewords = (
  text: string,
  caller: string,
  gs1 = false
): number[] => {
  const data = assertEncodable(text, caller);
  const codewords = planDataCodewords(
    gs1 ? `${String.fromCharCode(GROUP_SEPARATOR)}${data}` : data,
    gs1
  );
  // The start symbol has weight 1, like the first data symbol.
  let checksum = codewords[0] as number;
  for (let position = 1; position < codewords.length; position++) {
    checksum += (codewords[position] as number) * position;
  }
  codewords.push(checksum % CHECKSUM_MODULUS, STOP_CODEWORD);
  return codewords;
};

export { toCode128Codewords };
